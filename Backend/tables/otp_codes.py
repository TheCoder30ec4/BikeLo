from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Index, Integer, String

from DataBase.core import Base


class OtpCode(Base):
    """One live code per (email, purpose). Only the HMAC of the code is stored."""

    __tablename__ = "otp_codes"
    __table_args__ = (Index("ix_otp_codes_email_purpose", "email", "purpose"),)

    id = Column(Integer, primary_key=True)
    email = Column(String(255), nullable=False)
    purpose = Column(String(16), nullable=False)
    code_hash = Column(String(64), nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
