"""
Department service - handles department and designation CRUD.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from models.department import Department, Designation
from models.employee import Employee
from schemas.department import (
    DepartmentCreate, DepartmentUpdate, DepartmentResponse, DepartmentTreeNode,
    DesignationCreate, DesignationUpdate, DesignationResponse,
)
from exceptions import NotFoundException, ConflictException


class DepartmentService:

    @staticmethod
    async def create_department(data: DepartmentCreate, db: AsyncSession) -> DepartmentResponse:
        result = await db.execute(select(Department).where(Department.name == data.name))
        if result.scalar_one_or_none():
            raise ConflictException(f"Department '{data.name}' already exists")

        dept = Department(**data.model_dump())
        db.add(dept)
        await db.flush()
        return await DepartmentService.get_department(dept.id, db)

    @staticmethod
    async def get_department(dept_id: int, db: AsyncSession) -> DepartmentResponse:
        result = await db.execute(
            select(Department)
            .options(selectinload(Department.head), selectinload(Department.parent))
            .where(Department.id == dept_id, Department.is_deleted == False)
        )
        dept = result.scalar_one_or_none()
        if not dept:
            raise NotFoundException(f"Department {dept_id} not found")

        # Count employees
        count_result = await db.execute(
            select(func.count(Employee.id))
            .where(Employee.department_id == dept_id, Employee.is_deleted == False)
        )
        emp_count = count_result.scalar() or 0

        return DepartmentResponse(
            id=dept.id,
            name=dept.name,
            description=dept.description,
            head_id=dept.head_id,
            head_name=dept.head.full_name if dept.head else None,
            parent_id=dept.parent_id,
            parent_name=dept.parent.name if dept.parent else None,
            employee_count=emp_count,
            created_at=dept.created_at,
        )

    @staticmethod
    async def list_departments(db: AsyncSession) -> list[DepartmentResponse]:
        result = await db.execute(
            select(Department)
            .options(selectinload(Department.head), selectinload(Department.parent))
            .where(Department.is_deleted == False)
            .order_by(Department.name)
        )
        departments = result.scalars().all()

        responses = []
        for dept in departments:
            count_result = await db.execute(
                select(func.count(Employee.id))
                .where(Employee.department_id == dept.id, Employee.is_deleted == False)
            )
            emp_count = count_result.scalar() or 0

            responses.append(DepartmentResponse(
                id=dept.id,
                name=dept.name,
                description=dept.description,
                head_id=dept.head_id,
                head_name=dept.head.full_name if dept.head else None,
                parent_id=dept.parent_id,
                parent_name=dept.parent.name if dept.parent else None,
                employee_count=emp_count,
                created_at=dept.created_at,
            ))
        return responses

    @staticmethod
    async def update_department(dept_id: int, data: DepartmentUpdate, db: AsyncSession) -> DepartmentResponse:
        result = await db.execute(
            select(Department).where(Department.id == dept_id, Department.is_deleted == False)
        )
        dept = result.scalar_one_or_none()
        if not dept:
            raise NotFoundException(f"Department {dept_id} not found")

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(dept, key, value)

        await db.flush()
        return await DepartmentService.get_department(dept.id, db)

    @staticmethod
    async def delete_department(dept_id: int, db: AsyncSession):
        result = await db.execute(
            select(Department).where(Department.id == dept_id, Department.is_deleted == False)
        )
        dept = result.scalar_one_or_none()
        if not dept:
            raise NotFoundException(f"Department {dept_id} not found")

        from datetime import datetime, timezone
        dept.is_deleted = True
        dept.deleted_at = datetime.now(timezone.utc)

    # --- Designation operations ---

    @staticmethod
    async def create_designation(data: DesignationCreate, db: AsyncSession) -> DesignationResponse:
        desig = Designation(**data.model_dump())
        db.add(desig)
        await db.flush()
        await db.refresh(desig, ["department"])
        return DesignationResponse(
            id=desig.id,
            title=desig.title,
            level=desig.level,
            department_id=desig.department_id,
            department_name=desig.department.name if desig.department else None,
            created_at=desig.created_at,
        )

    @staticmethod
    async def list_designations(db: AsyncSession, department_id: int | None = None) -> list[DesignationResponse]:
        query = select(Designation).options(selectinload(Designation.department))
        if department_id:
            query = query.where(Designation.department_id == department_id)
        query = query.order_by(Designation.level, Designation.title)

        result = await db.execute(query)
        designations = result.scalars().all()
        return [
            DesignationResponse(
                id=d.id,
                title=d.title,
                level=d.level,
                department_id=d.department_id,
                department_name=d.department.name if d.department else None,
                created_at=d.created_at,
            )
            for d in designations
        ]

    @staticmethod
    async def update_designation(desig_id: int, data: DesignationUpdate, db: AsyncSession) -> DesignationResponse:
        result = await db.execute(select(Designation).where(Designation.id == desig_id))
        desig = result.scalar_one_or_none()
        if not desig:
            raise NotFoundException(f"Designation {desig_id} not found")

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(desig, key, value)

        await db.flush()
        await db.refresh(desig, ["department"])
        return DesignationResponse(
            id=desig.id,
            title=desig.title,
            level=desig.level,
            department_id=desig.department_id,
            department_name=desig.department.name if desig.department else None,
            created_at=desig.created_at,
        )
