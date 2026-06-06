"""
Helpdesk schemas for ticket management.
"""

from pydantic import BaseModel, Field
from datetime import datetime


class TicketCategoryCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: str | None = None


class TicketCategoryResponse(BaseModel):
    id: int
    name: str
    description: str | None = None

    model_config = {"from_attributes": True}


class TicketCreate(BaseModel):
    category_id: int | None = None
    subject: str = Field(..., max_length=255)
    description: str = Field(..., min_length=10)
    priority: str = "medium"


class TicketUpdate(BaseModel):
    subject: str | None = None
    description: str | None = None
    priority: str | None = None
    status: str | None = None
    assigned_to: int | None = None


class TicketResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: str | None = None
    category_id: int | None = None
    category_name: str | None = None
    subject: str
    description: str
    priority: str
    status: str
    assigned_to: int | None = None
    assignee_name: str | None = None
    resolved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    comments: list["TicketCommentResponse"] = []

    model_config = {"from_attributes": True}


class TicketListItem(BaseModel):
    id: int
    subject: str
    category_name: str | None = None
    priority: str
    status: str
    employee_name: str | None = None
    assignee_name: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TicketCommentCreate(BaseModel):
    comment: str = Field(..., min_length=1)
    is_internal: bool = False


class TicketCommentResponse(BaseModel):
    id: int
    user_id: int
    user_name: str | None = None
    comment: str
    is_internal: bool
    created_at: datetime

    model_config = {"from_attributes": True}
