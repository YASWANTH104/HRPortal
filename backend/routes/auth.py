"""
Auth routes - login, logout, refresh, change password.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.auth import LoginRequest, LoginResponse, RefreshTokenRequest, ChangePasswordRequest
from schemas.common import MessageResponse
from services.auth_service import AuthService
from utils.dependencies import CurrentUser

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Authenticate user with email and password."""
    return await AuthService.login(data.email, data.password, db)


@router.post("/logout", response_model=MessageResponse)
async def logout(data: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    """Logout and invalidate refresh token."""
    await AuthService.logout(data.refresh_token, db)
    return MessageResponse(message="Logged out successfully")


@router.post("/refresh")
async def refresh_token(data: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    """Refresh access token using refresh token."""
    return await AuthService.refresh_token(data.refresh_token, db)


@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    data: ChangePasswordRequest,
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Change current user's password."""
    await AuthService.change_password(
        current_user, data.current_password, data.new_password, db
    )
    return MessageResponse(message="Password changed successfully")


@router.get("/me")
async def get_me(
    current_user: CurrentUser = None,
    db: AsyncSession = Depends(get_db),
):
    """Get current authenticated user profile."""
    return await AuthService.get_me(current_user, db)
