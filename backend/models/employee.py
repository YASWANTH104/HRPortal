"""
Employee and EmergencyContact models.
"""

from sqlalchemy import String, Integer, ForeignKey, DateTime, Date, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship as sa_relationship
from database import Base, TimestampMixin, SoftDeleteMixin
from datetime import date, datetime
from typing import Optional
import enum


class Gender(str, enum.Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class MaritalStatus(str, enum.Enum):
    SINGLE = "single"
    MARRIED = "married"
    DIVORCED = "divorced"
    WIDOWED = "widowed"


class EmploymentType(str, enum.Enum):
    FULL_TIME = "full_time"
    PART_TIME = "part_time"
    CONTRACT = "contract"
    INTERN = "intern"


class EmploymentStatus(str, enum.Enum):
    ACTIVE = "active"
    ON_NOTICE = "on_notice"
    TERMINATED = "terminated"
    RESIGNED = "resigned"
    ON_LEAVE = "on_leave"


class Employee(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    employee_id: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)

    # Personal info
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    gender: Mapped[str | None] = mapped_column(SAEnum(Gender), nullable=True)
    blood_group: Mapped[str | None] = mapped_column(String(5), nullable=True)
    marital_status: Mapped[str | None] = mapped_column(SAEnum(MaritalStatus), nullable=True)

    # Organization
    department_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("departments.id"), nullable=True)
    designation_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("designations.id"), nullable=True)
    reporting_manager_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("employees.id"), nullable=True)
    date_of_joining: Mapped[date] = mapped_column(Date, nullable=False)
    employment_type: Mapped[str] = mapped_column(SAEnum(EmploymentType), default=EmploymentType.FULL_TIME, nullable=False)
    employment_status: Mapped[str] = mapped_column(SAEnum(EmploymentStatus), default=EmploymentStatus.ACTIVE, nullable=False)

    # Address
    address_line1: Mapped[str | None] = mapped_column(String(255), nullable=True)
    address_line2: Mapped[str | None] = mapped_column(String(255), nullable=True)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    country: Mapped[str | None] = mapped_column(String(100), nullable=True, default="India")
    zip_code: Mapped[str | None] = mapped_column(String(10), nullable=True)

    # Profile
    profile_photo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Relationships
    user: Mapped["User"] = sa_relationship("User", back_populates="employee")
    department: Mapped[Optional["Department"]] = sa_relationship("Department", foreign_keys=[department_id])
    designation: Mapped[Optional["Designation"]] = sa_relationship("Designation", foreign_keys=[designation_id])
    reporting_manager: Mapped[Optional["Employee"]] = sa_relationship("Employee", remote_side="Employee.id", foreign_keys=[reporting_manager_id])
    direct_reports: Mapped[list["Employee"]] = sa_relationship("Employee", foreign_keys=[reporting_manager_id])
    emergency_contacts: Mapped[list["EmergencyContact"]] = sa_relationship("EmergencyContact", back_populates="employee")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"


class EmergencyContact(Base, TimestampMixin):
    __tablename__ = "emergency_contacts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    employee_id: Mapped[int] = mapped_column(Integer, ForeignKey("employees.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    relationship: Mapped[str] = mapped_column(String(50), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    is_primary: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Relationships
    employee: Mapped["Employee"] = sa_relationship("Employee", back_populates="emergency_contacts")


# Avoid circular imports
from models.user import User
from models.department import Department, Designation
