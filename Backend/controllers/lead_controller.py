import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from config import settings
from DataBase.core import get_db
from DTOs.lead_DTO import LeadCaptureRequest
from dependencies.auth import CurrentUser
from repositories.bike_repository import BikeRepository
from services import mail_service
from utils.rate_limit import limiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/leads", tags=["leads"])


def render_lead_mails(bike, data: LeadCaptureRequest, requester_email: str) -> dict:
    """Fixed server-side templates (templates/lead*.{txt,html}); HTML values are escaped by mail_service.render."""
    bike_label = f"{bike.make} {bike.model_name}".strip()
    ctx = {
        "bike": f"{bike_label} (#{bike.id})",
        "name": data.name,
        "phone": data.phone,
        "email": requester_email,
        "message": data.message or "-",
    }
    return {"subject": f"New lead: {bike_label} (#{bike.id})", "ctx": ctx}


@router.post("/capture", status_code=202)
@limiter.limit("5/minute")
def capture_lead(
    request: Request,
    data: LeadCaptureRequest,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    """Email a lead to the company inbox and a confirmation to the requester. Recipients are server-controlled."""
    bike = BikeRepository(db).get_by_id(data.bike_id)
    if not bike:
        raise HTTPException(status_code=404, detail="Bike not found")

    if not settings.COMPANY_LEAD_INBOX:
        logger.error("Lead capture not configured (COMPANY_LEAD_INBOX)")
        raise HTTPException(status_code=503, detail="Notification service is not configured")

    # PII (email/phone/name) is deliberately not logged
    logger.info("POST /leads/capture user_id=%s bike_id=%s", current_user.id, bike.id)

    mails = render_lead_mails(bike, data, current_user.email)
    text, html = mail_service.render("lead", **mails["ctx"])
    # MailError propagates to the app-level handler (503, no details)
    mail_service.send_mail(settings.COMPANY_LEAD_INBOX, mails["subject"], text, html, reply_to=current_user.email)

    text, html = mail_service.render("lead_confirmation", **mails["ctx"])
    try:
        mail_service.send_mail(current_user.email, "We received your enquiry - 2TruePrice", text, html)
    except mail_service.MailError as e:
        logger.warning("Lead confirmation mail failed: %s", e)
    return {"message": "Lead captured successfully"}
