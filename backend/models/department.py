"""
Department and Designation models with hierarchical department support.
"""

from sqlalchemy import String, Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base, TimestampMixin, SoftDeleteMixin
from typing import Optional


class Department(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    head_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("employees.id"), nullable=True)
    parent_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("departments.id"), nullable=True)

    # Relationships
    head: Mapped[Optional["Employee"]] = relationship("Employee", foreign_keys=[head_id])
    parent: Mapped[Optional["Department"]] = relationship("Department", remote_side="Department.id", foreign_keys=[parent_id])
    children: Mapped[list["Department"]] = relationship("Department", foreign_keys=[parent_id])
    designations: Mapped[list["Designation"]] = relationship("Designation", back_populates="department")


class Designation(Base, TimestampMixin):
    __tablename__ = "designations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    department_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("departments.id"), nullable=True)

    # Relationships
    department: Mapped[Optional["Department"]] = relationship("Department", back_populates="designations")


from models.employee import Employee
