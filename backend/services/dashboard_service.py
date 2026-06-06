"""
Dashboard service - aggregates data for role-specific dashboards.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from models.employee import Employee, EmploymentStatus
from models.attendance import AttendanceLog, AttendanceStatus
from models.leave import LeaveRequest, LeaveStatus, LeaveBalance
from models.helpdesk import Ticket, TicketStatus
from models.announcement import Announcement
from models.holiday import Holiday
from datetime import date, datetime, timezone, timedelta


class DashboardService:

    @staticmethod
    async def get_employee_dashboard(employee_id: int, db: AsyncSession) -> dict:
        """Dashboard for regular employees."""
        today = date.today()

        # Today's attendance
        att_result = await db.execute(
            select(AttendanceLog).where(
                AttendanceLog.employee_id == employee_id,
                AttendanceLog.date == today,
            )
        )
        today_attendance = att_result.scalar_one_or_none()

        # Leave balances
        from services.leave_service import LeaveService
        leave_balances = await LeaveService.get_leave_balances(employee_id, today.year, db)

        # Pending leave requests
        result = await db.execute(
            select(func.count(LeaveRequest.id)).where(
                LeaveRequest.employee_id == employee_id,
                LeaveRequest.status == LeaveStatus.PENDING,
            )
        )
        pending_leaves = result.scalar() or 0

        # Upcoming holidays
        result = await db.execute(
            select(Holiday)
            .where(Holiday.date >= today)
            .order_by(Holiday.date)
            .limit(5)
        )
        holidays = [{"name": h.name, "date": h.date.isoformat(), "is_optional": h.is_optional}
                     for h in result.scalars().all()]

        # Recent announcements
        result = await db.execute(
            select(Announcement)
            .where(
                Announcement.published_at <= datetime.now(timezone.utc),
            )
            .order_by(Announcement.is_pinned.desc(), Announcement.published_at.desc())
            .limit(5)
        )
        announcements = [
            {"id": a.id, "title": a.title, "content": a.content[:200],
             "priority": a.priority, "is_pinned": a.is_pinned,
             "published_at": a.published_at.isoformat() if a.published_at else None}
            for a in result.scalars().all()
        ]

        # My open tickets
        result = await db.execute(
            select(func.count(Ticket.id)).where(
                Ticket.employee_id == employee_id,
                Ticket.status.in_([TicketStatus.OPEN, TicketStatus.IN_PROGRESS]),
            )
        )
        open_tickets = result.scalar() or 0

        return {
            "today_attendance": {
                "status": today_attendance.status if today_attendance else "not_clocked_in",
                "clock_in": today_attendance.clock_in.isoformat() if today_attendance and today_attendance.clock_in else None,
                "clock_out": today_attendance.clock_out.isoformat() if today_attendance and today_attendance.clock_out else None,
                "total_hours": today_attendance.total_hours if today_attendance else None,
            },
            "leave_balances": [lb.model_dump() for lb in leave_balances],
            "pending_leaves": pending_leaves,
            "upcoming_holidays": holidays,
            "announcements": announcements,
            "open_tickets": open_tickets,
        }

    @staticmethod
    async def get_manager_dashboard(employee_id: int, db: AsyncSession) -> dict:
        """Dashboard for managers - includes team data."""
        # Get employee dashboard first
        base = await DashboardService.get_employee_dashboard(employee_id, db)

        # Team size
        result = await db.execute(
            select(func.count(Employee.id)).where(
                Employee.reporting_manager_id == employee_id,
                Employee.is_deleted == False,
            )
        )
        team_size = result.scalar() or 0

        # Pending approvals
        result = await db.execute(
            select(Employee.id).where(
                Employee.reporting_manager_id == employee_id,
                Employee.is_deleted == False,
            )
        )
        report_ids = list(result.scalars().all())

        pending_approvals = 0
        if report_ids:
            result = await db.execute(
                select(func.count(LeaveRequest.id)).where(
                    LeaveRequest.employee_id.in_(report_ids),
                    LeaveRequest.status == LeaveStatus.PENDING,
                )
            )
            pending_approvals = result.scalar() or 0

        # Team attendance today
        today = date.today()
        team_present = 0
        if report_ids:
            result = await db.execute(
                select(func.count(AttendanceLog.id)).where(
                    AttendanceLog.employee_id.in_(report_ids),
                    AttendanceLog.date == today,
                    AttendanceLog.status == AttendanceStatus.PRESENT,
                )
            )
            team_present = result.scalar() or 0

        base["team_size"] = team_size
        base["pending_approvals"] = pending_approvals
        base["team_present_today"] = team_present
        base["team_absent_today"] = team_size - team_present

        return base

    @staticmethod
    async def get_admin_dashboard(db: AsyncSession) -> dict:
        """Dashboard for HR admins - org-wide metrics."""
        today = date.today()

        # Total headcount
        result = await db.execute(
            select(func.count(Employee.id)).where(Employee.is_deleted == False)
        )
        total_employees = result.scalar() or 0

        # Active employees
        result = await db.execute(
            select(func.count(Employee.id)).where(
                Employee.is_deleted == False,
                Employee.employment_status == EmploymentStatus.ACTIVE,
            )
        )
        active_employees = result.scalar() or 0

        # New joiners this month
        first_of_month = today.replace(day=1)
        result = await db.execute(
            select(func.count(Employee.id)).where(
                Employee.date_of_joining >= first_of_month,
                Employee.is_deleted == False,
            )
        )
        new_joiners = result.scalar() or 0

        # Department-wise distribution
        result = await db.execute(
            select(
                func.coalesce(Employee.department_id, 0),
                func.count(Employee.id),
            )
            .where(Employee.is_deleted == False)
            .group_by(Employee.department_id)
        )
        dept_dist = [{"department_id": r[0], "count": r[1]} for r in result.all()]

        # Today's attendance
        result = await db.execute(
            select(func.count(AttendanceLog.id)).where(
                AttendanceLog.date == today,
                AttendanceLog.status == AttendanceStatus.PRESENT,
            )
        )
        present_today = result.scalar() or 0

        # Pending leave requests org-wide
        result = await db.execute(
            select(func.count(LeaveRequest.id)).where(
                LeaveRequest.status == LeaveStatus.PENDING,
            )
        )
        pending_leaves = result.scalar() or 0

        # Ticket stats
        from services.helpdesk_service import HelpdeskService
        ticket_stats = await HelpdeskService.get_ticket_stats(db)

        # Recent announcements
        result = await db.execute(
            select(Announcement)
            .order_by(Announcement.is_pinned.desc(), Announcement.published_at.desc())
            .limit(5)
        )
        announcements = [
            {"id": a.id, "title": a.title, "content": a.content[:200],
             "priority": a.priority, "is_pinned": a.is_pinned,
             "published_at": a.published_at.isoformat() if a.published_at else None}
            for a in result.scalars().all()
        ]

        # Upcoming holidays
        result = await db.execute(
            select(Holiday)
            .where(Holiday.date >= today)
            .order_by(Holiday.date)
            .limit(5)
        )
        holidays = [{"name": h.name, "date": h.date.isoformat(), "is_optional": h.is_optional}
                     for h in result.scalars().all()]

        return {
            "total_employees": total_employees,
            "active_employees": active_employees,
            "new_joiners_this_month": new_joiners,
            "present_today": present_today,
            "absent_today": total_employees - present_today,
            "attendance_percentage": round((present_today / total_employees * 100) if total_employees > 0 else 0, 1),
            "pending_leaves": pending_leaves,
            "department_distribution": dept_dist,
            "ticket_stats": ticket_stats,
            "announcements": announcements,
            "upcoming_holidays": holidays,
        }
