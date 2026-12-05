import uuid
from pathlib import Path

import pytest

from config import settings
from tests.domain.conftest import GIF, JPEG, PNG, WEBP


def test_public_list_and_get(client, make_bike):
    b = make_bike(is_new="true")
    r = client.get("/bikes/")
    assert r.status_code == 200 and len(r.json()) == 1
    one = client.get(f"/bikes/{b['id']}")
    assert one.status_code == 200
    body = one.json()
    assert body["is_new"] is True and body["description"] == "nice" and body["is_ad"] is False


def test_get_bike_404_and_non_uuid_422(client):
    assert client.get(f"/bikes/{uuid.uuid4()}").status_code == 404
    assert client.get("/bikes/12").status_code == 422
    assert client.get("/spare-parts/12").status_code == 422
    assert client.get(f"/spare-parts/{uuid.uuid4()}").status_code == 404


def test_ids_are_uuids_never_int(client, make_bike, admin_h):
    b = make_bike()
    assert str(uuid.UUID(b["id"])) == b["id"]
    assert client.get("/bikes/").json()[0]["id"] == b["id"]
    p = client.post("/spare-parts/", headers=admin_h, data={"name": "Pad", "price": "5"}).json()
    assert str(uuid.UUID(p["id"])) == p["id"]
    assert client.get(f"/spare-parts/{p['id']}").json()["name"] == "Pad"
    assert client.get("/spare-parts/").json()[0]["id"] == p["id"]


def _pk(db, table, public_id):
    from sqlalchemy import text

    return db.execute(text(f"select id from {table} where public_id = :p"), {"p": public_id}).scalar()


def test_spare_parts_public(client):
    assert client.get("/spare-parts/").status_code == 200


def test_put_bike_null_rejected_422(client, make_bike, admin_h):
    b = make_bike()
    for field in ("make", "year", "price", "insurance", "is_ad"):
        r = client.put(f"/bikes/{b['id']}", headers=admin_h, json={field: None})
        assert r.status_code == 422, field
    ok = client.put(f"/bikes/{b['id']}", headers=admin_h, json={"description": None})
    assert ok.status_code == 200 and ok.json()["description"] is None


def test_put_bike_unknown_field_422(client, make_bike, admin_h):
    b = make_bike()
    assert client.put(f"/bikes/{b['id']}", headers=admin_h, json={"bogus": 1}).status_code == 422


def test_create_bike_with_images_magic_bytes(client, make_bike, admin_h):
    b = make_bike(files=[("image_1", ("a.png", PNG, "image/png")), ("image_2", ("b.jpg", JPEG, "image/jpeg"))])
    assert b["image_count"] == 2
    for img in b["images"]:
        assert client.get(img["url"]).status_code == 200


def test_upload_wrong_magic_rejected(client, admin_h):
    data = {"make": "H", "model_name": "M", "description": "d"}
    # .png name but not an image
    r = client.post("/bikes/", headers=admin_h, data=data, files=[("image_1", ("a.png", b"not an image", "image/png"))])
    assert r.status_code == 415
    # gif has valid extension but is not in the allowed magic set
    r = client.post("/bikes/", headers=admin_h, data=data, files=[("image_1", ("a.gif", GIF, "image/gif"))])
    assert r.status_code == 415
    assert client.get("/bikes/").json() == []


def test_upload_webp_ok_and_ext_from_magic(client, make_bike):
    b = make_bike(files=[("image_1", ("a.jpg", WEBP, "image/jpeg"))])
    assert b["images"][0]["url"].endswith(".webp")


def test_upload_size_cap_413(client, admin_h, monkeypatch):
    from utils import upload

    monkeypatch.setattr(upload, "MAX_FILE_SIZE", 1024)
    r = client.post(
        "/bikes/",
        headers=admin_h,
        data={"make": "H", "model_name": "M", "description": "d"},
        files=[("image_1", ("a.png", PNG + b"0" * 2000, "image/png"))],
    )
    assert r.status_code == 413


def test_delete_bike_removes_row_then_files(client, make_bike, admin_h, db):
    b = make_bike(files=[("image_1", ("a.png", PNG, "image/png"))])
    folder = Path(settings.UPLOAD_DIR) / "bikes" / str(_pk(db, "bikes", b["id"]))
    assert folder.exists()
    assert client.delete(f"/bikes/{b['id']}", headers=admin_h).status_code == 204
    assert not folder.exists()
    assert client.get(f"/bikes/{b['id']}").status_code == 404


