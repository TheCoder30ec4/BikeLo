"""Auth/security fix tests. Each would fail against the pre-fix code."""
import pytest

from tables.refresh_tokens import RefreshToken
from tables.users import User
from utils.security import create_access_token

PW = "Passw0rd!test"
OTP = {"verify-otp": "123456"}


def _code(db, email, purpose):
    from services import otp_service

    return otp_service.issue(db, email, purpose)


def _login(client, u):
    r = client.post("/auth/login", json={"email": u.email, "password": PW})
    assert r.status_code == 200, r.text
    return r.json()


# 1. rate limits -------------------------------------------------------------
@pytest.mark.parametrize(
    "path,body,limit",
    [
        ("/auth/verify-otp", {"email": "a@b.co", **OTP}, 10),
        ("/auth/resend-otp", {"email": "a@b.co"}, 3),
        ("/auth/forgot-password", {"email": "a@b.co"}, 3),
        ("/auth/reset-password", {"email": "a@b.co", **OTP, "new_password": "Newpassw0rd!"}, 5),
        ("/auth/refresh", {"refresh_token": "x"}, 20),
        ("/auth/logout", {"refresh_token": "x"}, 20),
    ],
)
def test_rate_limited(client, outbox, path, body, limit):
    codes = [client.post(path, json=body).status_code for _ in range(limit + 1)]
    assert codes[-1] == 429
    assert 429 not in codes[:-1]


def test_swagger_token_rate_limited(client, make_user):
    u = make_user()
    codes = [
        client.post("/auth/swagger-token", data={"username": u.email, "password": "bad-password"}).status_code
        for _ in range(6)
    ]
    assert codes[:5] == [401] * 5 and codes[5] == 429


# 2. client IP key -----------------------------------------------------------
def test_spoofed_cf_ip_does_not_split_bucket(client, outbox):
    def hit(ip):
        return client.post(
            "/auth/forgot-password", json={"email": "a@b.co"}, headers={"CF-Connecting-IP": ip}
        ).status_code

    assert [hit(f"1.1.1.{i}") for i in range(3)] == [200] * 3
    assert hit("2.2.2.2") == 429


def test_key_func_uses_client_host():
    from types import SimpleNamespace

    from utils.rate_limit import client_ip_key

    req = SimpleNamespace(headers={}, client=SimpleNamespace(host="9.9.9.9"))
    assert client_ip_key(req) == "9.9.9.9"


def test_key_func_uses_cf_header_only_when_trusted(monkeypatch):
    from types import SimpleNamespace

    from config import settings
    from utils.rate_limit import client_ip_key

    req = SimpleNamespace(headers={"cf-connecting-ip": "203.0.113.7"}, client=SimpleNamespace(host="172.18.0.9"))
    assert client_ip_key(req) == "172.18.0.9"
    monkeypatch.setattr(settings, "TRUST_CF_CONNECTING_IP", True)
    assert client_ip_key(req) == "203.0.113.7"
    assert client_ip_key(SimpleNamespace(headers={}, client=SimpleNamespace(host="172.18.0.9"))) == "172.18.0.9"


# 3. email normalisation -----------------------------------------------------
def test_signup_email_normalised_and_duplicate_detected(client, outbox):
    body = {"name": "A", "email": "  Mixed@Example.COM ", "password": PW, "phone": "9000000001"}
    r = client.post("/auth/signup", json=body)
    assert r.status_code == 201, r.text
    assert r.json()["email"] == "mixed@example.com"
    body["email"] = "MIXED@example.com"
    assert client.post("/auth/signup", json=body).status_code == 400


def test_login_email_case_insensitive(client, make_user):
    make_user(email="case@example.com")
    r = client.post("/auth/login", json={"email": " CASE@Example.com", "password": PW})
    assert r.status_code == 200


def test_verify_email_case_insensitive(client, make_user, outbox, db):
    u = make_user(verified=False, email="v@example.com")
    code = _code(db, u.email, "signup")
    r = client.post("/auth/verify-otp", json={"email": "V@EXAMPLE.com", "verify-otp": code})
    assert r.status_code == 200
    db.refresh(u)
    assert u.is_verified


# 4. enumeration ---------------------------------------------------------------
def test_login_unknown_and_wrong_password_identical(client, make_user):
    u = make_user()
    a = client.post("/auth/login", json={"email": "nobody@example.com", "password": PW})
    b = client.post("/auth/login", json={"email": u.email, "password": "wrong-password"})
    assert (a.status_code, a.json()) == (b.status_code, b.json()) == (401, {"detail": "Invalid credentials"})


def test_login_unknown_user_runs_bcrypt(client, monkeypatch):
    import services.auth_service as svc

    calls = []
    real = svc.verify_password
    monkeypatch.setattr(svc, "verify_password", lambda p, h: calls.append(h) or real(p, h))
    client.post("/auth/login", json={"email": "nobody@example.com", "password": PW})
    assert calls == [svc.DUMMY_HASH]


