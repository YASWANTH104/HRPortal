"""
Leave management schemas.
"""

from pydantic import BaseModel, Field
from datetime import date, datetime


class LeaveTypeCreate(BaseModel):
    name: str = Field(..., max_length=50)
    description: str | None = None
    default_balance: float = 0
    is_paid: bool = True
    carry_forward: bool = False
    max_carry_forward: float = 0


class LeaveTypeResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    default_balance: float
    is_paid: bool
    carry_forward: bool
    max_carry_forward: float
    is_active: bool

    model_config = {"from_attributes": True}


class LeaveBalanceResponse(BaseModel):
    id: int
    leave_type_id: int
    leave_type_name: str
    year: int
    total: float
    used: float
    remaining: float

    model_config = {"from_attributes": True}


class LeaveApplyRequest(BaseModel):
    leave_type_id: int
    start_date: date
    end_date: date
    reason: str | None = None


class LeaveRequestResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: str | None = None
    leave_type_id: int
    leave_type_name: str | None = None
    start_date: date
    end_date: date
    days: float
    reason: str | None = None
    status: str
    approved_by: int | None = None
    approver_name: str | None = None
    approved_at: datetime | None = None
    rejection_reason: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class LeaveActionRequest(BaseModel):
    """For approve/reject actions."""
    rejection_reason: str | None = None


class TeamCalendarEntry(BaseModel):
    employee_id: int
    employee_name: str
    leave_type: str
    start_date: date
    end_date: date
    status: str
