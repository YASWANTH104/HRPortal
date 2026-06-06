"""
Leave management service - handles leave applications, approvals, balances.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import selectinload
from models.leave import LeaveType, LeaveBalance, LeaveRequest, LeaveStatus
from models.employee import Employee
from schemas.leave import (
    LeaveTypeResponse, LeaveBalanceResponse, LeaveRequestResponse,
    LeaveApplyRequest, TeamCalendarEntry,
)
from exceptions import NotFoundException, BadRequestException
from datetime import date, datetime, timezone
from events import event_bus


class LeaveService:

    @staticmethod
    async def get_leave_types(db: AsyncSession) -> list[LeaveTypeResponse]:
        result = await db.execute(
            select(LeaveType).where(LeaveType.is_active == True).order_by(LeaveType.name)
        )
        return [LeaveTypeResponse.model_validate(lt) for lt in result.scalars().all()]

    @staticmethod
    async def get_leave_balances(employee_id: int, year: int, db: AsyncSession) -> list[LeaveBalanceResponse]:
        result = await db.execute(
            select(LeaveBalance)
            .options(selectinload(LeaveBalance.leave_type))
            .where(LeaveBalance.employee_id == employee_id, LeaveBalance.year == year)
        )
        balances = result.scalars().all()
        return [
            LeaveBalanceResponse(
                id=b.id,
                leave_type_id=b.leave_type_id,
                leave_type_name=b.leave_type.name,
                year=b.year,
                total=b.total,
                used=b.used,
                remaining=b.remaining,
            )
            for b in balances
        ]

    @staticmethod
    async def apply_leave(
        employee_id: int, data: LeaveApplyRequest, db: AsyncSession
    ) -> LeaveRequestResponse:
        """Apply for leave."""
        # Validate dates
        if data.end_date < data.start_date:
            raise BadRequestException("End date cannot be before start date")

        if data.start_date < date.today():
            raise BadRequestException("Cannot apply leave for past dates")

        # Check leave type
        result = await db.execute(
            select(LeaveType).where(LeaveType.id == data.leave_type_id, LeaveType.is_active == True)
        )
        leave_type = result.scalar_one_or_none()
        if not leave_type:
            raise NotFoundException("Leave type not found")

        # Calculate business days
        days = 0
        d = data.start_date
        from datetime import timedelta
        while d <= data.end_date:
            if d.weekday() < 5:  # Mon-Fri
                days += 1
            d += timedelta(days=1)

        if days == 0:
            raise BadRequestException("No working days in the selected range")

        # Check balance
        year = data.start_date.year
        result = await db.execute(
            select(LeaveBalance).where(
                LeaveBalance.employee_id == employee_id,
                LeaveBalance.leave_type_id == data.leave_type_id,
                LeaveBalance.year == year,
            )
        )
        balance = result.scalar_one_or_none()
        if balance and balance.remaining < days:
            raise BadRequestException(
                f"Insufficient leave balance. Available: {balance.remaining}, Requested: {days}"
            )

        # Check for overlapping leave requests
        result = await db.execute(
            select(LeaveRequest).where(
                LeaveRequest.employee_id == employee_id,
                LeaveRequest.status.in_([LeaveStatus.PENDING, LeaveStatus.APPROVED]),
                LeaveRequest.start_date <= data.end_date,
                LeaveRequest.end_date >= data.start_date,
            )
        )
        if result.scalar_one_or_none():
            raise BadRequestException("You already have a leave request for this period")

        # Create request
        leave_req = LeaveRequest(
            employee_id=employee_id,
            leave_type_id=data.leave_type_id,
            start_date=data.start_date,
            end_date=data.end_date,
            days=days,
            reason=data.reason,
            status=LeaveStatus.PENDING,
        )
        db.add(leave_req)
        await db.flush()
        await db.refresh(leave_req, ["leave_type", "employee"])

        await event_bus.publish("leave.applied", {
            "request_id": leave_req.id,
            "employee_id": employee_id,
            "days": days,
        })

        return LeaveService._to_response(leave_req)

    @staticmethod
    async def get_my_leaves(
        employee_id: int, db: AsyncSession, status: str | None = None, year: int | None = None
    ) -> list[LeaveRequestResponse]:
        query = (
            select(LeaveRequest)
            .options(selectinload(LeaveRequest.leave_type), selectinload(LeaveRequest.employee))
            .where(LeaveRequest.employee_id == employee_id)
        )
        if status:
            query = query.where(LeaveRequest.status == status)
        if year:
            query = query.where(func.extract("year", LeaveRequest.start_date) == year)
        query = query.order_by(LeaveRequest.created_at.desc())

        result = await db.execute(query)
        return [LeaveService._to_response(lr) for lr in result.scalars().all()]

    @staticmethod
    async def get_pending_approvals(manager_id: int, db: AsyncSession) -> list[LeaveRequestResponse]:
        """Get pending leave requests for manager's direct reports."""
        # Get direct report IDs
        result = await db.execute(
            select(Employee.id).where(
                Employee.reporting_manager_id == manager_id,
                Employee.is_deleted == False,
            )
        )
        report_ids = [r for r in result.scalars().all()]

        if not report_ids:
            return []

        result = await db.execute(
            select(LeaveRequest)
            .options(
                selectinload(LeaveRequest.leave_type),
                selectinload(LeaveRequest.employee),
            )
            .where(
                LeaveRequest.employee_id.in_(report_ids),
                LeaveRequest.status == LeaveStatus.PENDING,
            )
            .order_by(LeaveRequest.created_at)
        )
        return [LeaveService._to_response(lr) for lr in result.scalars().all()]

    @staticmethod
    async def approve_leave(
        request_id: int, approver_id: int, db: AsyncSession
    ) -> LeaveRequestResponse:
        result = await db.execute(
            select(LeaveRequest)
            .options(selectinload(LeaveRequest.leave_type), selectinload(LeaveRequest.employee))
            .where(LeaveRequest.id == request_id)
        )
        leave_req = result.scalar_one_or_none()
        if not leave_req:
            raise NotFoundException("Leave request not found")

        if leave_req.status != LeaveStatus.PENDING:
            raise BadRequestException(f"Cannot approve a {leave_req.status} request")

        leave_req.status = LeaveStatus.APPROVED
        leave_req.approved_by = approver_id
        leave_req.approved_at = datetime.now(timezone.utc)

        # Deduct balance
        result = await db.execute(
            select(LeaveBalance).where(
                LeaveBalance.employee_id == leave_req.employee_id,
                LeaveBalance.leave_type_id == leave_req.leave_type_id,
                LeaveBalance.year == leave_req.start_date.year,
            )
        )
        balance = result.scalar_one_or_none()
        if balance:
            balance.used += leave_req.days
            balance.remaining = balance.total - balance.used

        await db.flush()

        await event_bus.publish("leave.approved", {
            "request_id": leave_req.id,
            "employee_id": leave_req.employee_id,
        })

        return LeaveService._to_response(leave_req)

    @staticmethod
    async def reject_leave(
        request_id: int, approver_id: int, reason: str | None, db: AsyncSession
    ) -> LeaveRequestResponse:
        result = await db.execute(
            select(LeaveRequest)
            .options(selectinload(LeaveRequest.leave_type), selectinload(LeaveRequest.employee))
            .where(LeaveRequest.id == request_id)
        )
        leave_req = result.scalar_one_or_none()
        if not leave_req:
            raise NotFoundException("Leave request not found")

        if leave_req.status != LeaveStatus.PENDING:
            raise BadRequestException(f"Cannot reject a {leave_req.status} request")

        leave_req.status = LeaveStatus.REJECTED
        leave_req.approved_by = approver_id
        leave_req.approved_at = datetime.now(timezone.utc)
        leave_req.rejection_reason = reason

        await db.flush()

        await event_bus.publish("leave.rejected", {
            "request_id": leave_req.id,
            "employee_id": leave_req.employee_id,
        })

        return LeaveService._to_response(leave_req)

    @staticmethod
    async def cancel_leave(request_id: int, employee_id: int, db: AsyncSession) -> LeaveRequestResponse:
        result = await db.execute(
            select(LeaveRequest)
            .options(selectinload(LeaveRequest.leave_type), selectinload(LeaveRequest.employee))
            .where(LeaveRequest.id == request_id, LeaveRequest.employee_id == employee_id)
        )
        leave_req = result.scalar_one_or_none()
        if not leave_req:
            raise NotFoundException("Leave request not found")

        if leave_req.status not in [LeaveStatus.PENDING, LeaveStatus.APPROVED]:
            raise BadRequestException(f"Cannot cancel a {leave_req.status} request")

        # Restore balance if was approved
        if leave_req.status == LeaveStatus.APPROVED:
            result = await db.execute(
                select(LeaveBalance).where(
                    LeaveBalance.employee_id == leave_req.employee_id,
                    LeaveBalance.leave_type_id == leave_req.leave_type_id,
                    LeaveBalance.year == leave_req.start_date.year,
                )
            )
            balance = result.scalar_one_or_none()
            if balance:
                balance.used -= leave_req.days
                balance.remaining = balance.total - balance.used

        leave_req.status = LeaveStatus.CANCELLED
        await db.flush()

        return LeaveService._to_response(leave_req)

    @staticmethod
    async def get_team_calendar(
        manager_id: int, month: int, year: int, db: AsyncSession
    ) -> list[TeamCalendarEntry]:
        """Get team leave calendar for a month."""
        from datetime import timedelta
        import calendar as cal

        start_date = date(year, month, 1)
        _, last_day = cal.monthrange(year, month)
        end_date = date(year, month, last_day)

        result = await db.execute(
            select(Employee.id).where(
                Employee.reporting_manager_id == manager_id,
                Employee.is_deleted == False,
            )
        )
        report_ids = list(result.scalars().all())
        if not report_ids:
            return []

        result = await db.execute(
            select(LeaveRequest)
            .options(selectinload(LeaveRequest.employee), selectinload(LeaveRequest.leave_type))
            .where(
                LeaveRequest.employee_id.in_(report_ids),
                LeaveRequest.status.in_([LeaveStatus.APPROVED, LeaveStatus.PENDING]),
                LeaveRequest.start_date <= end_date,
                LeaveRequest.end_date >= start_date,
            )
        )
        leaves = result.scalars().all()

        return [
            TeamCalendarEntry(
                employee_id=lr.employee_id,
                employee_name=lr.employee.full_name,
                leave_type=lr.leave_type.name,
                start_date=lr.start_date,
                end_date=lr.end_date,
                status=lr.status,
            )
            for lr in leaves
        ]

    @staticmethod
    async def initialize_leave_balances(employee_id: int, db: AsyncSession):
        """Initialize leave balances for a new employee for current year."""
        current_year = date.today().year
        result = await db.execute(
            select(LeaveType).where(LeaveType.is_active == True)
        )
        leave_types = result.scalars().all()

        for lt in leave_types:
            balance = LeaveBalance(
                employee_id=employee_id,
                leave_type_id=lt.id,
                year=current_year,
                total=lt.default_balance,
                used=0,
                remaining=lt.default_balance,
            )
            db.add(balance)

    @staticmethod
    def _to_response(lr: LeaveRequest) -> LeaveRequestResponse:
        return LeaveRequestResponse(
            id=lr.id,
            employee_id=lr.employee_id,
            employee_name=lr.employee.full_name if lr.employee else None,
            leave_type_id=lr.leave_type_id,
            leave_type_name=lr.leave_type.name if lr.leave_type else None,
            start_date=lr.start_date,
            end_date=lr.end_date,
            days=lr.days,
            reason=lr.reason,
            status=lr.status,
            approved_by=lr.approved_by,
            approved_at=lr.approved_at,
            rejection_reason=lr.rejection_reason,
            created_at=lr.created_at,
        )
