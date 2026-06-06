"""
Attendance schemas.
"""

from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional


class ClockInRequest(BaseModel):
    location: str | None = None
    notes: str | None = None


class ClockOutRequest(BaseModel):
    location: str | None = None
    notes: str | None = None


class AttendanceResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: str | None = None
    date: date
    clock_in: datetime | None = None
    clock_out: datetime | None = None
    total_hours: float | None = None
    status: str
    notes: str | None = None

    model_config = {"from_attributes": True}


class AttendanceSummary(BaseModel):
    """Monthly attendance summary for an employee."""
    employee_id: int
    month: int
    year: int
    total_working_days: int = 0
    present_days: int = 0
    absent_days: int = 0
    half_days: int = 0
    late_days: int = 0
    leave_days: int = 0
    holidays: int = 0
    average_hours: float = 0.0


class TeamAttendanceItem(BaseModel):
    employee_id: int
    employee_name: str
    employee_code: str
    department: str | None = None
    status: str
    clock_in: datetime | None = None
    clock_out: datetime | None = None
    total_hours: float | None = None