def test_forgot_same_response_known_unknown_and_mail_down(client, make_user, outbox):
    u = make_user()
    a = client.post("/auth/forgot-password", json={"email": u.email})
    outbox.fail = True
    b = client.post("/auth/forgot-password", json={"email": u.email})
    c = client.post("/auth/forgot-password", json={"email": "nobody@example.com"})
    assert a.status_code == b.status_code == c.status_code == 200
    assert a.json() == b.json() == c.json()


def test_verify_otp_unknown_same_as_wrong_otp(client, make_user, outbox, db):
    u = make_user(verified=False)
    code = _code(db, u.email, "signup")
    wrong = "000000" if code != "000000" else "111111"
    a = client.post("/auth/verify-otp", json={"email": u.email, "verify-otp": wrong})
    b = client.post("/auth/verify-otp", json={"email": "nobody@example.com", **OTP})
    assert (a.status_code, a.json()) == (b.status_code, b.json()) == (400, {"detail": "Invalid or expired OTP"})


def test_resend_uniform(client, make_user, outbox):
    unverified = make_user(verified=False)
    verified = make_user()
    rs = [
        client.post("/auth/resend-otp", json={"email": e})
        for e in (unverified.email, verified.email, "no@example.com")
    ]
    assert {r.status_code for r in rs} == {202}
    assert rs[0].json() == rs[1].json() == rs[2].json()
    assert len(outbox.messages) == 1
    assert outbox.to(unverified.email)


# 5. refresh -------------------------------------------------------------------
def test_refresh_rotates(client, make_user):
    t = _login(client, make_user())
    r = client.post("/auth/refresh", json={"refresh_token": t["refresh_token"]})
    assert r.status_code == 200
    assert r.json()["refresh_token"] != t["refresh_token"]


def test_refresh_reuse_revokes_all(client, make_user, db):
    u = make_user()
    t1 = _login(client, u)
    t2 = client.post("/auth/refresh", json={"refresh_token": t1["refresh_token"]}).json()
    assert client.post("/auth/refresh", json={"refresh_token": t1["refresh_token"]}).status_code == 401
    # reuse killed the descendant too
    assert client.post("/auth/refresh", json={"refresh_token": t2["refresh_token"]}).status_code == 401
    db.expire_all()
    live = db.query(RefreshToken).filter(RefreshToken.user_id == u.id, RefreshToken.revoked.is_(False))
    assert live.count() == 0


def test_refresh_non_int_sub_is_401(client):
    import jwt

    from config import settings

    tok = jwt.encode(
        {"sub": "abc", "type": "refresh", "jti": "x"}, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
    )
    assert client.post("/auth/refresh", json={"refresh_token": tok}).status_code == 401


def test_refresh_query_takes_row_lock(db, make_user):
    from sqlalchemy.dialects import postgresql

    from repositories.refresh_token_repository import RefreshTokenRepository

    seen = []
    from sqlalchemy import event

    @event.listens_for(db.get_bind(), "before_cursor_execute")
    def _grab(conn, cur, stmt, *a):
        seen.append(stmt)

    try:
        RefreshTokenRepository(db).get_for_update("nope")
    finally:
        event.remove(db.get_bind(), "before_cursor_execute", _grab)
    assert any("FOR UPDATE" in s for s in seen)
    assert postgresql  # dialect import keeps intent explicit


# 6. passwords -----------------------------------------------------------------
def test_signup_password_over_72_bytes_is_422(client, outbox):
    pw = "é" * 40  # 40 chars, 80 bytes
    r = client.post(
        "/auth/signup", json={"name": "A", "email": "a@example.com", "password": pw, "phone": "9000000001"}
    )
    assert r.status_code == 422


def test_reset_password_over_72_bytes_is_422(client, outbox):
    r = client.post("/auth/reset-password", json={"email": "a@example.com", **OTP, "new_password": "é" * 40})
    assert r.status_code == 422


def test_login_short_password_not_rejected(client, make_user):
    u = make_user(password="admin")
    r = client.post("/auth/login", json={"email": u.email, "password": "admin"})
    assert r.status_code == 200


def test_login_long_password_is_401_not_500(client, make_user):
    u = make_user()
    r = client.post("/auth/login", json={"email": u.email, "password": "é" * 100})
    assert r.status_code == 401


# 7. signup --------------------------------------------------------------------
def test_signup_no_tokens_and_user_unverified(client, outbox, db):
    r = client.post(
        "/auth/signup", json={"name": "A", "email": "new@example.com", "password": PW, "phone": "9000000001"}
    )
    assert r.status_code == 201
    assert set(r.json()) == {"message", "email"}
    assert not db.query(User).filter_by(email="new@example.com").one().is_verified
    assert len(outbox.to("new@example.com")) == 1


