import uuid

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from DTOs.bike_DTO import BikeResponse, UpdateBikeRequest
from repositories.bike_repository import BikeRepository
from utils.upload import (
    delete_bike_upload_folder,
    delete_files_for_urls,
    save_bike_images,
    validate_image_uploads,
)

MAX_BIKE_IMAGES = 6


class BikeService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = BikeRepository(db)

    def create_bike_with_uploads(
        self,
        bike_data: dict,
        files: list[UploadFile],
    ) -> BikeResponse:
        validated_files = validate_image_uploads(
            files,
            max_files=6,
            exact_files=1 if bike_data.get("is_ad") else None,
        )
        bike = None
        try:
            bike = self.repo.create_bike(bike_data, [], commit=False)
            urls = save_bike_images(validated_files, bike.id)
            if urls:
                bike = self.repo.add_images(bike.id, urls, commit=False)
            self.db.commit()
            self.db.refresh(bike)
            return BikeResponse.model_validate(bike)
        except HTTPException:
            self.db.rollback()
            if bike is not None:
                delete_bike_upload_folder(bike.id)
            raise
        except Exception:
            self.db.rollback()
            if bike is not None:
                delete_bike_upload_folder(bike.id)
            raise

    def _get(self, public_id: uuid.UUID):
        bike = self.repo.get_by_public_id(public_id)
        if not bike:
            raise HTTPException(status_code=404, detail="Bike not found")
        return bike

    def update_bike(self, public_id: uuid.UUID, data: UpdateBikeRequest) -> BikeResponse:
        bike = self._get(public_id)
        update_dict = data.model_dump(exclude_unset=True)
        if update_dict:
            bike = self.repo.update_bike(bike.id, update_dict)
        return BikeResponse.model_validate(bike)

    def delete_bike(self, public_id: uuid.UUID) -> None:
        bike_id = self._get(public_id).id
        self.repo.delete_bike(bike_id)  # commits; files go only after the row is gone
        delete_bike_upload_folder(bike_id)

    def get_bike(self, public_id: uuid.UUID) -> BikeResponse:
        return BikeResponse.model_validate(self._get(public_id))

    def list_bikes(self) -> list[BikeResponse]:
        bikes = self.repo.list_bikes()
        return [BikeResponse.model_validate(b) for b in bikes]

    def add_images(self, public_id: uuid.UUID, files: list[UploadFile]) -> BikeResponse:
        bike = self._get(public_id)
        validated = validate_image_uploads(files, max_files=MAX_BIKE_IMAGES)
        if not validated:
            raise HTTPException(status_code=422, detail="At least one image is required")
        if bike.is_ad:
            raise HTTPException(status_code=400, detail="An ad must keep exactly 1 image")
        if len(bike.images) + len(validated) > MAX_BIKE_IMAGES:
            raise HTTPException(status_code=400, detail=f"A bike can have at most {MAX_BIKE_IMAGES} images")
        urls: list[str] = []
        try:
            urls = save_bike_images(validated, bike.id)
            self.repo.add_images(bike.id, urls, commit=False)
            self.db.commit()
            self.db.refresh(bike)
        except Exception:
            self.db.rollback()
            delete_files_for_urls(urls)
            raise
        return BikeResponse.model_validate(bike)

    def delete_image(self, public_id: uuid.UUID, image_id: int) -> BikeResponse:
        bike = self._get(public_id)
        image = next((i for i in bike.images if i.id == image_id), None)
        if image is None:
            raise HTTPException(status_code=404, detail="Image not found")
        if len(bike.images) <= 1:
            raise HTTPException(status_code=400, detail="A bike must keep at least one image")
        url = image.url
        self.repo.remove_image(bike, image)  # commits; file goes only after the row is gone
        delete_files_for_urls([url])
        return BikeResponse.model_validate(bike)
