"""
Attendance service - handles clock in/out, summaries, team views.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import selectinload
from models.attendance import AttendanceLog, AttendanceStatus
from models.employee import Employee
from schemas.attendance import AttendanceResponse, AttendanceSummary, TeamAttendanceItem
from exceptions import BadRequestException, NotFoundException
from datetime import date, datetime, timezone, timedelta
from events import event_bus
import calendar


class AttendanceService:

    @staticmethod
    async def clock_in(employee_id: int, location: str | None, notes: str | None, db: AsyncSession) -> AttendanceResponse:
        """Clock in for today."""
        today = date.today()

        # Check if already clocked in
        result = await db.execute(
            select(AttendanceLog).where(
                AttendanceLog.employee_id == employee_id,
                AttendanceLog.date == today,
            )
        )
        existing = result.scalar_one_or_none()
        if existing and existing.clock_in:
            raise BadRequestException("Already clocked in for today")

        now = datetime.now(timezone.utc)

        if existing:
            existing.clock_in = now
            existing.status = AttendanceStatus.PRESENT
            existing.clock_in_location = location
            if notes:
                existing.notes = notes
            log = existing
        else:
            log = AttendanceLog(
                employee_id=employee_id,
                date=today,
                clock_in=now,
                status=AttendanceStatus.PRESENT,
                clock_in_location=location,
                notes=notes,
            )
            db.add(log)

        await db.flush()

        await event_bus.publish("attendance.clock_in", {
            "employee_id": employee_id,
            "time": now.isoformat(),
        })

        return AttendanceResponse(
            id=log.id,
            employee_id=log.employee_id,
            date=log.date,
            clock_in=log.clock_in,
            clock_out=log.clock_out,
            total_hours=log.total_hours,
            status=log.status,
            notes=log.notes,
        )

    @staticmethod
    async def clock_out(employee_id: int, location: str | None, notes: str | None, db: AsyncSession) -> AttendanceResponse:
        """Clock out for today."""
        today = date.today()

        result = await db.execute(
            select(AttendanceLog).where(
                AttendanceLog.employee_id == employee_id,
                AttendanceLog.date == today,
            )
        )
        log = result.scalar_one_or_none()

        if not log or not log.clock_in:
            raise BadRequestException("Must clock in before clocking out")

        if log.clock_out:
            raise BadRequestException("Already clocked out for today")

        now = datetime.now(timezone.utc)
        log.clock_out = now
        log.clock_out_location = location

        # Calculate total hours
        if log.clock_in:
            delta = now - log.clock_in
            log.total_hours = round(delta.total_seconds() / 3600, 2)

        if notes:
            log.notes = (log.notes or "") + f" | {notes}"

        await db.flush()

        await event_bus.publish("attendance.clock_out", {
            "employee_id": employee_id,
            "total_hours": log.total_hours,
        })

        return AttendanceResponse(
            id=log.id,
            employee_id=log.employee_id,
            date=log.date,
            clock_in=log.clock_in,
            clock_out=log.clock_out,
            total_hours=log.total_hours,
            status=log.status,
            notes=log.notes,
        )

    @staticmethod
    async def get_my_attendance(
        employee_id: int, month: int, year: int, db: AsyncSession
    ) -> list[AttendanceResponse]:
        """Get attendance logs for an employee for a specific month."""
        start_date = date(year, month, 1)
        _, last_day = calendar.monthrange(year, month)
        end_date = date(year, month, last_day)

        result = await db.execute(
            select(AttendanceLog)
            .where(
                AttendanceLog.employee_id == employee_id,
                AttendanceLog.date >= start_date,
                AttendanceLog.date <= end_date,
            )
            .order_by(AttendanceLog.date)
        )
        logs = result.scalars().all()

        return [
            AttendanceResponse(
                id=log.id,
                employee_id=log.employee_id,
                date=log.date,
                clock_in=log.clock_in,
                clock_out=log.clock_out,
                total_hours=log.total_hours,
                status=log.status,
                notes=log.notes,
            )
            for log in logs
        ]

    @staticmethod
    async def get_attendance_summary(
        employee_id: int, month: int, year: int, db: AsyncSession
    ) -> AttendanceSummary:
        """Get attendance summary for a month."""
        start_date = date(year, month, 1)
        _, last_day = calendar.monthrange(year, month)
        end_date = date(year, month, last_day)

        result = await db.execute(
            select(AttendanceLog)
            .where(
                AttendanceLog.employee_id == employee_id,
                AttendanceLog.date >= start_date,
                AttendanceLog.date <= end_date,
            )
        )
        logs = result.scalars().all()

        # Calculate working days (Mon-Fri)
        working_days = 0
        d = start_date
        while d <= min(end_date, date.today()):
            if d.weekday() < 5:
                working_days += 1
            d += timedelta(days=1)

        present = sum(1 for l in logs if l.status == AttendanceStatus.PRESENT)
        absent = sum(1 for l in logs if l.status == AttendanceStatus.ABSENT)
        half_days = sum(1 for l in logs if l.status == AttendanceStatus.HALF_DAY)
        late = sum(1 for l in logs if l.status == AttendanceStatus.LATE)
        on_leave = sum(1 for l in logs if l.status == AttendanceStatus.ON_LEAVE)
        holidays = sum(1 for l in logs if l.status == AttendanceStatus.HOLIDAY)

        hours = [l.total_hours for l in logs if l.total_hours]
        avg_hours = round(sum(hours) / len(hours), 2) if hours else 0.0

        return AttendanceSummary(
            employee_id=employee_id,
            month=month,
            year=year,
            total_working_days=working_days,
            present_days=present,
            absent_days=absent,
            half_days=half_days,
            late_days=late,
            leave_days=on_leave,
            holidays=holidays,
            average_hours=avg_hours,
        )

    @staticmethod
    async def get_team_attendance(
        manager_id: int, target_date: date, db: AsyncSession
    ) -> list[TeamAttendanceItem]:
        """Get today's attendance for a manager's team."""
        # Get direct reports
        result = await db.execute(
            select(Employee)
            .options(selectinload(Employee.department))
            .where(Employee.reporting_manager_id == manager_id, Employee.is_deleted == False)
        )
        team = result.scalars().all()

        items = []
        for emp in team:
            # Get attendance for date
            att_result = await db.execute(
                select(AttendanceLog).where(
                    AttendanceLog.employee_id == emp.id,
                    AttendanceLog.date == target_date,
                )
            )
            att = att_result.scalar_one_or_none()

            items.append(TeamAttendanceItem(
                employee_id=emp.id,
                employee_name=emp.full_name,
                employee_code=emp.employee_id,
                department=emp.department.name if emp.department else None,
                status=att.status if att else "absent",
                clock_in=att.clock_in if att else None,
                clock_out=att.clock_out if att else None,
                total_hours=att.total_hours if att else None,
            ))

        return items

    @staticmethod
    async def get_today_status(employee_id: int, db: AsyncSession) -> AttendanceResponse | None:
        """Get today's attendance status for an employee."""
        today = date.today()
        result = await db.execute(
            select(AttendanceLog).where(
                AttendanceLog.employee_id == employee_id,
                AttendanceLog.date == today,
            )
        )
        log = result.scalar_one_or_none()
        if not log:
            return None
        return AttendanceResponse(
            id=log.id,
            employee_id=log.employee_id,
            date=log.date,
            clock_in=log.clock_in,
            clock_out=log.clock_out,
            total_hours=log.total_hours,
            status=log.status,
            notes=log.notes,
        )
