"""
Seed initial data: roles, admin user, leave types, ticket categories, holidays, shifts.
"""

from database import AsyncSessionLocal
from models.user import User, Role
from models.leave import LeaveType
from models.helpdesk import TicketCategory
from models.attendance import Shift
from models.holiday import Holiday
from models.announcement import Announcement
from models.employee import Employee
from utils.security import hash_password
from sqlalchemy import select
from datetime import date, time, datetime, timezone


async def seed_initial_data():
    """Seed the database with initial required data."""
    async with AsyncSessionLocal() as db:
        try:
            # Check if already seeded
            result = await db.execute(select(Role))
            if result.scalars().first():
                return  # Already seeded

            # --- Roles ---
            roles = [
                Role(name="super_admin", description="Full system access", permissions={"all": True}),
                Role(name="hr_admin", description="HR administration access", permissions={
                    "employees": ["read", "write", "delete"],
                    "departments": ["read", "write", "delete"],
                    "attendance": ["read", "write"],
                    "leaves": ["read", "write", "approve"],
                    "helpdesk": ["read", "write", "assign"],
                    "reports": ["read"],
                    "settings": ["read", "write"],
                }),
                Role(name="manager", description="Team management access", permissions={
                    "employees": ["read"],
                    "departments": ["read"],
                    "attendance": ["read"],
                    "leaves": ["read", "approve"],
                    "helpdesk": ["read", "write"],
                }),
                Role(name="employee", description="Employee self-service", permissions={
                    "employees": ["read_self"],
                    "attendance": ["read_self", "clock"],
                    "leaves": ["read_self", "apply"],
                    "helpdesk": ["read_self", "write"],
                }),
            ]
            for role in roles:
                db.add(role)
            await db.flush()

            # --- Admin User ---
            admin_role = roles[0]  # super_admin
            admin_user = User(
                email="admin@nablon.ai",
                password_hash=hash_password("Admin@123"),
                role_id=admin_role.id,
                is_active=True,
            )
            db.add(admin_user)
            await db.flush()

            # Create admin employee profile
            admin_employee = Employee(
                user_id=admin_user.id,
                employee_id="NAB0001",
                first_name="Admin",
                last_name="User",
                email="admin@nablon.ai",
                date_of_joining=date(2024, 1, 1),
                employment_type="full_time",
                employment_status="active",
            )
            db.add(admin_employee)
            await db.flush()

            # --- Leave Types ---
            leave_types = [
                LeaveType(name="Casual Leave", description="For personal/casual reasons", default_balance=12, is_paid=True, carry_forward=False),
                LeaveType(name="Sick Leave", description="For medical reasons", default_balance=12, is_paid=True, carry_forward=True, max_carry_forward=6),
                LeaveType(name="Earned Leave", description="Earned/privilege leave", default_balance=15, is_paid=True, carry_forward=True, max_carry_forward=30),
                LeaveType(name="Maternity Leave", description="For maternity", default_balance=182, is_paid=True, carry_forward=False),
                LeaveType(name="Paternity Leave", description="For paternity", default_balance=15, is_paid=True, carry_forward=False),
                LeaveType(name="Comp Off", description="Compensatory off for extra working days", default_balance=0, is_paid=True, carry_forward=False),
                LeaveType(name="Loss of Pay", description="Leave without pay", default_balance=0, is_paid=False, carry_forward=False),
            ]
            for lt in leave_types:
                db.add(lt)

            # Initialize admin leave balances
            await db.flush()
            from models.leave import LeaveBalance
            current_year = date.today().year
            for lt in leave_types:
                if lt.default_balance > 0:
                    db.add(LeaveBalance(
                        employee_id=admin_employee.id,
                        leave_type_id=lt.id,
                        year=current_year,
                        total=lt.default_balance,
                        used=0,
                        remaining=lt.default_balance,
                    ))

            # --- Ticket Categories ---
            categories = [
                TicketCategory(name="IT Support", description="Technical issues, software, hardware"),
                TicketCategory(name="HR Query", description="General HR queries"),
                TicketCategory(name="Payroll", description="Salary, tax, reimbursement queries"),
                TicketCategory(name="Facilities", description="Office facilities and maintenance"),
                TicketCategory(name="Access & Permissions", description="System access requests"),
                TicketCategory(name="Other", description="Miscellaneous queries"),
            ]
            for cat in categories:
                db.add(cat)

            # --- Default Shift ---
            db.add(Shift(
                name="General",
                start_time=time(9, 0),
                end_time=time(18, 0),
                grace_period_minutes=15,
                is_default=True,
            ))

            # --- Holidays (2026) ---
            holidays_2026 = [
                Holiday(name="Republic Day", date=date(2026, 1, 26), year=2026),
                Holiday(name="Holi", date=date(2026, 3, 10), year=2026),
                Holiday(name="Good Friday", date=date(2026, 4, 3), year=2026),
                Holiday(name="Eid-ul-Fitr", date=date(2026, 3, 21), year=2026),
                Holiday(name="Independence Day", date=date(2026, 8, 15), year=2026),
                Holiday(name="Gandhi Jayanti", date=date(2026, 10, 2), year=2026),
                Holiday(name="Dussehra", date=date(2026, 10, 2), year=2026, is_optional=True),
                Holiday(name="Diwali", date=date(2026, 10, 20), year=2026),
                Holiday(name="Christmas", date=date(2026, 12, 25), year=2026),
            ]
            for h in holidays_2026:
                db.add(h)

            # --- Welcome Announcement ---
            db.add(Announcement(
                title="Welcome to Nablon AI HR Portal! 🎉",
                content="We're excited to launch our new HR Portal. This is your one-stop destination for managing attendance, leaves, company updates, and more. If you need help, raise a ticket in the Helpdesk.",
                author_id=admin_user.id,
                priority="high",
                is_pinned=True,
                published_at=datetime.now(timezone.utc),
            ))

            await db.commit()
            print("  → Roles: super_admin, hr_admin, manager, employee")
            print("  → Admin user: admin@nablon.ai / Admin@123")
            print("  → Leave types: 7 types")
            print("  → Ticket categories: 6 categories")
            print("  → Holidays: 2026 Indian holidays")

        except Exception as e:
            await db.rollback()
            print(f"⚠️ Seed data error (may already exist): {e}")
