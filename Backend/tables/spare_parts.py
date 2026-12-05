import uuid
from datetime import datetime, timezone

from sqlalchemy import text, Boolean, Column, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from DataBase.core import Base

class SparePart(Base):
    __tablename__ = "spare_parts"

    id = Column(Integer, primary_key=True, index=True)
    public_id = Column(UUID(as_uuid=True), nullable=False, unique=True, index=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    name = Column(String, nullable=False)
    brand = Column(String, nullable=True)
    compatible_models = Column(String, nullable=True) # comma separated or descriptive
    price = Column(Numeric(12, 2), nullable=False)
    condition = Column(String, nullable=True) # New, Used, etc.
    description = Column(String, nullable=True)
    is_available = Column(Boolean, default=True)
    image_count = Column(Integer, default=0)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    images = relationship("SparePartImage", back_populates="spare_part", cascade="all, delete-orphan")

class SparePartImage(Base):
    __tablename__ = "spare_part_images"

    id = Column(Integer, primary_key=True, index=True)
    spare_part_id = Column(Integer, ForeignKey("spare_parts.id", ondelete="CASCADE"), nullable=False, index=True)
    url = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    spare_part = relationship("SparePart", back_populates="images")
