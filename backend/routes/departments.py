"""
Department and Designation routes.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.department import (
    DepartmentCreate, DepartmentUpdate, DepartmentResponse,
    DesignationCreate, DesignationUpdate, DesignationResponse,
)
from schemas.common import MessageResponse
from services.department_service import DepartmentService
from utils.dependencies import CurrentUser, AdminUser

router = APIRouter(prefix="/departments", tags=["Departments"])


@router.get("", response_model=list[DepartmentResponse])
async def list_departments(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """List all departments."""
    return await DepartmentService.list_departments(db)


@router.post("", response_model=DepartmentResponse, status_code=201)
async def create_department(
    data: DepartmentCreate,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Create a new department (HR/Admin only)."""
    return await DepartmentService.create_department(data, db)


@router.get("/{dept_id}", response_model=DepartmentResponse)
async def get_department(
    dept_id: int,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get department details."""
    return await DepartmentService.get_department(dept_id, db)


@router.put("/{dept_id}", response_model=DepartmentResponse)
async def update_department(
    dept_id: int,
    data: DepartmentUpdate,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Update department (HR/Admin only)."""
    return await DepartmentService.update_department(dept_id, data, db)


@router.delete("/{dept_id}", response_model=MessageResponse)
async def delete_department(
    dept_id: int,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Soft delete department (HR/Admin only)."""
    await DepartmentService.delete_department(dept_id, db)
    return MessageResponse(message="Department deleted successfully")


# --- Designation routes ---

desig_router = APIRouter(prefix="/designations", tags=["Designations"])


@desig_router.get("", response_model=list[DesignationResponse])
async def list_designations(
    department_id: int | None = None,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """List designations, optionally filtered by department."""
    return await DepartmentService.list_designations(db, department_id)


@desig_router.post("", response_model=DesignationResponse, status_code=201)
async def create_designation(
    data: DesignationCreate,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Create a new designation (HR/Admin only)."""
    return await DepartmentService.create_designation(data, db)


@desig_router.put("/{desig_id}", response_model=DesignationResponse)
async def update_designation(
    desig_id: int,
    data: DesignationUpdate,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Update designation (HR/Admin only)."""
    return await DepartmentService.update_designation(desig_id, data, db)
