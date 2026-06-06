"""
Employee service - handles employee CRUD, directory, org chart.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from sqlalchemy.orm import selectinload
from models.employee import Employee, EmergencyContact
from models.user import User, Role
from models.department import Department, Designation
from schemas.employee import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse,
    EmployeeListItem, OrgChartNode, EmergencyContactResponse,
)
from utils.security import hash_password
from utils.pagination import paginate
from exceptions import NotFoundException, ConflictException, BadRequestException
from events import event_bus


class EmployeeService:

    @staticmethod
    async def create_employee(data: EmployeeCreate, db: AsyncSession) -> EmployeeResponse:
        """Create a new employee with associated user account."""
        # Check email uniqueness
        result = await db.execute(select(User).where(User.email == data.email))
        if result.scalar_one_or_none():
            raise ConflictException(f"User with email {data.email} already exists")

        # Get employee role
        result = await db.execute(select(Role).where(Role.name == "employee"))
        employee_role = result.scalar_one_or_none()
        if not employee_role:
            raise BadRequestException("Employee role not found. Run seed data first.")

        # Create user account
        user = User(
            email=data.email,
            password_hash=hash_password(data.password),
            role_id=employee_role.id,
        )
        db.add(user)
        await db.flush()

        # Generate employee ID
        result = await db.execute(select(func.count(Employee.id)))
        count = result.scalar() or 0
        emp_id = f"NAB{str(count + 1).zfill(4)}"

        # Create employee
        employee = Employee(
            user_id=user.id,
            employee_id=emp_id,
            first_name=data.first_name,
            last_name=data.last_name,
            email=data.email,
            phone=data.phone,
            date_of_birth=data.date_of_birth,
            gender=data.gender,
            blood_group=data.blood_group,
            marital_status=data.marital_status,
            department_id=data.department_id,
            designation_id=data.designation_id,
            reporting_manager_id=data.reporting_manager_id,
            date_of_joining=data.date_of_joining,
            employment_type=data.employment_type,
            address_line1=data.address_line1,
            address_line2=data.address_line2,
            city=data.city,
            state=data.state,
            country=data.country,
            zip_code=data.zip_code,
        )
        db.add(employee)
        await db.flush()
        await db.refresh(employee, ["department", "designation", "reporting_manager"])

        await event_bus.publish("employee.created", {
            "employee_id": employee.id,
            "name": employee.full_name,
            "email": employee.email,
        })

        return EmployeeService._to_response(employee)

    @staticmethod
    async def get_employee(employee_id: int, db: AsyncSession) -> EmployeeResponse:
        """Get employee by ID."""
        result = await db.execute(
            select(Employee)
            .options(
                selectinload(Employee.department),
                selectinload(Employee.designation),
                selectinload(Employee.reporting_manager),
            )
            .where(Employee.id == employee_id, Employee.is_deleted == False)
        )
        employee = result.scalar_one_or_none()
        if not employee:
            raise NotFoundException(f"Employee with id {employee_id} not found")
        return EmployeeService._to_response(employee)

    @staticmethod
    async def list_employees(
        db: AsyncSession,
        page: int = 1,
        per_page: int = 20,
        search: str | None = None,
        department_id: int | None = None,
        employment_status: str | None = None,
    ) -> dict:
        """List employees with pagination, search, and filters."""
        query = (
            select(Employee)
            .options(
                selectinload(Employee.department),
                selectinload(Employee.designation),
            )
            .where(Employee.is_deleted == False)
        )

        if search:
            search_term = f"%{search}%"
            query = query.where(
                or_(
                    Employee.first_name.ilike(search_term),
                    Employee.last_name.ilike(search_term),
                    Employee.email.ilike(search_term),
                    Employee.employee_id.ilike(search_term),
                )
            )

        if department_id:
            query = query.where(Employee.department_id == department_id)

        if employment_status:
            query = query.where(Employee.employment_status == employment_status)

        query = query.order_by(Employee.first_name)
        result = await paginate(query, db, page, per_page)

        result["items"] = [
            EmployeeListItem(
                id=emp.id,
                employee_id=emp.employee_id,
                first_name=emp.first_name,
                last_name=emp.last_name,
                full_name=emp.full_name,
                email=emp.email,
                department_name=emp.department.name if emp.department else None,
                designation_title=emp.designation.title if emp.designation else None,
                employment_status=emp.employment_status,
                profile_photo_url=emp.profile_photo_url,
                date_of_joining=emp.date_of_joining,
            )
            for emp in result["items"]
        ]
        return result

    @staticmethod
    async def update_employee(
        employee_id: int, data: EmployeeUpdate, db: AsyncSession
    ) -> EmployeeResponse:
        """Update an employee."""
        result = await db.execute(
            select(Employee).where(Employee.id == employee_id, Employee.is_deleted == False)
        )
        employee = result.scalar_one_or_none()
        if not employee:
            raise NotFoundException(f"Employee with id {employee_id} not found")

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(employee, key, value)

        await db.flush()
        await db.refresh(employee, ["department", "designation", "reporting_manager"])

        await event_bus.publish("employee.updated", {
            "employee_id": employee.id,
            "changes": update_data,
        })

        return EmployeeService._to_response(employee)

    @staticmethod
    async def delete_employee(employee_id: int, db: AsyncSession):
        """Soft delete an employee."""
        result = await db.execute(
            select(Employee).where(Employee.id == employee_id, Employee.is_deleted == False)
        )
        employee = result.scalar_one_or_none()
        if not employee:
            raise NotFoundException(f"Employee with id {employee_id} not found")

        from datetime import datetime, timezone
        employee.is_deleted = True
        employee.deleted_at = datetime.now(timezone.utc)
        employee.employment_status = "terminated"

        # Deactivate user account
        result = await db.execute(select(User).where(User.id == employee.user_id))
        user = result.scalar_one_or_none()
        if user:
            user.is_active = False

        await event_bus.publish("employee.deleted", {"employee_id": employee.id})

    @staticmethod
    async def get_org_chart(db: AsyncSession) -> list[OrgChartNode]:
        """Get organization chart as tree structure."""
        result = await db.execute(
            select(Employee)
            .options(selectinload(Employee.designation), selectinload(Employee.department))
            .where(Employee.is_deleted == False)
        )
        employees = result.scalars().all()

        # Build tree
        emp_map = {}
        roots = []

        for emp in employees:
            node = OrgChartNode(
                id=emp.id,
                employee_id=emp.employee_id,
                name=emp.full_name,
                designation=emp.designation.title if emp.designation else None,
                department=emp.department.name if emp.department else None,
                profile_photo_url=emp.profile_photo_url,
            )
            emp_map[emp.id] = (node, emp.reporting_manager_id)

        for emp_id, (node, manager_id) in emp_map.items():
            if manager_id and manager_id in emp_map:
                emp_map[manager_id][0].children.append(node)
            else:
                roots.append(node)

        return roots

    @staticmethod
    async def get_direct_reports(employee_id: int, db: AsyncSession) -> list[EmployeeListItem]:
        """Get direct reports for a manager."""
        result = await db.execute(
            select(Employee)
            .options(selectinload(Employee.department), selectinload(Employee.designation))
            .where(Employee.reporting_manager_id == employee_id, Employee.is_deleted == False)
        )
        employees = result.scalars().all()
        return [
            EmployeeListItem(
                id=emp.id,
                employee_id=emp.employee_id,
                first_name=emp.first_name,
                last_name=emp.last_name,
                full_name=emp.full_name,
                email=emp.email,
                department_name=emp.department.name if emp.department else None,
                designation_title=emp.designation.title if emp.designation else None,
                employment_status=emp.employment_status,
                profile_photo_url=emp.profile_photo_url,
                date_of_joining=emp.date_of_joining,
            )
            for emp in employees
        ]

    @staticmethod
    def _to_response(employee: Employee) -> EmployeeResponse:
        return EmployeeResponse(
            id=employee.id,
            employee_id=employee.employee_id,
            first_name=employee.first_name,
            last_name=employee.last_name,
            full_name=employee.full_name,
            email=employee.email,
            phone=employee.phone,
            date_of_birth=employee.date_of_birth,
            gender=employee.gender,
            blood_group=employee.blood_group,
            marital_status=employee.marital_status,
            department_id=employee.department_id,
            department_name=employee.department.name if employee.department else None,
            designation_id=employee.designation_id,
            designation_title=employee.designation.title if employee.designation else None,
            reporting_manager_id=employee.reporting_manager_id,
            reporting_manager_name=employee.reporting_manager.full_name if employee.reporting_manager else None,
            date_of_joining=employee.date_of_joining,
            employment_type=employee.employment_type,
            employment_status=employee.employment_status,
            address_line1=employee.address_line1,
            address_line2=employee.address_line2,
            city=employee.city,
            state=employee.state,
            country=employee.country,
            zip_code=employee.zip_code,
            profile_photo_url=employee.profile_photo_url,
            created_at=employee.created_at,
            updated_at=employee.updated_at,
        )
