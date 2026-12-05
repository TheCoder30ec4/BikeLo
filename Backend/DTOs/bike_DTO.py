import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class BikeBase(BaseModel):
    make: str
    model_name: str
    year: int = Field(ge=1900, le=2100)
    km_driven: int = Field(ge=0)
    ownership: int = Field(ge=1)
    price: float = Field(ge=0)
    insurance: bool
    is_new: bool = False
    description: str | None = None
    is_ad: bool = False

class UpdateBikeRequest(BaseModel):
    """Partial update; only provided fields are updated. Explicit null rejected except for description."""
    model_config = ConfigDict(extra="forbid")

    make: str | None = None
    model_name: str | None = None
    year: int | None = Field(None, ge=1900, le=2100)
    km_driven: int | None = Field(None, ge=0)
    ownership: int | None = Field(None, ge=1)
    price: float | None = Field(None, ge=0)
    insurance: bool | None = None
    is_new: bool | None = None
    description: str | None = None
    is_ad: bool | None = None

    @field_validator(
        "make", "model_name", "year", "km_driven", "ownership", "price", "insurance", "is_new", "is_ad",
        mode="before",
    )
    @classmethod
    def _no_null(cls, v):
        if v is None:
            raise ValueError("null is not allowed")
        return v


class BikeImageResponse(BaseModel):
    id: int
    url: str
    created_at: datetime

    class Config:
        from_attributes = True


class BikeResponse(BaseModel):
    """API response for a bike. No strict validation so existing DB rows (e.g. year=0) serialize without error."""
    id: uuid.UUID = Field(validation_alias="public_id")
    make: str
    model_name: str
    year: int
    km_driven: int
    ownership: int
    price: float
    insurance: bool
    is_new: bool
    description: str | None
    is_ad: bool
    image_count: int
    created_at: datetime
    updated_at: datetime | None = None
    images: list[BikeImageResponse] = []

    class Config:
        from_attributes = True
