import uuid
from datetime import datetime, timezone

from sqlalchemy import text, Boolean, Column, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from DataBase.core import Base


class Bike(Base):
    __tablename__ = "bikes"

    id = Column(Integer, primary_key=True, index=True)
    public_id = Column(UUID(as_uuid=True), nullable=False, unique=True, index=True, default=uuid.uuid4, server_default=text("gen_random_uuid()"))
    make = Column(String, nullable=False)
    model_name = Column(String, nullable=False)
    year = Column(Integer, nullable=False)
    km_driven = Column(Integer, nullable=False)
    ownership = Column(Integer, nullable=False)
    price = Column(Numeric(12, 2), nullable=False)
    insurance = Column(Boolean, nullable=False, default=False)
    is_new = Column(Boolean, nullable=False, default=False)
    description = Column(Text, nullable=True)
    is_ad = Column(Boolean, nullable=False, default=False)
    image_count = Column(Integer, nullable=False, default=0)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    images = relationship("BikeImage", back_populates="bike", cascade="all, delete-orphan")


class BikeImage(Base):
    __tablename__ = "bike_images"

    id = Column(Integer, primary_key=True, index=True)
    bike_id = Column(Integer, ForeignKey("bikes.id", ondelete="CASCADE"), nullable=False, index=True)
    url = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    bike = relationship("Bike", back_populates="images")

