from datetime import timedelta

import pytest

from services import otp_service
from tables.otp_codes import OtpCode

E = "o@example.com"


def _age(db, delta):
    for r in db.query(OtpCode).all():
        r.created_at -= delta
        r.expires_at -= delta
    db.commit()


def test_code_is_six_digits_and_stored_hashed(db):
    code = otp_service.issue(db, E, "signup")
    assert len(code) == 6 and code.isdigit()
    (row,) = db.query(OtpCode).all()
    assert row.code_hash != code and code not in row.code_hash and len(row.code_hash) == 64
    assert row.code_hash == otp_service._hash(E, "signup", code)


def test_verify_ok_is_single_use(db):
    code = otp_service.issue(db, E, "signup")
    assert otp_service.verify(db, E, "signup", code) is True
    assert otp_service.verify(db, E, "signup", code) is False


def test_purpose_is_separated(db):
    code = otp_service.issue(db, E, "signup")
    assert otp_service.verify(db, E, "reset", code) is False
    assert otp_service.verify(db, E, "signup", code) is True
    with pytest.raises(ValueError):
        otp_service.issue(db, E, "bogus")


def test_expiry(db):
    code = otp_service.issue(db, E, "reset")
    _age(db, timedelta(minutes=11))
    assert otp_service.verify(db, E, "reset", code) is False
    assert db.query(OtpCode).count() == 0


def test_max_attempts_kills_code(db):
    code = otp_service.issue(db, E, "signup")
    wrong = "000000" if code != "000000" else "111111"
    for _ in range(otp_service.MAX_ATTEMPTS):
        assert otp_service.verify(db, E, "signup", wrong) is False
    assert otp_service.verify(db, E, "signup", code) is False


def test_resend_cooldown_then_new_code_invalidates_old(db):
    old = otp_service.issue(db, E, "signup")
    assert otp_service.issue(db, E, "signup") is None  # inside 60s
    assert otp_service.issue(db, "other@example.com", "signup")  # other email unaffected
    _age(db, timedelta(seconds=61))
    new = otp_service.issue(db, E, "signup")
    assert new
    assert db.query(OtpCode).filter_by(email=E).count() == 1
    if new != old:
        assert otp_service.verify(db, E, "signup", old) is False


def test_discard_clears_cooldown(db):
    otp_service.issue(db, E, "signup")
    otp_service.discard(db, E, "signup")
    assert otp_service.issue(db, E, "signup")


def test_hash_depends_on_jwt_secret(monkeypatch):
    from config import settings

    a = otp_service._hash(E, "signup", "123456")
    monkeypatch.setattr(settings, "JWT_SECRET_KEY", "another-secret-another-secret-0000")
    assert otp_service._hash(E, "signup", "123456") != a
