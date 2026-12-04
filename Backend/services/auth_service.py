import logging
import uuid
from datetime import datetime, timedelta, timezone

import requests
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import settings
from DTOs.auth_DTO import LoginRequest, ResetPasswordRequest, SignupRequest, VerifyOTPRequest
from repositories.refresh_token_repository import RefreshTokenRepository
from repositories.user_repository import UserRepository
from tables.users import User
from utils.security import (
    DUMMY_HASH,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    verify_password,
)

logger = logging.getLogger(__name__)

SIGNUP_OK = "Account created. Check your email for the verification code."
SIGNUP_OTP_FAILED = (
    "Account created, but we could not send the verification code. Use resend-otp to get a new one."
)
RESEND_MSG = "If the account exists and is unverified, a new verification code has been sent"
FORGOT_MSG = "If the email exists, a reset link will be sent"
BAD_OTP = "Invalid or expired OTP"


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)
        self.refresh_repo = RefreshTokenRepository(db)

    @staticmethod
    def _webhook_headers() -> dict:
        secret = getattr(settings, "N8N_WEBHOOK_SECRET", "")
        return {"X-Webhook-Secret": secret} if secret else {}

    def _send_otp_webhook(self, email: str) -> bool:
        payload = {"email": email}
        if not settings.SEND_OTP_WEBHOOK_URL:
            logger.error("SEND_OTP_WEBHOOK_URL is not configured; OTP not sent")
            return False
        try:
            res = requests.post(
                settings.SEND_OTP_WEBHOOK_URL, json=payload, headers=self._webhook_headers(), timeout=5
            )
            res.raise_for_status()
            return True
        except requests.RequestException as e:
            logger.warning("OTP send webhook failed for %s: %s", email, e)
            return False

    @staticmethod
    def _verification_response_is_valid(response: requests.Response) -> bool:
        """Strict: only a JSON object with a literal boolean true `verified`/`valid`/`success`.

        Plain text ("ok", "true"), bare JSON bools/strings and "status" strings never pass.
        """
        try:
            payload = response.json()
        except ValueError:
            return False
        if not isinstance(payload, dict):
            return False
        return any(payload.get(k) is True for k in ("verified", "valid", "success"))

    def _verify_otp_webhook(self, email: str, otp: str) -> bool | None:
        """True/False = webhook verdict; None = webhook unreachable / non-2xx.

        ponycave: the n8n webhook has no known `purpose` field, so signup and reset OTPs
        are not separated here (same send/verify workflow). Add one when n8n supports it.
        """
        payload = {"email": email, "verify-otp": otp}
        if not settings.VERIFY_OTP_WEBHOOK_URL:
            logger.error("VERIFY_OTP_WEBHOOK_URL is not configured; OTP not verified")
            return None
        try:
            res = requests.post(
                settings.VERIFY_OTP_WEBHOOK_URL, json=payload, headers=self._webhook_headers(), timeout=5
            )
            res.raise_for_status()
            return self._verification_response_is_valid(res)
        except requests.RequestException as e:
            logger.warning("OTP verify webhook failed for %s: %s", email, e)
            return None

    def signup(self, data: SignupRequest) -> dict:
        if self.user_repo.get_by_email(data.email):
            raise HTTPException(status_code=400, detail="User already exists with this email")

        now = datetime.now(timezone.utc)
        user_dict = {
            "name": data.name,
            "email": data.email,
            "password": hash_password(data.password),
            "phone": data.phone,
            "role": "user",
            "status": "active",
            "is_verified": False,
            "created_at": now,
            "updated_at": now,
        }
        try:
            user = self.user_repo.create_user(user_dict)
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(status_code=400, detail="User already exists with this email")

        sent = self._send_otp_webhook(user.email)
        return {"message": SIGNUP_OK if sent else SIGNUP_OTP_FAILED, "email": user.email}

    def resend_otp(self, email: str) -> dict:
        user = self.user_repo.get_by_email(email)
        if user and not user.is_verified and user.status == "active":
            self._send_otp_webhook(email)  # failure is logged; response stays uniform
        return {"message": RESEND_MSG}

    def login(self, data: LoginRequest) -> tuple[str, str]:
        user = self.user_repo.get_by_email(data.email)
        # Always run bcrypt so unknown emails cost the same as wrong passwords.
        ok = verify_password(data.password, user.password if user else DUMMY_HASH)
        if not user or not ok:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        if user.status != "active":
            raise HTTPException(status_code=403, detail="Account is inactive")
        if not user.is_verified:
            raise HTTPException(status_code=403, detail="User not verified")

        jti = str(uuid.uuid4())
        expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        self.refresh_repo.create(user_id=user.id, jti=jti, expires_at=expires_at)

        access = create_access_token(user.id)
        refresh = create_refresh_token(user.id, jti=jti)
        return access, refresh

    def refresh_tokens(self, refresh_token: str) -> tuple[str, str]:
        payload = decode_refresh_token(refresh_token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

        jti = payload.get("jti")
        sub = payload.get("sub")
        try:
            user_id = int(sub)
        except (TypeError, ValueError):
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        if not jti:
            raise HTTPException(status_code=401, detail="Invalid refresh token")

        stored = self.refresh_repo.get_for_update(jti)
        if not stored or stored.user_id != user_id:
            self.db.rollback()
            raise HTTPException(status_code=401, detail="Refresh token revoked or unknown")
        if stored.revoked:
            # Reuse of a rotated/revoked token: assume theft, kill every session.
            self.refresh_repo.revoke_all_for_user(user_id)
            raise HTTPException(status_code=401, detail="Refresh token revoked or unknown")

        user = self.user_repo.get_by_id(user_id)
        if not user:
            self.refresh_repo.revoke_by_jti(jti)
            raise HTTPException(status_code=401, detail="User not found")
        if user.status != "active":
            self.refresh_repo.revoke_all_for_user(user_id)
            raise HTTPException(status_code=403, detail="Account is inactive")
        if not user.is_verified:
            self.refresh_repo.revoke_all_for_user(user_id)
            raise HTTPException(status_code=403, detail="User not verified")

        stored.revoked = True
        new_jti = str(uuid.uuid4())
        expires_at = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        self.refresh_repo.create(user_id=user_id, jti=new_jti, expires_at=expires_at, commit=False)
        self.db.commit()

        return create_access_token(user_id), create_refresh_token(user_id, jti=new_jti)

    def logout(self, refresh_token: str) -> None:
        """Revoke the presented token; silently ignore anything invalid (always 204)."""
        payload = decode_refresh_token(refresh_token)
        if payload and payload.get("jti"):
            self.refresh_repo.revoke_by_jti(payload["jti"])

    def list_all_users(self) -> list:
        return self.user_repo.get_all()

    def update_user_role(self, user_id: int, role: str) -> None:
        if role not in ("user", "admin"):
            raise HTTPException(status_code=400, detail="role must be 'user' or 'admin'")
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        if role != "admin" and user.role == "admin" and user.status == "active":
            # Lock active admin rows so two concurrent demotions cannot both pass.
            admins = (
                self.db.query(User.id)
                .filter(User.role == "admin", User.status == "active")
                .with_for_update()
                .all()
            )
            if len(admins) <= 1:
                self.db.rollback()
                raise HTTPException(status_code=409, detail="Cannot demote the last active admin")
        self.user_repo.update_role(user_id, role)

    def verify_account(self, data: VerifyOTPRequest) -> dict:
        user = self.user_repo.get_by_email(data.email)
        if not user:
            raise HTTPException(status_code=400, detail=BAD_OTP)
        if user.is_verified:
            return {"message": "User is already verified"}

        verdict = self._verify_otp_webhook(data.email, data.verify_otp)
        if verdict is None:
            raise HTTPException(status_code=502, detail="Verification service unavailable")
        if not verdict:
            raise HTTPException(status_code=400, detail=BAD_OTP)

        user.is_verified = True
        self.db.commit()
        return {"message": "User successfully verified"}

    def forgot_password(self, email: str) -> dict:
        user = self.user_repo.get_by_email(email)
        if user:
            self._send_otp_webhook(email)  # failure logged; response stays uniform
        return {"message": FORGOT_MSG}

    def reset_password(self, data: ResetPasswordRequest) -> dict:
        user = self.user_repo.get_by_email(data.email)
        if not user:
            raise HTTPException(status_code=400, detail=BAD_OTP)

        if not self._verify_otp_webhook(data.email, data.verify_otp):
            raise HTTPException(status_code=400, detail=BAD_OTP)

        user.password = hash_password(data.new_password)
        self.refresh_repo.revoke_all_for_user(user.id, commit=False)
        self.db.commit()
        return {"message": "Password successfully reset"}
