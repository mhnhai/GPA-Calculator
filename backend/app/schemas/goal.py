from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator


class GoalUpdate(BaseModel):
    target_gpa: float = Field(..., ge=0.01, le=4)
    # Để trống thì dùng số tín chỉ mặc định theo ngành.
    total_credits: Optional[int] = Field(None, ge=1, le=300)

    @field_validator("target_gpa")
    @classmethod
    def round_target(cls, value: float) -> float:
        return round(value, 2)


class PlannedGradeUpdate(BaseModel):
    letter_grade: str


class GoalCourse(BaseModel):
    course_code: str
    course_name: str
    credits: int
    letter_grade: str


class RemainingCourse(GoalCourse):
    # Điểm đã được người dùng lưu (khác với điểm gợi ý mặc định)
    saved: bool
    retake: bool


class ElectiveCourse(RemainingCourse):
    selected: bool


class ElectiveGroup(BaseModel):
    name: str
    required_credits: int
    earned_credits: int
    selected_credits: int
    courses: List[ElectiveCourse]


class GradeOption(BaseModel):
    letter: str
    point: float


class GoalResponse(BaseModel):
    target_gpa: Optional[float]
    custom_total_credits: Optional[int]
    default_total_credits: Optional[int]
    total_credits: Optional[int]
    status: Literal[
        "no_target", "missing_total", "reachable", "unreachable", "completed"
    ]
    earned_credits: int
    remaining_credits: Optional[int]
    current_gpa: Optional[float]
    achieved: Optional[bool]
    max_gpa: Optional[float]
    improvements: List[GoalCourse]
    improved_max_gpa: Optional[float]
    improvement_enough: Optional[bool]
    grade_options: List[GradeOption]
    default_grade: str
    remaining_courses: List[RemainingCourse]
    elective_groups: List[ElectiveGroup]
    planned_credits: int
    projected_gpa: Optional[float]
    projected_achieved: Optional[bool]
