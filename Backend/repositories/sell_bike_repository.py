from sqlalchemy import func
from sqlalchemy.orm import Session

from tables.sell_bikes import SellBike


class SellBikeRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, data: dict, *, commit: bool = True) -> SellBike:
        row = SellBike(**data)
        self.db.add(row)
        self.db.flush()
        if commit:
            self.db.commit()
            self.db.refresh(row)
        return row

    def get_by_id(self, sell_bike_id: int) -> SellBike | None:
        return self.db.query(SellBike).filter(SellBike.id == sell_bike_id).first()

    def update_document_urls(
        self,
        sell_bike_id: int,
        *,
        invoice_url: str | None = None,
        rc_card_url: str | None = None,
        commit: bool = True,
    ) -> SellBike | None:
        row = self.get_by_id(sell_bike_id)
        if not row:
            return None
        if invoice_url is not None:
            row.invoice_url = invoice_url
        if rc_card_url is not None:
            row.rc_card_url = rc_card_url
        if commit:
            self.db.commit()
            self.db.refresh(row)
        return row

    def list_page(self, limit: int, offset: int) -> tuple[list[SellBike], int]:
        total = self.db.query(func.count(SellBike.id)).scalar() or 0
        rows = (
            self.db.query(SellBike)
            .order_by(SellBike.created_at.desc(), SellBike.id.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )
        return rows, total

    def ids_for_user(self, user_id: int) -> list[int]:
        return [r[0] for r in self.db.query(SellBike.id).filter(SellBike.user_id == user_id).all()]