def test_delete_bike_keeps_files_if_db_delete_fails(db, monkeypatch):
    from repositories.bike_repository import BikeRepository
    from services.bike_service import BikeService

    b = BikeRepository(db).create_bike(
        dict(make="a", model_name="b", year=2020, km_driven=0, ownership=1, price=1, insurance=False)
    )
    folder = Path(settings.UPLOAD_DIR) / "bikes" / str(b.id)
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "x.png").write_bytes(PNG)

    def boom(self, bike_id):
        raise RuntimeError("commit failed")

    monkeypatch.setattr(BikeRepository, "delete_bike", boom)
    try:
        BikeService(db).delete_bike(b.public_id)
    except RuntimeError:
        pass
    assert (folder / "x.png").exists()


def test_spare_part_update_cleans_new_files_on_commit_failure(client, admin_h, db, monkeypatch):
    pid = client.post("/spare-parts/", headers=admin_h, data={"name": "Pad", "price": "5"}).json()["id"]

    def boom():
        raise RuntimeError("commit failed")

    monkeypatch.setattr(db, "commit", boom)
    with pytest.raises(RuntimeError):
        client.put(
            f"/spare-parts/{pid}", headers=admin_h, files=[("image_1", ("a.png", PNG, "image/png"))], data={"name": "X"}
        )
    folder = Path(settings.UPLOAD_DIR) / "spare_parts" / str(_pk(db, "spare_parts", pid))
    assert not folder.exists() or not list(folder.iterdir())


def _png(n=1):
    return [(f"image_{i}", (f"{i}.png", PNG, "image/png")) for i in range(1, n + 1)]


def test_add_bike_images_appends_and_caps_at_six(client, make_bike, admin_h):
    b = make_bike(files=_png(2))
    r = client.post(f"/bikes/{b['id']}/images", headers=admin_h, files=_png(3))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["id"] == b["id"] and body["image_count"] == 5 and len(body["images"]) == 5
    assert [i["id"] for i in body["images"][:2]] == [i["id"] for i in b["images"]]
    full = client.post(f"/bikes/{b['id']}/images", headers=admin_h, files=_png(2))
    assert full.status_code == 400 and full.json()["detail"] == "A bike can have at most 6 images"
    assert client.get(f"/bikes/{b['id']}").json()["image_count"] == 5


def test_add_bike_images_validation_and_auth(client, make_bike, admin_h, make_user, auth_headers):
    b = make_bike(files=_png(1))
    url = f"/bikes/{b['id']}/images"
    assert client.post(url, files=_png(1)).status_code == 401
    assert client.post(url, headers=auth_headers(make_user()), files=_png(1)).status_code == 403
    assert client.post(url, headers=admin_h, files=[("image_1", ("a.png", b"nope", "image/png"))]).status_code == 415
    assert client.post(url, headers=admin_h, files=[("image_1", ("a.gif", GIF, "image/gif"))]).status_code == 415
    assert client.post(url, headers=admin_h, data={"x": "1"}).status_code == 422
    assert client.post(f"/bikes/{uuid.uuid4()}/images", headers=admin_h, files=_png(1)).status_code == 404
    assert client.post("/bikes/12/images", headers=admin_h, files=_png(1)).status_code == 422
    assert client.get(f"/bikes/{b['id']}").json()["image_count"] == 1


def test_ad_keeps_exactly_one_image(client, make_bike, admin_h):
    ad = make_bike(files=_png(1), ads="true")
    assert client.post(f"/bikes/{ad['id']}/images", headers=admin_h, files=_png(1)).status_code == 400


def test_delete_bike_image(client, make_bike, admin_h, db):
    b = make_bike(files=_png(2))
    first, second = b["images"]
    other = make_bike(files=_png(2))
    path = Path(settings.UPLOAD_DIR) / first["url"].removeprefix("/static/")
    assert path.exists()
    base = f"/bikes/{b['id']}/images"
    assert client.delete(f"{base}/{other['images'][0]['id']}", headers=admin_h).status_code == 404
    assert client.delete(f"/bikes/{b['id']}/images/99999", headers=admin_h).status_code == 404
    assert client.delete(f"{base}/{first['id']}").status_code == 401
    r = client.delete(f"{base}/{first['id']}", headers=admin_h)
    assert r.status_code == 200
    assert [i["id"] for i in r.json()["images"]] == [second["id"]] and r.json()["image_count"] == 1
    assert not path.exists()
    last = client.delete(f"{base}/{second['id']}", headers=admin_h)
    assert last.status_code == 400
    assert client.get(f"/bikes/{b['id']}").json()["image_count"] == 1
