import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from config import settings
from tables.otp_codes import OtpCode

PURPOSES = ("signup", "reset")
OTP_TTL = timedelta(minutes=10)
MAX_ATTEMPTS = 5
RESEND_COOLDOWN = timedelta(seconds=60)


def _hash(email: str, purpose: str, code: str) -> str:
    msg = f"{purpose}:{email}:{code}".encode()
    return hmac.new(settings.JWT_SECRET_KEY.encode(), msg, hashlib.sha256).hexdigest()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _check_purpose(purpose: str) -> None:
    if purpose not in PURPOSES:
        raise ValueError(f"unknown OTP purpose: {purpose}")


def issue(db: Session, email: str, purpose: str) -> str | None:
    """Create a code, invalidating older ones. Returns the plaintext code, or None inside the resend cooldown."""
    _check_purpose(purpose)
    now = _now()
    rows = db.query(OtpCode).filter_by(email=email, purpose=purpose).with_for_update().all()
    if any(r.created_at + RESEND_COOLDOWN > now for r in rows):
        db.rollback()
        return None
    for r in rows:
        db.delete(r)
    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(OtpCode(email=email, purpose=purpose, code_hash=_hash(email, purpose, code), expires_at=now + OTP_TTL))
    db.commit()
    return code


def discard(db: Session, email: str, purpose: str) -> None:
    """Drop live codes (used when the mail could not be sent, so the user is not stuck in the cooldown)."""
    db.query(OtpCode).filter_by(email=email, purpose=purpose).delete()
    db.commit()


def verify(db: Session, email: str, purpose: str, code: str) -> bool:
    """Single-use check. Every guess counts; the code dies after MAX_ATTEMPTS or on expiry."""
    _check_purpose(purpose)
    row = db.query(OtpCode).filter_by(email=email, purpose=purpose).with_for_update().first()
    if row is None:
        db.rollback()
        return False
    if row.expires_at <= _now() or row.attempts >= MAX_ATTEMPTS:
        db.delete(row)
        db.commit()
        return False
    row.attempts += 1
    ok = hmac.compare_digest(row.code_hash, _hash(email, purpose, code))
    if ok:
        db.delete(row)
    db.commit()
    return ok
