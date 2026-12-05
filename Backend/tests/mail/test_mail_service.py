import logging
import smtplib

import pytest

from config import settings
from services import mail_service
from services.mail_service import MailError


def test_render_escapes_html_only():
    text, html = mail_service.render("lead", item="b", name="<script>x</script>", phone="1", email="e", message="a&b")
    assert "<script>" in text
    assert "<script>" not in html and "&lt;script&gt;" in html and "a&amp;b" in html
    assert "2TruePrice" in text and "2TruePrice" in html


def test_otp_templates_branded_and_contain_code():
    text, html = mail_service.render("otp", code="123456", heading="Verify your email")
    assert "123456" in text and "123456" in html and "2TruePrice" in html


def test_subject_header_injection_stripped():
    msg = mail_service._build("a@b.co", "hi\r\nBcc: evil@x.com", "t", "<p>t</p>", None)
    assert "\n" not in msg["Subject"] and msg["Bcc"] is None


def test_console_logs_code_when_not_deployed(monkeypatch, caplog):
    monkeypatch.setattr(settings, "DEPLOYMENT", False)
    caplog.set_level(logging.WARNING)
    mail_service.send_otp("a@b.co", "654321", "signup")
    assert "654321" in caplog.text


def test_console_never_logs_code_when_deployed(monkeypatch, caplog):
    monkeypatch.setattr(settings, "DEPLOYMENT", True)
    caplog.set_level(logging.DEBUG)
    mail_service.send_otp("a@b.co", "654321", "signup")
    assert "654321" not in caplog.text


class FakeSMTP:
    instances = []
    fail = None

    def __init__(self, host, port, timeout=None, context=None):
        self.args = (host, port, timeout, context)
        self.calls = []
        FakeSMTP.instances.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def starttls(self, context=None):
        self.calls.append("starttls")

    def login(self, u, p):
        self.calls.append(("login", u))

    def send_message(self, msg):
        if FakeSMTP.fail:
            raise FakeSMTP.fail
        self.calls.append(("send", msg["To"]))


@pytest.fixture
def smtp(monkeypatch):
    FakeSMTP.instances, FakeSMTP.fail = [], None
    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSMTP)
    for k, v in dict(MAIL_BACKEND="smtp", SMTP_HOST="h", SMTP_PORT=587, SMTP_USERNAME="u", SMTP_PASSWORD="p",
                     MAIL_FROM="from@example.com", SMTP_TIMEOUT=7, SMTP_USE_SSL=False, SMTP_STARTTLS=True).items():
        monkeypatch.setattr(settings, k, v)
    return FakeSMTP


def test_smtp_starttls_login_send_with_timeout(smtp):
    mail_service.send_mail("a@b.co", "s", "t", "<p>t</p>")
    (s,) = smtp.instances
    assert s.args[2] == 7
    assert s.calls == ["starttls", ("login", "u"), ("send", "a@b.co")]


def test_smtp_ssl_skips_starttls(smtp, monkeypatch):
    monkeypatch.setattr(settings, "SMTP_USE_SSL", True)
    mail_service.send_mail("a@b.co", "s", "t", "<p>t</p>")
    assert "starttls" not in smtp.instances[0].calls and smtp.instances[0].args[3] is not None


@pytest.mark.parametrize("exc", [smtplib.SMTPRecipientsRefused({"a@b.co": (550, b"x")}), TimeoutError("t"), ConnectionRefusedError()])
def test_smtp_failure_is_typed_and_leaks_nothing(smtp, exc):
    smtp.fail = exc
    with pytest.raises(MailError) as ei:
        mail_service.send_mail("a@b.co", "s", "t", "<p>t</p>")
    assert "a@b.co" not in str(ei.value)
