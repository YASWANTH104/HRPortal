"""
Helpdesk routes - ticket CRUD, comments.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.helpdesk import (
    TicketCreate, TicketUpdate, TicketResponse,
    TicketCommentCreate, TicketCommentResponse, TicketCategoryResponse,
)
from services.helpdesk_service import HelpdeskService
from utils.dependencies import CurrentUser, AdminUser

router = APIRouter(prefix="/helpdesk", tags=["Helpdesk"])


@router.get("/categories", response_model=list[TicketCategoryResponse])
async def get_categories(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get ticket categories."""
    return await HelpdeskService.get_categories(db)


@router.get("/tickets")
async def list_tickets(
    status: str | None = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """List tickets (filtered by role)."""
    # Admin sees all, employees see only their own
    employee_id = None
    if current_user.role.name == "employee":
        employee_id = current_user.employee.id if current_user.employee else None

    return await HelpdeskService.list_tickets(db, employee_id, status, page, per_page)


@router.post("/tickets", response_model=TicketResponse, status_code=201)
async def create_ticket(
    data: TicketCreate,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Create a new support ticket."""
    return await HelpdeskService.create_ticket(current_user.employee.id, data, db)


@router.get("/tickets/{ticket_id}", response_model=TicketResponse)
async def get_ticket(
    ticket_id: int,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get ticket details with comments."""
    return await HelpdeskService.get_ticket(ticket_id, db)


@router.put("/tickets/{ticket_id}", response_model=TicketResponse)
async def update_ticket(
    ticket_id: int,
    data: TicketUpdate,
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Update ticket (HR/Admin only)."""
    return await HelpdeskService.update_ticket(ticket_id, data, db)


@router.post("/tickets/{ticket_id}/comments", response_model=TicketCommentResponse, status_code=201)
async def add_comment(
    ticket_id: int,
    data: TicketCommentCreate,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Add a comment to a ticket."""
    return await HelpdeskService.add_comment(ticket_id, current_user.id, data, db)


@router.get("/stats")
async def get_stats(
    current_user: AdminUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get ticket statistics (HR/Admin only)."""
    return await HelpdeskService.get_ticket_stats(db)
