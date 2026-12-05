import os
import warnings

from pydantic import BaseModel, field_validator, model_validator
from dotenv import load_dotenv

load_dotenv()

_DEFAULT_JWT_SECRET = "change-me-in-production"  # nosec B105 — intentional placeholder, validated at startup


_DEFAULT_CORS = "http://localhost:5173,http://127.0.0.1:5173"


def _env_bool(name: str) -> bool:
    return os.getenv(name, "false").strip().lower() in ("true", "1", "yes")


def _split_csv(value: str) -> list[str]:
    return [o.strip().rstrip("/") for o in value.split(",") if o.strip()]


class Settings(BaseModel):
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", _DEFAULT_JWT_SECRET)
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")
    API_BASE_URL: str = os.getenv("API_BASE_URL", "http://localhost:8000")
    APP_PORT: int = int(os.getenv("APP_PORT", "8000"))
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO").upper()
    MAIL_BACKEND: str = os.getenv("MAIL_BACKEND", "console").strip().lower()
    MAIL_ALLOW_CONSOLE: bool = _env_bool("MAIL_ALLOW_CONSOLE")
    MAIL_FROM: str = os.getenv("MAIL_FROM", "")
    MAIL_FROM_NAME: str = os.getenv("MAIL_FROM_NAME", "2TruePrice")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_USE_SSL: bool = _env_bool("SMTP_USE_SSL")
    SMTP_STARTTLS: bool = os.getenv("SMTP_STARTTLS", "true").strip().lower() in ("true", "1", "yes")
    SMTP_TIMEOUT: int = int(os.getenv("SMTP_TIMEOUT", "10"))
    COMPANY_LEAD_INBOX: str = os.getenv("COMPANY_LEAD_INBOX", "")
    DEPLOYMENT: bool = _env_bool("DEPLOYMENT")
    # Only when the sole public path is a Cloudflare Tunnel (prod): Cloudflare overwrites this header.
    TRUST_CF_CONNECTING_IP: bool = _env_bool("TRUST_CF_CONNECTING_IP")
    CORS_ORIGINS: list[str] = _split_csv(os.getenv("CORS_ORIGINS") or _DEFAULT_CORS)
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "")
    ADMIN_NAME: str = os.getenv("ADMIN_NAME", "Admin")
    ADMIN_PHONE: str = os.getenv("ADMIN_PHONE", "0000000000")

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _parse_cors(cls, v):
        return _split_csv(v) if isinstance(v, str) else v

    @model_validator(mode="after")
    def _validate_secrets(self) -> "Settings":
        if not self.DATABASE_URL:
            raise ValueError("DATABASE_URL must be set in the environment")
        if self.DEPLOYMENT and not self.COMPANY_LEAD_INBOX:
            raise ValueError("COMPANY_LEAD_INBOX must be set when DEPLOYMENT is true")
        if self.MAIL_BACKEND not in ("smtp", "console"):
            raise ValueError("MAIL_BACKEND must be 'smtp' or 'console'")
        if self.DEPLOYMENT and self.MAIL_BACKEND == "console" and not self.MAIL_ALLOW_CONSOLE:
            raise ValueError("MAIL_BACKEND=console is refused when DEPLOYMENT is true (set MAIL_ALLOW_CONSOLE=true to override)")
        if self.MAIL_BACKEND == "smtp" and not (self.SMTP_HOST and (self.MAIL_FROM or self.SMTP_USERNAME)):
            raise ValueError("MAIL_BACKEND=smtp requires SMTP_HOST and MAIL_FROM")
        if self.JWT_SECRET_KEY == _DEFAULT_JWT_SECRET:
            warnings.warn(
                "JWT_SECRET_KEY is using the default insecure value. "
                "Set JWT_SECRET_KEY in your environment before deploying.",
                stacklevel=2,
            )
        return self


settings = Settings()


def validate_runtime_settings() -> None:
    if not settings.JWT_SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY must be set")
    if settings.JWT_SECRET_KEY.lower() == "change-me-in-production":
        raise RuntimeError("JWT_SECRET_KEY must not use the insecure default value")
