"""
Common schemas for pagination, responses, and shared types.
"""

from pydantic import BaseModel
from typing import Any, Generic, TypeVar
from datetime import datetime

T = TypeVar("T")


class SuccessResponse(BaseModel):
    """Standard success response wrapper."""
    success: bool = True
    message: str = "Operation successful"
    data: Any = None


class ErrorResponse(BaseModel):
    """Standard error response."""
    success: bool = False
    error: dict


class PaginationParams(BaseModel):
    """Pagination input parameters."""
    page: int = 1
    per_page: int = 20
    search: str | None = None
    sort_by: str = "created_at"
    sort_order: str = "desc"


class PaginatedResponse(BaseModel):
    """Paginated list response."""
    items: list[Any]
    total: int
    page: int
    per_page: int
    total_pages: int
    has_next: bool
    has_prev: bool


class IDResponse(BaseModel):
    """Response with just an ID (for creates)."""
    id: int


class MessageResponse(BaseModel):
    """Simple message response."""
    success: bool = True
    message: str
