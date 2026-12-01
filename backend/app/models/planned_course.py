from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship

from app.db.base import Base


class PlannedCourse(Base):
    """
    Điểm chữ dự kiến của một môn chưa học, dùng ở trang Mục tiêu.
    Với môn tự chọn, có dòng nghĩa là người dùng đã chọn môn đó.
    """

    __tablename__ = "planned_courses"
    __table_args__ = (
        UniqueConstraint("user_id", "course_code", name="uq_planned_user_course"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    course_code = Column(String, nullable=False)
    letter_grade = Column(String, nullable=False)

    user = relationship("User", back_populates="planned_courses")
