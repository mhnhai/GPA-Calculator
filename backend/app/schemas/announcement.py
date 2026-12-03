from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Level = Literal["info", "warning", "important"]


def to_utc(value: Optional[datetime]) -> Optional[datetime]:
    """Quy về UTC; thời gian không kèm múi giờ được coi là UTC."""
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _strip_required(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    value = value.strip()
    if not value:
        raise ValueError("Không được để trống")
    return value


class AnnouncementBase(BaseModel):
    title: str = Field(..., max_length=200)
    content: str = Field(..., max_length=5000)
    level: Level = "info"
    pinned: bool = False
    show_on_login: bool = False
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None

    _strip = field_validator("title", "content")(_strip_required)
    _utc = field_validator("starts_at", "ends_at")(to_utc)


class AnnouncementCreate(AnnouncementBase):
    # Mẫu điền sẵn trong Swagger. Thêm starts_at / ends_at nếu cần hẹn giờ.
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "title": "Tiêu đề thông báo",
                "content": "Nội dung thông báo",
                "level": "info",
                "pinned": False,
                "show_on_login": True,
            }
        }
    )

    @model_validator(mode="after")
    def check_period(self):
        if self.starts_at and self.ends_at and self.ends_at <= self.starts_at:
            raise ValueError("Thời điểm kết thúc phải sau thời điểm bắt đầu")
        return self


class AnnouncementUpdate(BaseModel):
    # Mẫu chỉ có một trường để Swagger không ghi đè các trường khác.
    model_config = ConfigDict(json_schema_extra={"example": {"show_on_login": True}})

    title: Optional[str] = Field(None, max_length=200)
    content: Optional[str] = Field(None, max_length=5000)
    level: Optional[Level] = None
    pinned: Optional[bool] = None
    show_on_login: Optional[bool] = None
    # Gửi null để bỏ giới hạn thời gian.
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None

    _strip = field_validator("title", "content")(_strip_required)
    _utc = field_validator("starts_at", "ends_at")(to_utc)

    @field_validator("title", "content", "level", "pinned", "show_on_login", mode="before")
    @classmethod
    def reject_null(cls, value):
        if value is None:
            raise ValueError("Trường này không được là null")
        return value


class AnnouncementResponse(AnnouncementBase):
    id: int
    created_at: datetime
    updated_at: datetime

    _utc_stamps = field_validator("created_at", "updated_at")(to_utc)

    class Config:
        from_attributes = True
