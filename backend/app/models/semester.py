from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.base import Base

# Số tín chỉ tối đa của một học kỳ
MAX_CREDITS_PER_SEMESTER = 20


class Semester(Base):
    __tablename__ = "semesters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    year = Column(Integer, nullable=False)
    semester_number = Column(Integer, nullable=False)  # 1, 2, or 3 (hè)
    max_credits = Column(
        Integer,
        nullable=False,
        default=MAX_CREDITS_PER_SEMESTER,
        server_default=str(MAX_CREDITS_PER_SEMESTER),
    )
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="semesters")
    courses = relationship(
        "Course",
        back_populates="semester",
        cascade="all, delete-orphan",
    )
