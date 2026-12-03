from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin_key
from app.crud import announcement as announcement_crud
from app.db.session import get_db
from app.models.user import User
from app.schemas.announcement import (
    AnnouncementCreate,
    AnnouncementResponse,
    AnnouncementUpdate,
)

router = APIRouter(prefix="/api/announcements", tags=["Announcements"])
admin_router = APIRouter(prefix="/admin", dependencies=[Depends(require_admin_key)])


def _not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Không tìm thấy thông báo",
    )


@router.get("/public", response_model=List[AnnouncementResponse])
def list_public_announcements(db: Session = Depends(get_db)):
    """Thông báo hiện ở trang đăng nhập, không cần đăng nhập"""
    return announcement_crud.list_visible(db, login_only=True)


@router.get("/", response_model=List[AnnouncementResponse])
def list_announcements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Thông báo đang hiển thị cho người dùng đã đăng nhập"""
    return announcement_crud.list_visible(db)


@admin_router.get("/all", response_model=List[AnnouncementResponse])
def list_all_announcements(db: Session = Depends(get_db)):
    """Quản trị: mọi thông báo, kể cả chưa tới giờ hoặc đã hết hạn"""
    return announcement_crud.list_all(db)


@admin_router.post(
    "", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED
)
def create_announcement(data: AnnouncementCreate, db: Session = Depends(get_db)):
    """Quản trị: tạo thông báo. Thời gian nên kèm múi giờ, ví dụ +07:00"""
    return announcement_crud.create_announcement(db, data)


@admin_router.patch("/{announcement_id}", response_model=AnnouncementResponse)
def update_announcement(
    announcement_id: int,
    data: AnnouncementUpdate,
    db: Session = Depends(get_db),
):
    """Quản trị: sửa một phần thông báo"""
    try:
        announcement = announcement_crud.update_announcement(db, announcement_id, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    if not announcement:
        raise _not_found()
    return announcement


@admin_router.delete("/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_announcement(announcement_id: int, db: Session = Depends(get_db)):
    """Quản trị: xóa thông báo"""
    if not announcement_crud.delete_announcement(db, announcement_id):
        raise _not_found()


router.include_router(admin_router)
