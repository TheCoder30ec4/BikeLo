from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import ValidationError
from sqlalchemy.orm import Session

from DataBase.core import get_db
from DTOs.auth_DTO import (
    ForgotPasswordRequest,
    LoginRequest,
    LogoutRequest,
    Message,
    RefreshRequest,
    ResendOTPRequest,
    ResetPasswordRequest,
    SignupRequest,
    SignupResponse,
    TokenResponse,
    UpdateRoleRequest,
    UserResponse,
    VerifyOTPRequest,
)
from dependencies.auth import CurrentUser, RequireAdmin
from services.auth_service import AuthService
from utils.rate_limit import limiter

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=SignupResponse, status_code=201)
@limiter.limit("5/minute")
def signup(
    request: Request,
    data: SignupRequest,
    db: Session = Depends(get_db),
):
    return AuthService(db).signup(data)


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
def login(
    request: Request,
    data: LoginRequest,
    db: Session = Depends(get_db),
):
    """Frontend JSON login endpoint"""
    service = AuthService(db)
    access, refresh = service.login(data)
    return TokenResponse(
        access_token=access,
        refresh_token=refresh,
        token_type="bearer",  # nosec B106 — OAuth2 token type, not a password
    )


@router.post("/swagger-token", response_model=TokenResponse, include_in_schema=False)
@limiter.limit("5/minute")
def swagger_login(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """FastAPI Swagger UI login form endpoint"""
    service = AuthService(db)
    try:
        login_data = LoginRequest(email=form_data.username, password=form_data.password)
    except ValidationError:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    access, refresh = service.login(login_data)
    return TokenResponse(
        access_token=access,
        refresh_token=refresh,
        token_type="bearer",  # nosec B106 — OAuth2 token type, not a password
    )


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("20/minute")
def refresh(
    request: Request,
    data: RefreshRequest,
    db: Session = Depends(get_db),
):
    service = AuthService(db)
    access, refresh = service.refresh_tokens(data.refresh_token)
    return TokenResponse(
        access_token=access,
        refresh_token=refresh,
        token_type="bearer",  # nosec B106 — OAuth2 token type, not a password
    )


@router.post("/logout", status_code=204)
@limiter.limit("20/minute")
def logout(request: Request, data: LogoutRequest, db: Session = Depends(get_db)):
    AuthService(db).logout(data.refresh_token)
    return Response(status_code=204)


@router.get("/me")
def me(current_user: CurrentUser) -> dict:
    """Current user info (requires Bearer token). Example of RBAC-protected route."""
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "phone": current_user.phone,
        "role": current_user.role,
        "status": current_user.status,
    }


# --- Admin-only (RBAC) ---
@router.get("/admin/users", response_model=list[UserResponse])
def list_all_users(
    _: RequireAdmin,
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    """Admin: list all users (no password in response)."""
    service = AuthService(db)
    users = service.list_all_users()
    return [UserResponse.model_validate(u) for u in users]


@router.patch("/admin/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    data: UpdateRoleRequest,
    _: RequireAdmin,
    db: Session = Depends(get_db),
) -> UserResponse:
    """Admin: change a user's role (user | admin)."""
    service = AuthService(db)
    service.update_user_role(user_id, data.role)
    user = service.user_repo.get_by_id(user_id)
    return UserResponse.model_validate(user)


@router.post("/verify-otp", response_model=Message)
@limiter.limit("10/minute")
def verify_otp(
    request: Request,
    data: VerifyOTPRequest,
    db: Session = Depends(get_db),
):
    """Verify OTP and activate account."""
    return AuthService(db).verify_account(data)


@router.post("/resend-otp", response_model=Message, status_code=202)
@limiter.limit("3/minute;10/hour")
def resend_otp(request: Request, data: ResendOTPRequest, db: Session = Depends(get_db)):
    """Resend verification OTP. Uniform response whether or not the email exists."""
    return AuthService(db).resend_otp(data.email)


@router.post("/forgot-password", response_model=Message)
@limiter.limit("3/minute")
def forgot_password(request: Request, data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Send reset OTP to email."""
    return AuthService(db).forgot_password(data.email)


@router.post("/reset-password", response_model=Message)
@limiter.limit("5/minute")
def reset_password(request: Request, data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset password with OTP from email."""
    return AuthService(db).reset_password(data)
