"""
Dashboard routes - role-aware dashboard data.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from services.dashboard_service import DashboardService
from utils.dependencies import CurrentUser, AdminUser

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/employee")
async def employee_dashboard(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get employee dashboard data."""
    if not current_user.employee:
        return {"message": "No employee profile linked"}
    return await DashboardService.get_employee_dashboard(current_user.employee.id, db)


@router.get("/manager")
async def manager_dashboard(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get manager dashboard data (includes team info)."""
    if not current_user.employee:
        return {"message": "No employee profile linked"}
    return await DashboardService.get_manager_dashboard(current_user.employee.id, db)


@router.get("/admin")
async def admin_dashboard(
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get admin/HR dashboard data (org-wide metrics)."""
    return await DashboardService.get_admin_dashboard(db)
