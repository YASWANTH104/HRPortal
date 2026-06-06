"""
Leave management routes.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.leave import (
    LeaveApplyRequest, LeaveRequestResponse, LeaveBalanceResponse,
    LeaveTypeResponse, LeaveActionRequest, TeamCalendarEntry,
)
from schemas.common import MessageResponse
from services.leave_service import LeaveService
from utils.dependencies import CurrentUser, ManagerUser, AdminUser
from datetime import date

router = APIRouter(prefix="/leaves", tags=["Leave Management"])


@router.get("/types", response_model=list[LeaveTypeResponse])
async def get_leave_types(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get available leave types."""
    return await LeaveService.get_leave_types(db)


@router.get("/balance", response_model=list[LeaveBalanceResponse])
async def get_my_balance(
    year: int = Query(default=None),
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get my leave balances."""
    y = year or date.today().year
    return await LeaveService.get_leave_balances(current_user.employee.id, y, db)


@router.post("/apply", response_model=LeaveRequestResponse, status_code=201)
async def apply_leave(
    data: LeaveApplyRequest,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Apply for leave."""
    return await LeaveService.apply_leave(current_user.employee.id, data, db)


@router.get("/my", response_model=list[LeaveRequestResponse])
async def get_my_leaves(
    status: str | None = None,
    year: int | None = None,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get my leave requests."""
    return await LeaveService.get_my_leaves(current_user.employee.id, db, status, year)


@router.get("/approvals", response_model=list[LeaveRequestResponse])
async def get_pending_approvals(
    current_user: ManagerUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get pending leave approvals for my team (managers only)."""
    return await LeaveService.get_pending_approvals(current_user.employee.id, db)


@router.put("/{request_id}/approve", response_model=LeaveRequestResponse)
async def approve_leave(
    request_id: int,
    current_user: ManagerUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Approve a leave request."""
    return await LeaveService.approve_leave(request_id, current_user.employee.id, db)


@router.put("/{request_id}/reject", response_model=LeaveRequestResponse)
async def reject_leave(
    request_id: int,
    data: LeaveActionRequest,
    current_user: ManagerUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Reject a leave request."""
    return await LeaveService.reject_leave(
        request_id, current_user.employee.id, data.rejection_reason, db
    )


@router.put("/{request_id}/cancel", response_model=LeaveRequestResponse)
async def cancel_leave(
    request_id: int,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Cancel my leave request."""
    return await LeaveService.cancel_leave(request_id, current_user.employee.id, db)


@router.get("/team-calendar", response_model=list[TeamCalendarEntry])
async def get_team_calendar(
    month: int = Query(default=None),
    year: int = Query(default=None),
    current_user: ManagerUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get team leave calendar for a month."""
    today = date.today()
    m = month or today.month
    y = year or today.year
    return await LeaveService.get_team_calendar(current_user.employee.id, m, y, db)
