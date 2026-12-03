from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.announcement import Announcement
from app.schemas.announcement import AnnouncementCreate, AnnouncementUpdate, to_utc


def list_visible(
    db: Session, now: Optional[datetime] = None, login_only: bool = False
) -> List[Announcement]:
    """Thông báo đang trong thời gian hiển thị: ghim trước, rồi mới nhất trước."""
    now = now or datetime.now(timezone.utc)
    query = db.query(Announcement).filter(
        or_(Announcement.starts_at.is_(None), Announcement.starts_at <= now),
        or_(Announcement.ends_at.is_(None), Announcement.ends_at > now),
    )
    if login_only:
        query = query.filter(Announcement.show_on_login.is_(True))
    return query.order_by(
        Announcement.pinned.desc(),
        func.coalesce(Announcement.starts_at, Announcement.created_at).desc(),
        Announcement.id.desc(),
    ).all()


def list_all(db: Session) -> List[Announcement]:
    """Mọi thông báo, kể cả chưa tới giờ hoặc đã hết hạn."""
    return db.query(Announcement).order_by(Announcement.id.desc()).all()


def get_announcement(db: Session, announcement_id: int) -> Optional[Announcement]:
    return db.query(Announcement).filter(Announcement.id == announcement_id).first()


def create_announcement(db: Session, data: AnnouncementCreate) -> Announcement:
    announcement = Announcement(**data.model_dump())
    db.add(announcement)
    db.commit()
    db.refresh(announcement)
    return announcement


def update_announcement(
    db: Session, announcement_id: int, data: AnnouncementUpdate
) -> Optional[Announcement]:
    announcement = get_announcement(db, announcement_id)
    if not announcement:
        return None
    changes = data.model_dump(exclude_unset=True)
    starts_at = to_utc(changes.get("starts_at", announcement.starts_at))
    ends_at = to_utc(changes.get("ends_at", announcement.ends_at))
    if starts_at and ends_at and ends_at <= starts_at:
        raise ValueError("Thời điểm kết thúc phải sau thời điểm bắt đầu")
    for field, value in changes.items():
        setattr(announcement, field, value)
    db.commit()
    db.refresh(announcement)
    return announcement


def delete_announcement(db: Session, announcement_id: int) -> bool:
    announcement = get_announcement(db, announcement_id)
    if not announcement:
        return False
    db.delete(announcement)
    db.commit()
    return True
