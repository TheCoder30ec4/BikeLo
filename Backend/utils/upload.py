import logging
import os
import uuid
from pathlib import Path
from urllib.parse import unquote

from fastapi import HTTPException, UploadFile

from config import settings

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
ALLOWED_DOC_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
CHUNK = 64 * 1024

# detected type -> canonical extension
IMAGE_TYPES = {"jpeg": ".jpg", "png": ".png", "webp": ".webp"}
DOC_TYPES = {"pdf": ".pdf", "jpeg": ".jpg", "png": ".png"}


def sniff(head: bytes) -> str | None:
    """Detect file type from magic bytes."""
    if head.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    if head.startswith(b"%PDF-"):
        return "pdf"
    return None


def _check(file: UploadFile, allowed: dict[str, str], label: str) -> str:
    """Stream the file in chunks, enforce size cap and magic bytes. Returns canonical extension. Rewinds."""
    src = file.file
    src.seek(0)
    head = b""
    total = 0
    while chunk := src.read(CHUNK):
        if not head:
            head = chunk[:16]
        total += len(chunk)
        if total > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail=f"{label} exceeds the 10 MB limit")
    src.seek(0)
    kind = sniff(head)
    if kind not in allowed:
        raise HTTPException(status_code=415, detail=f"Unsupported file type for {label}")
    return allowed[kind]


def validate_image_uploads(
    files: list[UploadFile],
    *,
    max_files: int,
    exact_files: int | None = None,
) -> list[UploadFile]:
    if len(files) > max_files:
        raise HTTPException(status_code=422, detail=f"No more than {max_files} images are allowed")

    validated_files: list[UploadFile] = []
    for file in files:
        if not file.filename:
            continue
        if Path(file.filename).suffix.lower() not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(status_code=415, detail=f"Unsupported image format for {file.filename}")
        _check(file, IMAGE_TYPES, file.filename)
        validated_files.append(file)

    if exact_files is not None and len(validated_files) != exact_files:
        raise HTTPException(status_code=422, detail=f"Exactly {exact_files} valid image(s) are required")

    return validated_files


def validate_document_upload(file: UploadFile, *, label: str) -> UploadFile:
    if Path(file.filename or "").suffix.lower() not in ALLOWED_DOC_EXTENSIONS:
        raise HTTPException(status_code=415, detail=f"Unsupported file format for {label}")
    _check(file, DOC_TYPES, label)
    return file


def _resolve(*parts: str) -> str | None:
    """Resolve parts under UPLOAD_DIR; None if the result escapes it."""
    root = os.path.realpath(settings.UPLOAD_DIR)
    path = os.path.realpath(os.path.join(root, *parts))
    if os.path.commonpath([root, path]) != root:
        logger.warning("Rejected upload path outside UPLOAD_DIR: %r", parts)
        return None
    return path


def _save(file: UploadFile, subdir: str, ident: int, prefix: str, allowed: dict[str, str]) -> str:
    """Write an upload in chunks; extension comes from magic bytes, not the client name."""
    ext = _check(file, allowed, file.filename or "file")
    filename = f"{prefix}{uuid.uuid4().hex}{ext}"
    folder = _resolve(subdir, str(int(ident)))
    dest = _resolve(subdir, str(int(ident)), filename)
    if folder is None or dest is None:
        raise HTTPException(status_code=400, detail="Invalid upload path")
    os.makedirs(folder, exist_ok=True)
    with open(dest, "wb") as out:
        while chunk := file.file.read(CHUNK):
            out.write(chunk)
    file.file.seek(0)
    return filename


def save_bike_images(files: list[UploadFile], bike_id: int) -> list[str]:
    return [f"/static/bikes/{bike_id}/{_save(f, 'bikes', bike_id, '', IMAGE_TYPES)}" for f in files if f.filename]


def save_spare_part_images(files: list[UploadFile], part_id: int) -> list[str]:
    return [
        f"/static/spare_parts/{part_id}/{_save(f, 'spare_parts', part_id, '', IMAGE_TYPES)}"
        for f in files
        if f.filename
    ]


# kind -> on-disk filename prefix
SELL_BIKE_DOC_PREFIX = {"invoice": "invoice_", "rc_card": "rc_"}


def save_sell_bike_document(file: UploadFile | None, sell_bike_id: int, kind: str) -> str | None:
    """Store under UPLOAD_DIR/sell_bikes (never mounted). Returns the protected API path."""
    if not file or not file.filename:
        return None
    # A reused id (e.g. after a DB reset) must not serve an older file of the same kind.
    while (stale := find_sell_bike_document(sell_bike_id, kind)) is not None:
        stale.unlink()
    _save(file, "sell_bikes", sell_bike_id, SELL_BIKE_DOC_PREFIX[kind], DOC_TYPES)
    return f"/sell-bikes/{sell_bike_id}/documents/{kind}"


def find_sell_bike_document(sell_bike_id: int, kind: str) -> Path | None:
    folder = _resolve("sell_bikes", str(int(sell_bike_id)))
    if folder is None or not os.path.isdir(folder):
        return None
    prefix = SELL_BIKE_DOC_PREFIX[kind]
    for name in sorted(os.listdir(folder)):
        if name.startswith(prefix) and (path := _resolve("sell_bikes", str(int(sell_bike_id)), name)):
            return Path(path)
    return None


def _rm_folder(subdir: str, ident: int) -> None:
    folder = _resolve(subdir, str(int(ident)))
    if folder is None:
        return
    try:
        if os.path.isdir(folder):
            for name in os.listdir(folder):
                path = _resolve(subdir, str(int(ident)), name)
                if path is not None:
                    os.remove(path)
            os.rmdir(folder)
    except OSError:
        logger.exception("Failed to remove upload folder %s", folder)


def delete_bike_upload_folder(bike_id: int) -> None:
    _rm_folder("bikes", bike_id)


def delete_spare_part_upload_folder(part_id: int) -> None:
    _rm_folder("spare_parts", part_id)


def delete_sell_bike_upload_folder(sell_bike_id: int) -> None:
    _rm_folder("sell_bikes", sell_bike_id)


def delete_files_for_urls(urls: list[str]) -> None:
    for url in urls:
        if not url.startswith("/static/"):
            continue
        path = _resolve(unquote(url.removeprefix("/static/")))
        if path is None:
            continue
        try:
            os.remove(path)
        except FileNotFoundError:
            pass
        except OSError:
            logger.exception("Failed to delete %s", path)
