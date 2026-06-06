"""
Authentication service - handles login, token management, password operations.
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from datetime import datetime, timezone
from models.user import User, Role, RefreshToken
from utils.security import (
    verify_password, hash_password,
    create_access_token, create_refresh_token,
    decode_token,
)
from schemas.auth import LoginResponse, UserResponse
from exceptions import UnauthorizedException, BadRequestException
from events import event_bus


class AuthService:

    @staticmethod
    async def login(email: str, password: str, db: AsyncSession) -> LoginResponse:
        """Authenticate user and return tokens."""
        result = await db.execute(
            select(User).where(User.email == email)
        )
        user = result.scalar_one_or_none()

        if not user or not verify_password(password, user.password_hash):
            raise UnauthorizedException("Invalid email or password")

        if not user.is_active:
            raise UnauthorizedException("Account is deactivated")

        # Load role
        await db.refresh(user, ["role", "employee"])

        # Generate tokens
        access_token = create_access_token(user.id, user.role.name)
        refresh_token_str, expires_at = create_refresh_token(user.id)

        # Store refresh token
        refresh_token = RefreshToken(
            user_id=user.id,
            token=refresh_token_str,
            expires_at=expires_at,
        )
        db.add(refresh_token)

        # Update last login
        user.last_login = datetime.now(timezone.utc)

        await db.flush()

        # Publish event
        await event_bus.publish("user.login", {"user_id": user.id, "email": user.email})

        return LoginResponse(
            access_token=access_token,
            refresh_token=refresh_token_str,
            user=AuthService._user_to_response(user),
        )

    @staticmethod
    async def refresh_token(token: str, db: AsyncSession) -> dict:
        """Refresh an access token using a valid refresh token."""
        payload = decode_token(token)
        if not payload or payload.get("type") != "refresh":
            raise UnauthorizedException("Invalid refresh token")

        user_id = int(payload["sub"])

        # Check token exists in DB
        result = await db.execute(
            select(RefreshToken).where(
                RefreshToken.token == token,
                RefreshToken.user_id == user_id,
                RefreshToken.expires_at > datetime.now(timezone.utc),
            )
        )
        stored_token = result.scalar_one_or_none()
        if not stored_token:
            raise UnauthorizedException("Refresh token expired or revoked")

        # Get user
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user or not user.is_active:
            raise UnauthorizedException("User not found or inactive")

        await db.refresh(user, ["role"])

        # Rotate refresh token
        await db.delete(stored_token)
        new_access = create_access_token(user.id, user.role.name)
        new_refresh, new_expires = create_refresh_token(user.id)
        db.add(RefreshToken(user_id=user.id, token=new_refresh, expires_at=new_expires))

        await db.flush()

        return {
            "access_token": new_access,
            "refresh_token": new_refresh,
            "token_type": "bearer",
        }

    @staticmethod
    async def logout(token: str, db: AsyncSession):
        """Revoke a refresh token."""
        await db.execute(
            delete(RefreshToken).where(RefreshToken.token == token)
        )

    @staticmethod
    async def change_password(
        user: User, current_password: str, new_password: str, db: AsyncSession
    ):
        """Change user password."""
        if not verify_password(current_password, user.password_hash):
            raise BadRequestException("Current password is incorrect")

        user.password_hash = hash_password(new_password)

        # Revoke all refresh tokens (force re-login)
        await db.execute(
            delete(RefreshToken).where(RefreshToken.user_id == user.id)
        )

        await event_bus.publish("user.password_changed", {"user_id": user.id})

    @staticmethod
    def _user_to_response(user: User) -> UserResponse:
        """Convert User model to response schema."""
        return UserResponse(
            id=user.id,
            email=user.email,
            role=user.role.name,
            role_id=user.role_id,
            is_active=user.is_active,
            last_login=user.last_login,
            employee_id=user.employee.id if user.employee else None,
            employee_name=user.employee.full_name if user.employee else None,
            profile_photo_url=user.employee.profile_photo_url if user.employee else None,
        )

    @staticmethod
    async def get_me(user: User, db: AsyncSession) -> UserResponse:
        """Get current user profile."""
        await db.refresh(user, ["role", "employee"])
        return AuthService._user_to_response(user)
