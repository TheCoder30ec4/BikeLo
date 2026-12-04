from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from DataBase.core import get_db
from DTOs.sell_listing_DTO import SellListingRequest, SellListingResponse
from dependencies.auth import CurrentUser, RequireAdmin
from services.sell_listing_service import SellListingService

router = APIRouter(prefix="/sell-listings", tags=["sell-listings"])


@router.post("/", response_model=SellListingResponse)
def create_sell_listing(
    current_user: CurrentUser,
    data: SellListingRequest,
    db: Session = Depends(get_db),
) -> SellListingResponse:
    """Submit a simple bike sell listing (model, year, owners, insurance, finance, original RC). Requires auth."""
    service = SellListingService(db)
    return service.create_listing(current_user.id, data)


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
