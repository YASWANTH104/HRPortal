"""
Department and Designation schemas.
"""

from pydantic import BaseModel, Field
from datetime import datetime


class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = None
    head_id: int | None = None
    parent_id: int | None = None


class DepartmentUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    head_id: int | None = None
    parent_id: int | None = None


class DepartmentResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    head_id: int | None = None
    head_name: str | None = None
    parent_id: int | None = None
    parent_name: str | None = None
    employee_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class DepartmentTreeNode(BaseModel):
    id: int
    name: str
    description: str | None = None
    head_name: str | None = None
    employee_count: int = 0
    children: list["DepartmentTreeNode"] = []


class DesignationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    level: int = 1
    department_id: int | None = None


class DesignationUpdate(BaseModel):
    title: str | None = None
    level: int | None = None
    department_id: int | None = None


class DesignationResponse(BaseModel):
    id: int
    title: str
    level: int
    department_id: int | None = None
    department_name: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
