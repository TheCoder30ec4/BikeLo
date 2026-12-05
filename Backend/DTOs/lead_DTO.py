import uuid

from pydantic import BaseModel, ConfigDict, Field, model_validator


class LeadCaptureRequest(BaseModel):
    """Structured lead. Extra fields (html, subject, recipient...) are rejected with 422. Exactly one of bike_id/part_id."""
    model_config = ConfigDict(extra="forbid")

    bike_id: uuid.UUID | None = None
    part_id: uuid.UUID | None = None
    name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=7, max_length=20)
    message: str | None = Field(None, max_length=1000)

    @model_validator(mode="after")
    def _exactly_one_target(self):
        if (self.bike_id is None) == (self.part_id is None):
            raise ValueError("exactly one of bike_id or part_id is required")
        return self
