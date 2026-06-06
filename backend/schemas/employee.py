"""
Employee schemas for CRUD operations.
"""

from pydantic import BaseModel, Field
from datetime import date, datetime
from typing import Optional


class EmployeeCreate(BaseModel):
    """Schema for creating a new employee."""
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    blood_group: str | None = None
    marital_status: str | None = None
    department_id: int | None = None
    designation_id: int | None = None
    reporting_manager_id: int | None = None
    date_of_joining: date
    employment_type: str = "full_time"
    address_line1: str | None = None
    address_line2: str | None = None
    city: str | None = None
    state: str | None = None
    country: str = "India"
    zip_code: str | None = None
    # Password for user account creation
    password: str = Field(default="Welcome@123", min_length=6)


class EmployeeUpdate(BaseModel):
    """Schema for updating an employee."""
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    blood_group: str | None = None
    marital_status: str | None = None
    department_id: int | None = None
    designation_id: int | None = None
    reporting_manager_id: int | None = None
    employment_type: str | None = None
    employment_status: str | None = None
    address_line1: str | None = None
    address_line2: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    zip_code: str | None = None


class EmployeeResponse(BaseModel):
    """Schema for employee response (read model)."""
    id: int
    employee_id: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: str | None = None
    date_of_birth: date | None = None
    gender: str | None = None
    blood_group: str | None = None
    marital_status: str | None = None
    department_id: int | None = None
    department_name: str | None = None
    designation_id: int | None = None
    designation_title: str | None = None
    reporting_manager_id: int | None = None
    reporting_manager_name: str | None = None
    date_of_joining: date
    employment_type: str
    employment_status: str
    address_line1: str | None = None
    address_line2: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    zip_code: str | None = None
    profile_photo_url: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class EmployeeListItem(BaseModel):
    """Lightweight schema for employee lists."""
    id: int
    employee_id: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    department_name: str | None = None
    designation_title: str | None = None
    employment_status: str
    profile_photo_url: str | None = None
    date_of_joining: date

    model_config = {"from_attributes": True}


class EmergencyContactCreate(BaseModel):
    name: str = Field(..., max_length=100)
    relationship: str = Field(..., max_length=50)
    phone: str = Field(..., max_length=20)
    is_primary: bool = False


class EmergencyContactResponse(BaseModel):
    id: int
    name: str
    relationship: str
    phone: str
    is_primary: bool

    model_config = {"from_attributes": True}


class OrgChartNode(BaseModel):
    """Node in the org chart tree."""
    id: int
    employee_id: str
    name: str
    designation: str | None = None
    department: str | None = None
    profile_photo_url: str | None = None
    children: list["OrgChartNode"] = []

    model_config = {"from_attributes": True}
