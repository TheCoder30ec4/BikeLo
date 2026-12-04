import logging
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr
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
    html = Template((TEMPLATE_DIR / f"{template}.html").read_text(encoding="utf-8"))
    return (
        text.safe_substitute({k: str(v) for k, v in ctx.items()}),
        html.safe_substitute({k: escape(str(v)) for k, v in ctx.items()}),
    )


def _build(to: str, subject: str, text: str, html: str, reply_to: str | None) -> EmailMessage:
    msg = EmailMessage()
    sender = settings.MAIL_FROM or settings.SMTP_USERNAME or "noreply@localhost"
    msg["From"] = formataddr((settings.MAIL_FROM_NAME, sender))
    msg["To"] = to
    msg["Subject"] = " ".join(subject.split())  # no CR/LF in headers
    if reply_to:
        msg["Reply-To"] = reply_to
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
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


def send_mail(to: str, subject: str, text: str, html: str, reply_to: str | None = None) -> None:
    _deliver(_build(to, subject, text, html, reply_to))


def send_otp(to: str, code: str, purpose: str) -> None:
    text, html = render("otp", code=code, heading=_OTP_HEADING[purpose])
    send_mail(to, f"Your 2TruePrice {purpose} code", text, html)
