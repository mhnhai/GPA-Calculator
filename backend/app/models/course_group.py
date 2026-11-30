from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship

from app.db.base import Base


class CourseGroup(Base):
    """Nhóm học phần tự chọn (Ngoại ngữ, Tự chọn đại cương, Tốt nghiệp...)."""

    __tablename__ = "course_groups"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)


class MajorGroupRequirement(Base):
    """Số tín chỉ một ngành bắt buộc phải chọn trong một nhóm học phần."""

    __tablename__ = "major_group_requirements"
    __table_args__ = (
        UniqueConstraint("major_id", "group_id", name="uq_major_group"),
    )

    id = Column(Integer, primary_key=True, index=True)
    major_id = Column(Integer, ForeignKey("majors.id"), nullable=False, index=True)
    group_id = Column(
        Integer, ForeignKey("course_groups.id"), nullable=False, index=True
    )
    required_credits = Column(Integer, nullable=False)

    major = relationship("Major", back_populates="group_requirements")
    group = relationship("CourseGroup")
