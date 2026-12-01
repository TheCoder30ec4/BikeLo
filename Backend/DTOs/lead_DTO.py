from pydantic import BaseModel, EmailStr, Field

class LeadCaptureRequest(BaseModel):
    email: EmailStr
    subject: str = Field(..., min_length=1, max_length=200)
    user_html: str = Field(..., alias="UserHTML", max_length=50_000)
    admin_html: str = Field(..., alias="AdminHTML", max_length=50_000)

    class Config:
        populate_by_name = True
