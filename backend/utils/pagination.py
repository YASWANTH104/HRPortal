"""
Pagination utilities.
"""

import math
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession


async def paginate(query, session: AsyncSession, page: int = 1, per_page: int = 20):
    """
    Apply pagination to a SQLAlchemy query.
    Returns (items, total, total_pages, has_next, has_prev).
    """
    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    result = await session.execute(count_query)
    total = result.scalar() or 0

    total_pages = math.ceil(total / per_page) if per_page > 0 else 0

    # Apply offset/limit
    offset = (page - 1) * per_page
    paginated_query = query.offset(offset).limit(per_page)
    result = await session.execute(paginated_query)
    items = result.scalars().all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": total_pages,
        "has_next": page < total_pages,
        "has_prev": page > 1,
    }
