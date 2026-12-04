import io
import os
from pathlib import Path

import pytest
from fastapi import HTTPException, UploadFile

from config import settings
from tests.domain.conftest import PNG
from utils import upload


def _png():
    return UploadFile(file=io.BytesIO(PNG), filename="x.png")


def _outside(name: str) -> Path:
    p = Path(settings.UPLOAD_DIR).resolve().parent / name
    p.write_bytes(b"keep")
    return p


@pytest.mark.parametrize(
    "parts",
    [("..", "x"), ("bikes", "..", "..", "x"), ("/etc/passwd",), ("bikes", "%2e%2e", "..", "..", "..", "x")],
)
def test_resolve_rejects_escape(parts):
    assert upload._resolve(*parts) is None


def test_resolve_accepts_inside():
    assert upload._resolve("bikes", "1", "a.png") is not None


def test_save_and_delete_roundtrip():
    [url] = upload.save_bike_images([_png()], 4242)
    path = Path(settings.UPLOAD_DIR) / url.removeprefix("/static/")
    assert url.startswith("/static/bikes/4242/") and path.read_bytes() == PNG
    upload.delete_files_for_urls([url])
    assert not path.exists()
    upload.delete_bike_upload_folder(4242)
    assert not path.parent.exists()


@pytest.mark.parametrize("prefix", ["../", "bikes/../../", "/", "%2e%2e/"])
def test_delete_urls_traversal_ignored(prefix):
    victim = _outside("victim.txt")
    rel = os.path.relpath(victim, Path(settings.UPLOAD_DIR).resolve())
    upload.delete_files_for_urls([f"/static/{prefix}{rel}", f"/static/{prefix}{victim}", f"/static/{rel}"])
    assert victim.read_bytes() == b"keep"
    victim.unlink()


def test_save_rejects_bad_ident():
    with pytest.raises(ValueError):
        upload._save(_png(), "bikes", "../../evil", "", upload.IMAGE_TYPES)  # type: ignore[arg-type]


def test_save_rejects_escaping_subdir():
    with pytest.raises(HTTPException) as e:
        upload._save(_png(), "..", 1, "", upload.IMAGE_TYPES)
    assert e.value.status_code == 400


def test_sell_bike_doc_find_and_delete():
    upload.save_sell_bike_document(_png(), 777, "rc_card")
    assert upload.find_sell_bike_document(777, "rc_card").name.startswith("rc_")
    assert upload.find_sell_bike_document(777, "invoice") is None
    upload.delete_sell_bike_upload_folder(777)
    assert upload.find_sell_bike_document(777, "rc_card") is None
