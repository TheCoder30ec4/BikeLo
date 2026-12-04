from pathlib import Path

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from DTOs.sell_bike_DTO import SellBikeResponse
from repositories.sell_bike_repository import SellBikeRepository
from tables.users import User
from utils.upload import (
    delete_sell_bike_upload_folder,
    find_sell_bike_document,
    save_sell_bike_document,
    validate_document_upload,
)


class SellBikeService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = SellBikeRepository(db)

    def submit_sell_bike(
        self,
        user_id: int,
        vehicle_type: str,
        registration_no: str | None,
        brand: str,
        model: str,
        year: int,
        ex_showroom: float | None,
        invoice: UploadFile | None,
        rc_card: UploadFile | None,
    ) -> SellBikeResponse:
        vehicle_type = (vehicle_type or "").strip().lower()
        if vehicle_type not in ("new", "existing"):
            raise HTTPException(422, detail="vehicle_type must be 'new' or 'existing'")
        if not (1900 <= year <= 2100):
            raise HTTPException(422, detail="year must be between 1900 and 2100")

        if vehicle_type == "existing":
            if not (registration_no and str(registration_no).strip()):
                raise HTTPException(422, detail="registration_no is required for existing/used vehicles")
            if not rc_card or not rc_card.filename:
                raise HTTPException(422, detail="RC card upload is required for used vehicles")
        else:
            if ex_showroom is None or ex_showroom < 0:
                raise HTTPException(422, detail="ex_showroom is required for new vehicles")
            if not invoice or not invoice.filename:
                raise HTTPException(422, detail="Invoice upload is required for new vehicles")

        if invoice and invoice.filename:
            validate_document_upload(invoice, label="invoice")
        if rc_card and rc_card.filename:
            validate_document_upload(rc_card, label="rc_card")

        data = {
            "user_id": user_id,
            "vehicle_type": vehicle_type,
            "registration_no": (registration_no or "").strip() or None,
            "brand": (brand or "").strip(),
            "model": (model or "").strip(),
            "year": year,
            "ex_showroom": ex_showroom if vehicle_type == "new" else None,
            "invoice_url": None,
            "rc_card_url": None,
        }
        row = None
        try:
            row = self.repo.create(data, commit=False)

            invoice_url = save_sell_bike_document(invoice, row.id, "invoice")
            rc_card_url = save_sell_bike_document(rc_card, row.id, "rc_card")
            self.repo.update_document_urls(
                row.id,
                invoice_url=invoice_url,
                rc_card_url=rc_card_url,
                commit=False,
            )
            self.db.commit()
            self.db.refresh(row)
            return SellBikeResponse.model_validate(row)
        except HTTPException:
            self.db.rollback()
            if row is not None:
                delete_sell_bike_upload_folder(row.id)
            raise
        except Exception:
            self.db.rollback()
            if row is not None:
                delete_sell_bike_upload_folder(row.id)
            raise

    def list_page(self, limit: int, offset: int) -> tuple[list[SellBikeResponse], int]:
        rows, total = self.repo.list_page(limit, offset)
        return [SellBikeResponse.model_validate(r) for r in rows], total

    def get_document_path(self, sell_bike_id: int, kind: str, user: User) -> Path:
        row = self.repo.get_by_id(sell_bike_id)
        if not row:
            raise HTTPException(status_code=404, detail="Sell-bike submission not found")
        if row.user_id != user.id and user.role != "admin":
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        has_doc = row.invoice_url if kind == "invoice" else row.rc_card_url
        path = find_sell_bike_document(sell_bike_id, kind) if has_doc else None
        if path is None:
            raise HTTPException(status_code=404, detail="Document not found")
        return path
