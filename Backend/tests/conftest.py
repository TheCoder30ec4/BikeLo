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
    SEND_OTP_WEBHOOK_URL="http://n8n.test/send-mail",
    VERIFY_OTP_WEBHOOK_URL="http://n8n.test/verify-otp",
    LEAD_CAPTURE_WEBHOOK_URL="http://n8n.test/lead-capture",
)

import itertools

import pytest
import responses
from fastapi.testclient import TestClient
from sqlalchemy import text

from DataBase.core import Base, SessionLocal, engine, get_db
from main import app
from tables import bikes, refresh_tokens, sell_bikes, sell_listings, spare_parts, users  # noqa: F401
from tables.users import User
from utils.rate_limit import limiter
from utils.security import create_access_token, hash_password

DEFAULT_PASSWORD = "Passw0rd!test"


@pytest.fixture(scope="session", autouse=True)
def _schema():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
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


class N8nMock:
    """Wraps `responses`. `.calls` = recorded requests; replace defaults with `.set(...)`."""

    URLS = {
        "send": "http://n8n.test/send-mail",
        "verify": "http://n8n.test/verify-otp",
        "lead": "http://n8n.test/lead-capture",
    }

    def __init__(self, rsps: responses.RequestsMock):
        self.rsps = rsps
        for key in self.URLS:
            self.set(key)

    def set(self, key, status=200, json=None, **kw):
        """Replace the response for 'send' | 'verify' | 'lead'."""
        url = self.URLS[key]
        self.rsps.remove(responses.POST, url)
        if json is None:
            json = {"verified": True} if key == "verify" else {"success": True}
        self.rsps.add(responses.POST, url, status=status, json=json, **kw)

    @property
    def calls(self):
        return list(self.rsps.calls)

    def calls_to(self, key):
        return [c for c in self.rsps.calls if c.request.url == self.URLS[key]]


@pytest.fixture
def n8n():
    # TestClient uses httpx, so `responses` (requests-only) never intercepts app HTTP calls
    with responses.RequestsMock(assert_all_requests_are_fired=False) as rsps:
        yield N8nMock(rsps)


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
