"""Smoke tests on behavior expected to survive the planned fixes."""
import pytest
import requests

PW = "Passw0rd!test"


def test_root(client):
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["message"] == "BikeLo API"


def test_login_wrong_password(client, make_user):
    u = make_user()
    r = client.post("/auth/login", json={"email": u.email, "password": "wrong-password"})
    assert r.status_code == 401


def test_login_ok_verified_user(client, make_user):
    u = make_user()
    r = client.post("/auth/login", json={"email": u.email, "password": PW})
    assert r.status_code == 200
    assert r.json()["access_token"]


def test_me_with_token(client, make_user, auth_headers):
    r = client.get("/auth/me", headers=auth_headers(make_user()))
    assert r.status_code == 200


def test_me_without_token(client):
    assert client.get("/auth/me").status_code in (401, 403)


def test_me_garbage_token(client):
    r = client.get("/auth/me", headers={"Authorization": "Bearer not.a.jwt"})
    assert r.status_code == 401


@pytest.mark.parametrize("path", ["/auth/admin/users", "/users"])
def test_admin_routes_reject_user(client, make_user, auth_headers, path):
    r = client.get(path, headers=auth_headers(make_user()))
    assert r.status_code == 403


def test_admin_lists_users(client, admin_user, make_user, auth_headers):
    make_user()
    r = client.get("/users", headers=auth_headers(admin_user))
    assert r.status_code == 200
    assert len(r.json()) == 2


def test_bike_list_with_auth(client, make_user, auth_headers):
    r = client.get("/bikes/", headers=auth_headers(make_user()))
    assert r.status_code == 200
    assert r.json() == []


def test_admin_creates_bike_without_image(client, admin_user, auth_headers):
    h = auth_headers(admin_user)
    r = client.post(
        "/bikes/",
        headers=h,
        data={"make": "Honda", "model_name": "CB350", "description": "nice", "price": "100000"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["model_name"] == "CB350"
    assert len(client.get("/bikes/", headers=h).json()) == 1


def test_user_cannot_create_bike(client, make_user, auth_headers):
    r = client.post(
        "/bikes/",
        headers=auth_headers(make_user()),
        data={"make": "Honda", "model_name": "CB350", "description": "x"},
    )
    assert r.status_code == 403


def test_spare_parts_list(client, make_user, auth_headers):
    r = client.get("/spare-parts/", headers=auth_headers(make_user()))
    assert r.status_code == 200
    assert r.json() == []


def test_patch_me_name(client, make_user, auth_headers):
    r = client.patch("/users/me", headers=auth_headers(make_user()), json={"name": "New Name"})
    assert r.status_code == 200
    assert r.json()["name"] == "New Name"


def test_n8n_mock_defaults_and_records(n8n):
    assert requests.post("http://n8n.test/send-mail", json={"email": "a@b.c"}, timeout=5).status_code == 200
    assert len(n8n.calls_to("send")) == 1
    assert requests.post("http://n8n.test/verify-otp", json={}, timeout=5).json() == {"verified": True}
