"""Shared fixtures. Env is set BEFORE the app is imported (config reads env at import)."""
import os
import tempfile

_TEST_DB = os.environ.get("TEST_DATABASE_URL")
if not _TEST_DB:
    raise RuntimeError("TEST_DATABASE_URL must be set (use scripts/test.sh)")
os.environ.update(
    DATABASE_URL=_TEST_DB,
    JWT_SECRET_KEY="test-secret-key-not-for-production-0123456789",
    DEPLOYMENT="false",
    UPLOAD_DIR=tempfile.mkdtemp(prefix="t2p-uploads-"),
    MAIL_BACKEND="console",
)

import itertools

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from DataBase.core import Base, SessionLocal, engine, get_db
from main import app
from migrate import migrate as run_alembic
from tables import bikes, otp_codes, refresh_tokens, sell_bikes, sell_listings, spare_parts, users  # noqa: F401
from tables.users import User
from utils.rate_limit import limiter
from utils.security import create_access_token, hash_password

DEFAULT_PASSWORD = "Passw0rd!test"


@pytest.fixture(scope="session", autouse=True)
def _schema():
    """Build the schema through the real Alembic migrations, not create_all."""
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public"))
    run_alembic(engine.url.render_as_string(hide_password=False))
    yield
    engine.dispose()


@pytest.fixture(autouse=True)
def _clean_state():
    """Reset rate limiter before, truncate all tables + reset limiter after every test."""
    limiter.reset()
    yield
    tables = ", ".join(f'"{t.name}"' for t in Base.metadata.sorted_tables)
    with engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    limiter.reset()


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db):
    def _override():
        yield db

    app.dependency_overrides[get_db] = _override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


class Outbox:
    """Captures every mail that reaches the delivery layer. Set `.fail = True` to simulate an outage."""

    def __init__(self):
        self.messages = []
        self.fail = False

    def to(self, addr):
        return [m for m in self.messages if m["To"] == addr]

    def last_code(self, addr):
        """6-digit code from the newest plain-text mail to addr."""
        import re

        body = self.to(addr)[-1].get_body(("plain",)).get_content()
        return re.search(r"code is: (\d{6})", body).group(1)


@pytest.fixture
def outbox(monkeypatch):
    from services import mail_service

    box = Outbox()

    def _deliver(msg):
        if box.fail:
            raise mail_service.MailError("simulated outage")
        box.messages.append(msg)

    monkeypatch.setattr(mail_service, "_deliver", _deliver)
    return box


_seq = itertools.count(1)


@pytest.fixture
def make_user(db):
    def _make(verified=True, role="user", status="active", email=None, password=DEFAULT_PASSWORD, name="Test User"):
        n = next(_seq)
        user = User(
            name=name,
            email=(email or f"user{n}@example.com").lower(),
            password=hash_password(password),
            phone="9000000000",
            role=role,
            status=status,
            is_verified=verified,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user.plain_password = password
        return user

    return _make


@pytest.fixture
def admin_user(make_user):
    return make_user(role="admin", email="admin@example.com")


@pytest.fixture
def auth_headers():
    def _headers(user):
        return {"Authorization": f"Bearer {create_access_token(user.id)}"}

    return _headers
