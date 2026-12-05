from typing import Annotated, Literal

from fastapi import APIRouter, BackgroundTasks, Depends, Request, File, Form, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from DataBase.core import get_db
from utils.rate_limit import limiter
from DTOs.sell_bike_DTO import SellBikeResponse
from dependencies.auth import CurrentUser, RequireAdmin
from services import mail_service
from services.sell_bike_service import SellBikeService
from utils.upload import find_sell_bike_document

_DOC_MIME = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".png": "image/png"}

router = APIRouter(prefix="/sell-bikes", tags=["sell-bikes"])


@router.post("/", response_model=SellBikeResponse)
@limiter.limit("5/minute")
def submit_sell_bike(
    request: Request,
    background: BackgroundTasks,
    current_user: CurrentUser,
    db: Session = Depends(get_db),
    vehicle_type: str = Form(..., description="'new' or 'existing'"),
    registration_no: str = Form("", description="Required for existing/used vehicles"),
    brand: str = Form(...),
    model: str = Form(...),
    year: int = Form(..., description="e.g. 2022"),
    ex_showroom: float | None = Form(None, description="Required for new vehicles only"),
    invoice: UploadFile | None = File(None, description="Upload invoice (new vehicles). PDF, JPG, PNG"),
    rc_card: UploadFile | None = File(None, description="Upload RC card (used vehicles). PDF, JPG, PNG"),
) -> SellBikeResponse:
    """
    Insurance quote request. User must be logged in.

    - **New vehicle**: provide ex_showroom and upload invoice.
    - **Existing/used vehicle**: provide registration_no and upload RC card.

    Note: Insurance companies' premium may vary due to provider internal policies.
    """
    service = SellBikeService(db)
    row = service.submit_sell_bike(
        user_id=current_user.id,
        vehicle_type=vehicle_type,
        registration_no=registration_no or None,
        brand=brand,
        model=model,
        year=year,
        ex_showroom=ex_showroom,
        invoice=invoice,
        rc_card=rc_card,
    )
    details = {"Vehicle type": row.vehicle_type, "Brand": row.brand, "Model": row.model, "Year": row.year}
    if row.registration_no:
        details["Registration no"] = row.registration_no
    if row.ex_showroom is not None:
        details["Ex-showroom price"] = row.ex_showroom
    if row.invoice_url:
        details["Invoice"] = "uploaded"
    if row.rc_card_url:
        details["RC card"] = "uploaded"
    kind = "invoice" if row.invoice_url else "rc_card"
    attachment = None
    # read the saved, already-validated file now: the UploadFile is closed once the request ends
    if (path := find_sell_bike_document(row.id, kind)) is not None:
        attachment = (f"{kind}{path.suffix.lower()}", path.read_bytes(), _DOC_MIME.get(path.suffix.lower(), "application/octet-stream"))
    label = f"{row.brand} {row.model} ({'New' if row.vehicle_type == 'new' else 'Used'})"
    mail_service.queue_insurance_mails(background, current_user, details, " ".join(label.split()), attachment)
    return row


@router.get("/", response_model=list[SellBikeResponse])
def list_sell_bikes(
    _: RequireAdmin,
    response: Response,
    db: Session = Depends(get_db),
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[SellBikeResponse]:
    """Admin: list submissions, newest first. Total in X-Total-Count."""
    rows, total = SellBikeService(db).list_page(limit, offset)
    response.headers["X-Total-Count"] = str(total)
    return rows


@router.get("/{sell_bike_id}/documents/{kind}")
def get_sell_bike_document(
    sell_bike_id: int,
    kind: Literal["invoice", "rc_card"],
    current_user: CurrentUser,
    db: Session = Depends(get_db),
) -> FileResponse:
    """Owner or admin: stream the uploaded invoice / RC card."""
    path = SellBikeService(db).get_document_path(sell_bike_id, kind, current_user)
    return FileResponse(
        path,
        content_disposition_type="inline",
        filename=path.name,
        headers={"Cache-Control": "private, no-store"},
    )
