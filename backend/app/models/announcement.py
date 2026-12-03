from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Index,
    Integer,
    String,
    Text,
    false,
    func,
)

from app.db.base import Base


class Announcement(Base):
    """
    Thông báo do chủ dự án đăng qua API quản trị. Dùng chung cho mọi người dùng.
    Thời gian lưu theo UTC; starts_at / ends_at để trống nghĩa là không giới hạn.
    """

    __tablename__ = "announcements"
    __table_args__ = (
        CheckConstraint(
            "level IN ('info', 'warning', 'important')",
            name="ck_announcements_level",
        ),
        Index("ix_announcements_period", "starts_at", "ends_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    level = Column(String(20), nullable=False, default="info", server_default="info")
    pinned = Column(Boolean, nullable=False, default=False, server_default=false())
    show_on_login = Column(Boolean, nullable=False, default=False, server_default=false())
    starts_at = Column(DateTime(timezone=True), nullable=True)
    ends_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
