"""
Auth schemas for login, token, and user operations.
"""

from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserResponse(BaseModel):
    id: int
    email: str
    role: str
    role_id: int
    is_active: bool
    last_login: datetime | None = None
    employee_id: int | None = None
    employee_name: str | None = None
    profile_photo_url: str | None = None

    model_config = {"from_attributes": True}


class TokenPayload(BaseModel):
    sub: int  # user_id
    role: str
    exp: datetime
    type: str = "access"
