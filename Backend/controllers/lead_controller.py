import logging

from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException, Request
from sqlalchemy.orm import Session

from config import settings
from DataBase.core import get_db
from DTOs.lead_DTO import LeadCaptureRequest
from dependencies.auth import CurrentUser
from repositories.bike_repository import BikeRepository
from repositories.spare_part_repository import SparePartRepository
from services import mail_service
from utils.rate_limit import limiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/leads", tags=["leads"])


@router.post("/capture", status_code=202)
@limiter.limit("5/minute")
def capture_lead(
    request: Request,
    background: BackgroundTasks,
    data: LeadCaptureRequest,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    """Email a lead to the company inbox and a confirmation to the requester. Recipients are server-controlled."""
    if data.bike_id:
        bike = BikeRepository(db).get_by_public_id(data.bike_id)
        if not bike:
            raise HTTPException(status_code=404, detail="Bike not found")
        label, subject_item = f"{bike.make} {bike.model_name}".strip(), "bike"
    else:
        part = SparePartRepository(db).get_by_public_id(data.part_id)
        if not part:
            raise HTTPException(status_code=404, detail="Spare part not found")
        label, subject_item = part.name, "spare part"

    if not settings.COMPANY_LEAD_INBOX:
        logger.error("Lead capture not configured (COMPANY_LEAD_INBOX)")
        raise HTTPException(status_code=503, detail="Notification service is not configured")

    # PII (email/phone/name) is deliberately not logged
    logger.info("POST /leads/capture user_id=%s target=%s", current_user.id, subject_item)

    ctx = {
        "item": f"{subject_item}: {label}",
        "name": data.name,
        "phone": data.phone,
        "email": current_user.email,
        "message": data.message or "-",
    }
    text, html = mail_service.render("lead", **ctx)
    background.add_task(
        mail_service.send_mail_background,
        settings.COMPANY_LEAD_INBOX,
        f"New lead: {subject_item} {label}",
        text,
        html,
        current_user.email,
    )
    text, html = mail_service.render("lead_confirmation", **ctx)
    background.add_task(
        mail_service.send_mail_background, current_user.email, "We received your enquiry - 2TruePrice", text, html
    )
    return {"message": "Lead received"}
