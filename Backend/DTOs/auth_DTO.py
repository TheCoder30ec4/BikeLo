from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, EmailStr, Field


def _norm_email(v):
    return v.strip().lower() if isinstance(v, str) else v


def _max_72_bytes(v: str) -> str:
    if len(v.encode("utf-8")) > 72:
        raise ValueError("Password must be at most 72 bytes (UTF-8)")
    return v


NormEmail = Annotated[EmailStr, BeforeValidator(_norm_email)]
NewPassword = Annotated[str, Field(min_length=8, max_length=72), AfterValidator(_max_72_bytes)]


class SignupRequest(BaseModel):
    model_config = {"extra": "forbid"}

    name: str = Field(..., min_length=1, max_length=100)
    email: NormEmail
    password: NewPassword
    phone: str = Field(..., min_length=7, max_length=20)


class LoginRequest(BaseModel):
    email: NormEmail
    # No min_length (seeded admin may have a short password); >72 bytes simply never matches.
    password: str = Field(min_length=1, max_length=1024)


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str = Field(..., min_length=1)


class Message(BaseModel):
    message: str


class SignupResponse(BaseModel):
    message: str
    email: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    role: str
    status: str
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UpdateRoleRequest(BaseModel):
    role: Literal["user", "admin"] = Field(description="user | admin")


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class VerifyOTPRequest(BaseModel):
    email: NormEmail
    verify_otp: str = Field(..., min_length=4, max_length=10, alias="verify-otp")

    class Config:
        populate_by_name = True


class ResendOTPRequest(BaseModel):
    email: NormEmail


# Password reset (production: send email with token/link)
class ForgotPasswordRequest(BaseModel):
    email: NormEmail


class ResetPasswordRequest(BaseModel):
    email: NormEmail
    verify_otp: str = Field(..., min_length=4, max_length=10, alias="verify-otp")
    new_password: NewPassword

    class Config:
        populate_by_name = True
