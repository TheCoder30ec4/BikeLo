from pydantic import BaseModel, ConfigDict, Field


class LeadCaptureRequest(BaseModel):
    """Structured lead. Extra fields (html, subject, recipient...) are rejected with 422."""
    model_config = ConfigDict(extra="forbid")

    bike_id: int = Field(..., ge=1)
    name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=7, max_length=20)
    message: str | None = Field(None, max_length=1000)
