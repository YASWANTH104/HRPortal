"""
Attendance routes - clock in/out, summaries, team views.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.attendance import ClockInRequest, ClockOutRequest, AttendanceResponse, AttendanceSummary
from services.attendance_service import AttendanceService
from utils.dependencies import CurrentUser, ManagerUser
from datetime import date

router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/clock-in", response_model=AttendanceResponse)
async def clock_in(
    data: ClockInRequest,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Clock in for today."""
    employee = current_user.employee
    return await AttendanceService.clock_in(employee.id, data.location, data.notes, db)


@router.post("/clock-out", response_model=AttendanceResponse)
async def clock_out(
    data: ClockOutRequest,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Clock out for today."""
    employee = current_user.employee
    return await AttendanceService.clock_out(employee.id, data.location, data.notes, db)


@router.get("/today", response_model=AttendanceResponse | None)
async def get_today(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get today's attendance status."""
    if not current_user.employee:
        return None
    return await AttendanceService.get_today_status(current_user.employee.id, db)


@router.get("/my", response_model=list[AttendanceResponse])
async def get_my_attendance(
    month: int = Query(default=None),
    year: int = Query(default=None),
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get my attendance logs for a month."""
    today = date.today()
    m = month or today.month
    y = year or today.year
    return await AttendanceService.get_my_attendance(current_user.employee.id, m, y, db)


@router.get("/summary", response_model=AttendanceSummary)
async def get_summary(
    month: int = Query(default=None),
    year: int = Query(default=None),
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get my monthly attendance summary."""
    today = date.today()
    m = month or today.month
    y = year or today.year
    return await AttendanceService.get_attendance_summary(current_user.employee.id, m, y, db)


@router.get("/team")
async def get_team_attendance(
    target_date: date = Query(default=None),
    current_user: ManagerUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get team attendance for a date (managers only)."""
    d = target_date or date.today()
    return await AttendanceService.get_team_attendance(current_user.employee.id, d, db)
