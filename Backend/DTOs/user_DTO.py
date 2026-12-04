from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class UserResponseDTO(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    role: str
    status: str
    is_verified: bool

    class Config:
        from_attributes = True


class _NoNullPatch(BaseModel):
    """Partial update: omitted = unchanged, explicit null = 422 (columns are NOT NULL)."""
    model_config = ConfigDict(extra="forbid")

    @field_validator("*", mode="before")
    @classmethod
    def _no_null(cls, v):
        if v is None:
            raise ValueError("null is not allowed")
        return v


class UserUpdateDTO(_NoNullPatch):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    phone: Optional[str] = Field(None, min_length=7, max_length=20)

    @model_validator(mode="after")
    def _not_empty(self):
        if not self.model_fields_set:
            raise ValueError("at least one field is required")
        return self


class UserCreateDTO(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    phone: str = Field(..., min_length=7, max_length=20)
    role: Optional[Literal["user", "admin"]] = "user"
    status: Optional[Literal["active", "inactive"]] = "active"


class AdminUserUpdateDTO(_NoNullPatch):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    phone: Optional[str] = Field(None, min_length=7, max_length=20)
    role: Optional[Literal["user", "admin"]] = None
    status: Optional[Literal["active", "inactive"]] = None
