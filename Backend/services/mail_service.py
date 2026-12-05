import logging
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr
from functools import lru_cache
from html import escape
from pathlib import Path
from string import Template

from config import settings

logger = logging.getLogger(__name__)

TEMPLATE_DIR = Path(__file__).resolve().parent.parent / "templates"
_OTP_HEADING = {"signup": "Verify your email", "reset": "Reset your password"}


class MailError(Exception):
    """Mail could not be delivered. Message is safe to log; never shown to clients."""


def render(template: str, /, **ctx: str) -> tuple[str, str]:
    """Render templates/<template>.txt and .html. Values are HTML-escaped in the HTML part only."""
    text = Template((TEMPLATE_DIR / f"{template}.txt").read_text(encoding="utf-8"))
    body = Template((TEMPLATE_DIR / f"{template}.html").read_text(encoding="utf-8"))
    layout = Template((TEMPLATE_DIR / "layout.html").read_text(encoding="utf-8"))
    html = layout.safe_substitute(content=body.safe_substitute({k: escape(str(v)) for k, v in ctx.items()}))
    return text.safe_substitute({k: str(v) for k, v in ctx.items()}), html


@lru_cache(maxsize=1)
def _logo() -> bytes:
    return (TEMPLATE_DIR / "logo.png").read_bytes()


def _build(
    to: str, subject: str, text: str, html: str, reply_to: str | None, attachments: list[tuple[str, bytes, str]] | None = None
) -> EmailMessage:
    msg = EmailMessage()
    sender = settings.MAIL_FROM or settings.SMTP_USERNAME or "noreply@localhost"
    msg["From"] = formataddr((settings.MAIL_FROM_NAME, sender))
    msg["To"] = to
    msg["Subject"] = " ".join(subject.split())  # no CR/LF in headers
    if reply_to:
        msg["Reply-To"] = reply_to
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    msg.get_body(("html",)).add_related(_logo(), "image", "png", cid="<logo>", disposition="inline", filename="logo.png")
    for filename, content, mime in attachments or []:
        maintype, _, subtype = mime.partition("/")
        msg.add_attachment(content, maintype=maintype, subtype=subtype or "octet-stream", filename=filename)
    return msg


def _deliver(msg: EmailMessage) -> None:
    if settings.MAIL_BACKEND == "console":
        # Dev/staging only: the body (which holds OTPs) is never logged when DEPLOYMENT is true.
        body = "<body hidden>" if settings.DEPLOYMENT else msg.get_body(("plain",)).get_content()
        logger.warning("MAIL[console] to=%s subject=%s\n%s", msg["To"], msg["Subject"], body)
        return
    try:
        if settings.SMTP_USE_SSL:
            smtp = smtplib.SMTP_SSL(
                settings.SMTP_HOST,
                settings.SMTP_PORT,
                timeout=settings.SMTP_TIMEOUT,
                context=ssl.create_default_context(),
            )
        else:
            smtp = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=settings.SMTP_TIMEOUT)
        with smtp:
            if not settings.SMTP_USE_SSL and settings.SMTP_STARTTLS:
                smtp.starttls(context=ssl.create_default_context())
            if settings.SMTP_USERNAME:
                smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(msg)
    except (smtplib.SMTPException, OSError) as e:
        # type only: exception text can echo recipient addresses
        raise MailError(f"SMTP delivery failed: {type(e).__name__}") from e


def send_mail(
    to: str, subject: str, text: str, html: str, reply_to: str | None = None, attachments: list[tuple[str, bytes, str]] | None = None
) -> None:
    _deliver(_build(to, subject, text, html, reply_to, attachments))


def send_otp(to: str, code: str, purpose: str) -> None:
    text, html = render("otp", code=code, heading=_OTP_HEADING[purpose])
    send_mail(to, f"Your 2TruePrice {purpose} code", text, html)


def send_mail_background(
    to: str, subject: str, text: str, html: str, reply_to: str | None = None, attachments: list[tuple[str, bytes, str]] | None = None
) -> None:
    """For BackgroundTasks: never raises. Logs failure type only (no addresses/PII)."""
    try:
        send_mail(to, subject, text, html, reply_to, attachments)
    except Exception as e:  # noqa: BLE001 - a background task must not crash the worker
        logger.warning("Background mail failed (%s): %s", subject.split(":")[0][:40], e if isinstance(e, MailError) else type(e).__name__)


def queue_sell_mails(background, user, kind: str, details: dict) -> None:
    """Queue company notification + user confirmation for a saved sell submission."""
    if not settings.COMPANY_LEAD_INBOX:
        logger.warning("Sell submission saved but COMPANY_LEAD_INBOX is unset: no mail queued")
        return
    lines = "\n".join(f"{k}: {v}" for k, v in details.items())
    ctx = {"kind": kind, "name": user.name, "email": user.email, "phone": user.phone, "details": lines}
    text, html = render("sell_notification", **ctx)
    background.add_task(
        send_mail_background, settings.COMPANY_LEAD_INBOX, f"New sell submission: {kind}", text, html, user.email
    )
    text, html = render("sell_confirmation", **ctx)
    background.add_task(send_mail_background, user.email, "We received your listing - 2TruePrice", text, html)


def queue_insurance_mails(background, user, details: dict, subject_label: str, attachment: tuple[str, bytes, str] | None) -> None:
    """Company notification (with the uploaded document attached) + user confirmation for an insurance quote request."""
    if not settings.COMPANY_LEAD_INBOX:
        logger.warning("Insurance request saved but COMPANY_LEAD_INBOX is unset: no mail queued")
        return
    lines = "\n".join(f"{k}: {v}" for k, v in details.items())
    ctx = {"name": user.name, "email": user.email, "phone": user.phone, "details": lines}
    text, html = render("insurance_notification", **ctx)
    background.add_task(
        send_mail_background,
        settings.COMPANY_LEAD_INBOX,
        f"New insurance quote request: {subject_label}",
        text,
        html,
        user.email,
        [attachment] if attachment else None,
    )
    text, html = render("insurance_confirmation", **ctx)
    background.add_task(send_mail_background, user.email, "We received your insurance request - 2rueprice.com", text, html)
