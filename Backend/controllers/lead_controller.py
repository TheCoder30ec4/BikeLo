import logging
from html import escape

import requests
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from config import settings
from DataBase.core import get_db
from DTOs.lead_DTO import LeadCaptureRequest
from dependencies.auth import CurrentUser
from repositories.bike_repository import BikeRepository
from utils.rate_limit import limiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/leads", tags=["leads"])


def render_lead_email(bike, data: LeadCaptureRequest, requester_email: str) -> tuple[str, str]:
    """Fixed server-side template. Every interpolated value is HTML-escaped."""
    e = escape
    bike_label = f"{bike.make} {bike.model_name}".strip()
    subject = f"New lead: {bike_label} (#{bike.id})"
    rows = [
        ("Bike", f"{bike_label} (#{bike.id})"),
        ("Name", data.name),
        ("Phone", data.phone),
        ("Email", requester_email),
        ("Message", data.message or ""),
    ]
    body = "".join(f"<tr><th align='left'>{e(k)}</th><td>{e(v)}</td></tr>" for k, v in rows)
    return subject, f"<h2>New bike lead</h2><table>{body}</table>"


@router.post("/capture", status_code=202)
@limiter.limit("5/minute")
def capture_lead(
    request: Request,
    data: LeadCaptureRequest,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
):
    """Email a lead to the company inbox via n8n. Recipient and content are server-controlled."""
    bike = BikeRepository(db).get_by_id(data.bike_id)
    if not bike:
        raise HTTPException(status_code=404, detail="Bike not found")

    if not settings.LEAD_CAPTURE_WEBHOOK_URL or not settings.COMPANY_LEAD_INBOX:
        logger.error("Lead capture not configured (LEAD_CAPTURE_WEBHOOK_URL / COMPANY_LEAD_INBOX)")
        raise HTTPException(status_code=502, detail="Notification service is not configured")

    # PII (email/phone/name) is deliberately not logged
    logger.info("POST /leads/capture user_id=%s bike_id=%s", current_user.id, bike.id)

    subject, html = render_lead_email(bike, data, current_user.email)
    payload = {"to": settings.COMPANY_LEAD_INBOX, "subject": subject, "html": html}
    headers = {}
    secret = getattr(settings, "N8N_WEBHOOK_SECRET", "")
    if secret:
        headers["X-Webhook-Secret"] = secret

    try:
        response = requests.post(settings.LEAD_CAPTURE_WEBHOOK_URL, json=payload, headers=headers, timeout=7)
        if response.status_code >= 400:
            logger.error("Lead webhook upstream failed with status %s", response.status_code)
            raise HTTPException(status_code=502, detail="Notification service is currently unavailable")
    except requests.Timeout:
        logger.error("Timeout connecting to lead webhook")
        raise HTTPException(status_code=504, detail="Notification service timed out. Please try again.")
    except requests.RequestException:
        logger.error("Lead webhook request failed")
        raise HTTPException(status_code=502, detail="Failed to notify due to a communication error")
    return {"message": "Lead captured successfully"}
