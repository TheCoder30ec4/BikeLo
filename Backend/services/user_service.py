import logging

from fastapi import HTTPException
from sqlalchemy.orm import Session

from DTOs.user_DTO import AdminUserUpdateDTO, UserCreateDTO, UserUpdateDTO
from repositories.refresh_token_repository import RefreshTokenRepository
from repositories.sell_bike_repository import SellBikeRepository
from repositories.user_repository import UserRepository
from tables.users import User
from utils.security import hash_password
from utils.upload import delete_sell_bike_upload_folder

logger = logging.getLogger(__name__)


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)
        self.refresh_repo = RefreshTokenRepository(db)
        self.sell_bike_repo = SellBikeRepository(db)

    def get_all_users(self) -> list[User]:
        return self.user_repo.get_all()

    def get_user_by_id(self, user_id: int) -> User:
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user

    def create_user(self, data: UserCreateDTO) -> User:
        email = data.email.strip().lower()
        if self.user_repo.get_by_email(email):
            raise HTTPException(status_code=400, detail="Email already registered")

        user_dict = data.model_dump()
        user_dict["email"] = email
        user_dict["password"] = hash_password(user_dict["password"])
        user_dict["is_verified"] = True  # admin-created accounts skip OTP

        return self.user_repo.create_user(user_dict)

    def update_own_profile(self, user_id: int, data: UserUpdateDTO) -> User:
        user = self.get_user_by_id(user_id)
        update_data = data.model_dump(exclude_unset=True)
        return self.user_repo.update(user, update_data)

    def _guard_last_admin(self, user: User) -> None:
        """409 if `user` is the only active admin (call before removing/demoting/deactivating)."""
        if user.role != "admin" or user.status != "active":
            return
        if self.user_repo.active_admin_ids_locked() == [user.id]:
            raise HTTPException(status_code=409, detail="Cannot remove the last active admin")

    def _delete(self, user: User) -> None:
        self._guard_last_admin(user)
        sell_bike_ids = self.sell_bike_repo.ids_for_user(user.id)
        self.user_repo.delete(user)  # commits; document files go only after the rows are gone
        for sid in sell_bike_ids:
            delete_sell_bike_upload_folder(sid)

    def delete_own_profile(self, user_id: int) -> dict:
        self._delete(self.get_user_by_id(user_id))
        return {"message": "User account permanently deleted"}

    def admin_update_user(self, user_id: int, data: AdminUserUpdateDTO) -> User:
        user = self.get_user_by_id(user_id)
        update_data = data.model_dump(exclude_unset=True)
        if update_data.get("role", user.role) != "admin" or update_data.get("status", user.status) != "active":
            self._guard_last_admin(user)
        updated_user = self.user_repo.update(user, update_data)
        if update_data.get("status") == "inactive":
            self.refresh_repo.revoke_all_for_user(user_id)
        return updated_user

    def admin_delete_user(self, user_id: int) -> dict:
        self._delete(self.get_user_by_id(user_id))
        return {"message": "User successfully deleted"}
