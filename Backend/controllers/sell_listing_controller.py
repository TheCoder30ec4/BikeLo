from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request, Response
from sqlalchemy.orm import Session

from DataBase.core import get_db
from utils.rate_limit import limiter
from DTOs.sell_listing_DTO import SellListingRequest, SellListingResponse
from dependencies.auth import CurrentUser, RequireAdmin
from services import mail_service
from services.sell_listing_service import SellListingService

router = APIRouter(prefix="/sell-listings", tags=["sell-listings"])


@router.post("/", response_model=SellListingResponse)
@limiter.limit("5/minute")
def create_sell_listing(
    request: Request,
    background: BackgroundTasks,
    current_user: CurrentUser,
    data: SellListingRequest,
    db: Session = Depends(get_db),
) -> SellListingResponse:
    """Submit a simple bike sell listing (model, year, owners, insurance, finance, original RC). Requires auth."""
    service = SellListingService(db)
    row = service.create_listing(current_user.id, data)
    mail_service.queue_sell_mails(
        background,
        current_user,
        "listing",
        {
            "Model": row.model,
            "Year": row.year,
            "Number of owners": row.no_of_owners,
            "Insurance available": "Yes" if row.insurance_available else "No",
            "Finance / hypothecation": "Yes" if row.finance_hypothecation else "No",
            "Original RC available": "Yes" if row.original_rc_available else "No",
        },
    )
    return row


@router.get("/", response_model=list[SellListingResponse])
def list_sell_listings(
    _: RequireAdmin,
    response: Response,
    db: Session = Depends(get_db),
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[SellListingResponse]:
    """Admin: list listings, newest first. Total in X-Total-Count."""
    rows, total = SellListingService(db).list_page(limit, offset)
    response.headers["X-Total-Count"] = str(total)
    return rows