def test_signup_otp_failure_keeps_user(client, outbox, db):
    outbox.fail = True
    r = client.post(
        "/auth/signup", json={"name": "A", "email": "new@example.com", "password": PW, "phone": "9000000001"}
    )
    assert r.status_code == 201
    assert "resend" in r.json()["message"].lower()
    assert db.query(User).filter_by(email="new@example.com").count() == 1
    # failed send must not leave a live code that blocks an immediate resend
    outbox.fail = False
    assert client.post("/auth/resend-otp", json={"email": "new@example.com"}).status_code == 202
    assert len(outbox.to("new@example.com")) == 1


# 8. OTP end to end ------------------------------------------------------------
def test_signup_verify_flow(client, outbox, db):
    body = {"name": "A", "email": "flow@example.com", "password": PW, "phone": "9000000001"}
    assert client.post("/auth/signup", json=body).status_code == 201
    assert client.post("/auth/login", json={"email": "flow@example.com", "password": PW}).status_code == 403
    code = outbox.last_code("flow@example.com")
    r = client.post("/auth/verify-otp", json={"email": "flow@example.com", "verify-otp": code})
    assert r.status_code == 200
    assert client.post("/auth/login", json={"email": "flow@example.com", "password": PW}).status_code == 200


def test_signup_code_cannot_reset_password(client, make_user, db):
    u = make_user()
    code = _code(db, u.email, "signup")
    r = client.post("/auth/reset-password", json={"email": u.email, "verify-otp": code, "new_password": "Newpassw0rd!"})
    assert r.status_code == 400


def test_wrong_code_rejected_and_user_stays_unverified(client, make_user, db):
    u = make_user(verified=False)
    code = _code(db, u.email, "signup")
    wrong = "000000" if code != "000000" else "111111"
    assert client.post("/auth/verify-otp", json={"email": u.email, "verify-otp": wrong}).status_code == 400
    db.refresh(u)
    assert not u.is_verified


def test_reset_password_flow_revokes_sessions(client, make_user, outbox):
    u = make_user()
    t = _login(client, u)
    assert client.post("/auth/forgot-password", json={"email": u.email}).status_code == 200
    code = outbox.last_code(u.email)
    r = client.post(
        "/auth/reset-password", json={"email": u.email.upper(), "verify-otp": code, "new_password": "Newpassw0rd!"}
    )
    assert r.status_code == 200
    assert client.post("/auth/refresh", json={"refresh_token": t["refresh_token"]}).status_code == 401
    assert client.post("/auth/login", json={"email": u.email, "password": "Newpassw0rd!"}).status_code == 200


# 9. last admin ----------------------------------------------------------------
def test_last_admin_cannot_self_demote(client, admin_user, auth_headers):
    r = client.patch(
        f"/auth/admin/users/{admin_user.id}/role", json={"role": "user"}, headers=auth_headers(admin_user)
    )
    assert r.status_code == 409
    assert isinstance(r.json()["detail"], str)


def test_admin_can_demote_when_another_active_admin(client, admin_user, make_user, auth_headers):
    make_user(role="admin")
    r = client.patch(
        f"/auth/admin/users/{admin_user.id}/role", json={"role": "user"}, headers=auth_headers(admin_user)
    )
    assert r.status_code == 200 and r.json()["role"] == "user"


def test_promote_user(client, admin_user, make_user, auth_headers):
    u = make_user()
    r = client.patch(f"/auth/admin/users/{u.id}/role", json={"role": "admin"}, headers=auth_headers(admin_user))
    assert r.status_code == 200 and r.json()["role"] == "admin"


# 10. logout -------------------------------------------------------------------
def test_logout_revokes_token(client, make_user):
    t = _login(client, make_user())
    assert client.post("/auth/logout", json={"refresh_token": t["refresh_token"]}).status_code == 204
    assert client.post("/auth/refresh", json={"refresh_token": t["refresh_token"]}).status_code == 401


@pytest.mark.parametrize("tok", ["garbage", create_access_token(1)])
def test_logout_always_204(client, tok):
    assert client.post("/auth/logout", json={"refresh_token": tok}).status_code == 204


# 11. errors are {detail: str} -------------------------------------------------
def test_errors_use_string_detail(client):
    r = client.post("/auth/login", json={"email": "x@example.com", "password": "nope"})
    assert isinstance(r.json()["detail"], str)


# wire name is the alias "verify-otp"; "verify_otp" also accepted (populate_by_name)
@pytest.mark.parametrize("key", ["verify-otp", "verify_otp"])
def test_otp_field_alias_both_endpoints(client, make_user, db, key):
    u = make_user(verified=False)
    code = _code(db, u.email, "signup")
    assert client.post("/auth/verify-otp", json={"email": u.email, key: code}).status_code == 200
    code = _code(db, u.email, "reset")
    r = client.post("/auth/reset-password", json={"email": u.email, key: code, "new_password": "Newpassw0rd!"})
    assert r.status_code == 200

