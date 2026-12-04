from sqlalchemy import func
from sqlalchemy.orm import Session

from tables.sell_listings import SellListing


class SellListingRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, data: dict) -> SellListing:
        row = SellListing(**data)
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return row

    def list_page(self, limit: int, offset: int) -> tuple[list[SellListing], int]:
        total = self.db.query(func.count(SellListing.id)).scalar() or 0
        rows = (
            self.db.query(SellListing)
            .order_by(SellListing.created_at.desc(), SellListing.id.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )
        return rows, total
