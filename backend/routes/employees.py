"""
Employee routes - CRUD, directory, org chart.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.employee import EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListItem, OrgChartNode
from schemas.common import MessageResponse
from services.employee_service import EmployeeService
from utils.dependencies import CurrentUser, AdminUser

router = APIRouter(prefix="/employees", tags=["Employees"])


@router.get("")
async def list_employees(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str | None = None,
    department_id: int | None = None,
    employment_status: str | None = None,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """List employees with pagination, search, and filters."""
    return await EmployeeService.list_employees(
        db, page, per_page, search, department_id, employment_status
    )


@router.post("", response_model=EmployeeResponse, status_code=201)
async def create_employee(
    data: EmployeeCreate,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Create a new employee (HR/Admin only)."""
    employee = await EmployeeService.create_employee(data, db)

    # Initialize leave balances
    from services.leave_service import LeaveService
    await LeaveService.initialize_leave_balances(employee.id, db)

    return employee


@router.get("/org-chart", response_model=list[OrgChartNode])
async def get_org_chart(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get organization chart."""
    return await EmployeeService.get_org_chart(db)


@router.get("/directory")
async def get_directory(
    search: str | None = None,
    department_id: int | None = None,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get employee directory."""
    return await EmployeeService.list_employees(
        db, page=1, per_page=500, search=search, department_id=department_id
    )


@router.get("/{employee_id}", response_model=EmployeeResponse)
async def get_employee(
    employee_id: int,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get employee details."""
    return await EmployeeService.get_employee(employee_id, db)


@router.put("/{employee_id}", response_model=EmployeeResponse)
async def update_employee(
    employee_id: int,
    data: EmployeeUpdate,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Update employee details."""
    return await EmployeeService.update_employee(employee_id, data, db)


@router.delete("/{employee_id}", response_model=MessageResponse)
async def delete_employee(
    employee_id: int,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Soft delete employee (HR/Admin only)."""
    await EmployeeService.delete_employee(employee_id, db)
    return MessageResponse(message="Employee deleted successfully")


@router.get("/{employee_id}/team", response_model=list[EmployeeListItem])
async def get_team(
    employee_id: int,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get direct reports for a manager."""
    return await EmployeeService.get_direct_reports(employee_id, db)
