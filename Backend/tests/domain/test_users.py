from pathlib import Path

import pytest

from config import settings
from tables.users import User
from tests.domain.conftest import PDF


def test_patch_me_null_422(client, make_user, auth_headers):
    h = auth_headers(make_user())
    assert client.patch("/users/me", headers=h, json={"name": None}).status_code == 422
    assert client.patch("/users/me", headers=h, json={"phone": None}).status_code == 422
    assert client.patch("/users/me", headers=h, json={}).status_code == 422
    assert client.patch("/users/me", headers=h, json={"role": "admin"}).status_code == 422


@pytest.mark.parametrize("field", ["name", "phone", "role", "status"])
def test_patch_user_admin_null_422(client, admin_user, make_user, auth_headers, field):
    u = make_user()
    r = client.patch(f"/users/{u.id}", headers=auth_headers(admin_user), json={field: None})
    assert r.status_code == 422


def test_admin_created_user_verified_and_email_normalised(client, admin_user, auth_headers):
    r = client.post(
        "/users",
        headers=auth_headers(admin_user),
        json={"name": "N", "email": "  Mixed.Case@Example.com ", "password": "Passw0rd!test", "phone": "9000000001"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["is_verified"] is True
    assert r.json()["email"] == "mixed.case@example.com"
    # duplicate with different case is rejected
    dup = client.post(
        "/users",
        headers=auth_headers(admin_user),
        json={"name": "N", "email": "MIXED.case@example.com", "password": "Passw0rd!test", "phone": "9000000001"},
    )
    assert dup.status_code == 400
    # and the new user can log in at once
    login = client.post("/auth/login", json={"email": "mixed.case@example.com", "password": "Passw0rd!test"})
    assert login.status_code == 200


def test_last_admin_cannot_be_deleted_deactivated_or_demoted(client, admin_user, auth_headers):
    h = auth_headers(admin_user)
    assert client.delete(f"/users/{admin_user.id}", headers=h).status_code == 409
    assert client.delete("/users/me", headers=h).status_code == 409
    assert client.patch(f"/users/{admin_user.id}", headers=h, json={"status": "inactive"}).status_code == 409
    assert client.patch(f"/users/{admin_user.id}", headers=h, json={"role": "user"}).status_code == 409
    # unrelated edits still fine
    assert client.patch(f"/users/{admin_user.id}", headers=h, json={"name": "Boss"}).status_code == 200


def test_second_admin_allows_demote_and_delete(client, admin_user, make_user, auth_headers):
    other = make_user(role="admin")
    h = auth_headers(admin_user)
    assert client.patch(f"/users/{other.id}", headers=h, json={"role": "user"}).status_code == 200
    other2 = make_user(role="admin")
    assert client.delete(f"/users/{other2.id}", headers=h).status_code == 200
    assert client.delete(f"/users/{admin_user.id}", headers=h).status_code == 409


def test_inactive_admin_does_not_count(client, admin_user, make_user, auth_headers):
    make_user(role="admin", status="inactive")
    assert client.delete(f"/users/{admin_user.id}", headers=auth_headers(admin_user)).status_code == 409


def test_delete_user_removes_sell_bike_documents_after_commit(client, make_user, auth_headers, db):
    u = make_user()
    r = client.post(
        "/sell-bikes/",
        headers=auth_headers(u),
        data={"vehicle_type": "existing", "registration_no": "KA01", "brand": "H", "model": "M", "year": "2020"},
        files={"rc_card": ("rc.pdf", PDF, "application/pdf")},
    )
    assert r.status_code == 200, r.text
    folder = Path(settings.UPLOAD_DIR) / "sell_bikes" / str(r.json()["id"])
    assert folder.exists()
    assert client.delete("/users/me", headers=auth_headers(u)).status_code == 200
    assert not folder.exists()
    assert db.query(User).filter(User.id == u.id).first() is None
