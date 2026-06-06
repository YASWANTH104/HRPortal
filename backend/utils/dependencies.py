"""
FastAPI dependencies for auth, database sessions, and role checking.
"""

from fastapi import Depends, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database import get_db
from models.user import User, Role
from utils.security import decode_token
from exceptions import UnauthorizedException, ForbiddenException
from typing import Annotated


async def get_current_user(
    authorization: str = Header(None),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Extract and validate JWT from Authorization header."""
    if not authorization or not authorization.startswith("Bearer "):
        raise UnauthorizedException("Missing or invalid authorization header")

    token = authorization.split(" ")[1]
    payload = decode_token(token)

    if not payload or payload.get("type") != "access":
        raise UnauthorizedException("Invalid or expired token")

    user_id = int(payload["sub"])
    result = await db.execute(
        select(User).where(User.id == user_id, User.is_active == True)
    )
    user = result.scalar_one_or_none()

    if not user:
        raise UnauthorizedException("User not found or inactive")

    # Eagerly load the role
    await db.refresh(user, ["role", "employee"])
    return user


def require_roles(*allowed_roles: str):
    """Dependency factory that checks if user has one of the allowed roles."""
    async def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role.name not in allowed_roles:
            raise ForbiddenException(
                f"This action requires one of these roles: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_checker


# Type aliases for common role requirements
CurrentUser = Annotated[User, Depends(get_current_user)]
AdminUser = Annotated[User, Depends(require_roles("super_admin", "hr_admin"))]
ManagerUser = Annotated[User, Depends(require_roles("super_admin", "hr_admin", "manager"))]
