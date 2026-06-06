"""
Helpdesk service - handles ticket CRUD, comments, assignment.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from models.helpdesk import Ticket, TicketComment, TicketCategory, TicketStatus
from models.employee import Employee
from models.user import User
from schemas.helpdesk import (
    TicketCreate, TicketUpdate, TicketResponse, TicketListItem,
    TicketCommentCreate, TicketCommentResponse, TicketCategoryResponse,
)
from utils.pagination import paginate
from exceptions import NotFoundException, BadRequestException
from datetime import datetime, timezone
from events import event_bus


class HelpdeskService:

    @staticmethod
    async def create_ticket(employee_id: int, data: TicketCreate, db: AsyncSession) -> TicketResponse:
        ticket = Ticket(
            employee_id=employee_id,
            category_id=data.category_id,
            subject=data.subject,
            description=data.description,
            priority=data.priority,
            status=TicketStatus.OPEN,
        )
        db.add(ticket)
        await db.flush()

        await event_bus.publish("ticket.created", {
            "ticket_id": ticket.id,
            "employee_id": employee_id,
            "subject": ticket.subject,
        })

        return await HelpdeskService.get_ticket(ticket.id, db)

    @staticmethod
    async def get_ticket(ticket_id: int, db: AsyncSession) -> TicketResponse:
        result = await db.execute(
            select(Ticket)
            .options(
                selectinload(Ticket.employee),
                selectinload(Ticket.category),
                selectinload(Ticket.assignee),
                selectinload(Ticket.comments).selectinload(TicketComment.user),
            )
            .where(Ticket.id == ticket_id)
        )
        ticket = result.scalar_one_or_none()
        if not ticket:
            raise NotFoundException(f"Ticket {ticket_id} not found")

        comments = [
            TicketCommentResponse(
                id=c.id,
                user_id=c.user_id,
                user_name=c.user.email if c.user else None,
                comment=c.comment,
                is_internal=c.is_internal,
                created_at=c.created_at,
            )
            for c in ticket.comments
        ]

        return TicketResponse(
            id=ticket.id,
            employee_id=ticket.employee_id,
            employee_name=ticket.employee.full_name if ticket.employee else None,
            category_id=ticket.category_id,
            category_name=ticket.category.name if ticket.category else None,
            subject=ticket.subject,
            description=ticket.description,
            priority=ticket.priority,
            status=ticket.status,
            assigned_to=ticket.assigned_to,
            assignee_name=ticket.assignee.full_name if ticket.assignee else None,
            resolved_at=ticket.resolved_at,
            created_at=ticket.created_at,
            updated_at=ticket.updated_at,
            comments=comments,
        )

    @staticmethod
    async def list_tickets(
        db: AsyncSession,
        employee_id: int | None = None,
        status: str | None = None,
        page: int = 1,
        per_page: int = 20,
    ) -> dict:
        query = (
            select(Ticket)
            .options(
                selectinload(Ticket.employee),
                selectinload(Ticket.category),
                selectinload(Ticket.assignee),
            )
        )

        if employee_id:
            query = query.where(Ticket.employee_id == employee_id)
        if status:
            query = query.where(Ticket.status == status)

        query = query.order_by(Ticket.created_at.desc())
        result = await paginate(query, db, page, per_page)

        result["items"] = [
            TicketListItem(
                id=t.id,
                subject=t.subject,
                category_name=t.category.name if t.category else None,
                priority=t.priority,
                status=t.status,
                employee_name=t.employee.full_name if t.employee else None,
                assignee_name=t.assignee.full_name if t.assignee else None,
                created_at=t.created_at,
            )
            for t in result["items"]
        ]
        return result

    @staticmethod
    async def update_ticket(ticket_id: int, data: TicketUpdate, db: AsyncSession) -> TicketResponse:
        result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
        ticket = result.scalar_one_or_none()
        if not ticket:
            raise NotFoundException(f"Ticket {ticket_id} not found")

        update_data = data.model_dump(exclude_unset=True)

        if "status" in update_data and update_data["status"] == TicketStatus.RESOLVED:
            ticket.resolved_at = datetime.now(timezone.utc)

        for key, value in update_data.items():
            setattr(ticket, key, value)

        await db.flush()
        return await HelpdeskService.get_ticket(ticket_id, db)

    @staticmethod
    async def add_comment(
        ticket_id: int, user_id: int, data: TicketCommentCreate, db: AsyncSession
    ) -> TicketCommentResponse:
        # Verify ticket exists
        result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
        if not result.scalar_one_or_none():
            raise NotFoundException(f"Ticket {ticket_id} not found")

        comment = TicketComment(
            ticket_id=ticket_id,
            user_id=user_id,
            comment=data.comment,
            is_internal=data.is_internal,
        )
        db.add(comment)
        await db.flush()
        await db.refresh(comment, ["user"])

        return TicketCommentResponse(
            id=comment.id,
            user_id=comment.user_id,
            user_name=comment.user.email if comment.user else None,
            comment=comment.comment,
            is_internal=comment.is_internal,
            created_at=comment.created_at,
        )

    @staticmethod
    async def get_categories(db: AsyncSession) -> list[TicketCategoryResponse]:
        result = await db.execute(select(TicketCategory).order_by(TicketCategory.name))
        return [TicketCategoryResponse.model_validate(c) for c in result.scalars().all()]

    @staticmethod
    async def get_ticket_stats(db: AsyncSession) -> dict:
        """Get ticket statistics for dashboard."""
        result = await db.execute(
            select(Ticket.status, func.count(Ticket.id))
            .group_by(Ticket.status)
        )
        stats = {row[0]: row[1] for row in result.all()}
        return {
            "open": stats.get(TicketStatus.OPEN, 0),
            "in_progress": stats.get(TicketStatus.IN_PROGRESS, 0),
            "resolved": stats.get(TicketStatus.RESOLVED, 0),
            "closed": stats.get(TicketStatus.CLOSED, 0),
            "total": sum(stats.values()),
        }
