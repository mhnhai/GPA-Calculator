from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class TranscriptStudent(BaseModel):
    full_name: Optional[str] = None
    student_code: Optional[str] = None
    major: Optional[str] = None
    specialization: Optional[str] = None


class PreviewCourse(BaseModel):
    course_code: str
    course_name: str
    credits: int
    score: float
    letter_grade: str
    grade_point: float
    status: Literal["new", "update", "unchanged"]
    old_score: Optional[float] = None
    warnings: List[str] = []


class PreviewSemester(BaseModel):
    name: str
    year: int
    semester_number: int
    existing_semester_id: Optional[int] = None
    max_credits: int
    courses: List[PreviewCourse]


class SkippedCourse(BaseModel):
    year: int
    semester_number: int
    course_code: str
    course_name: str
    reason: str


class TranscriptPreview(BaseModel):
    student: TranscriptStudent
    semesters: List[PreviewSemester]
    skipped: List[SkippedCourse]
    warnings: List[str]


class ImportCourse(BaseModel):
    course_code: str = Field(min_length=1, max_length=20)
    course_name: str = Field(min_length=1, max_length=255)
    credits: int = Field(ge=1, le=20)
    score: float = Field(ge=0, le=10)


class ImportSemester(BaseModel):
    year: int = Field(ge=2000, le=2099)
    semester_number: int = Field(ge=1, le=3)
    courses: List[ImportCourse] = Field(min_length=1, max_length=50)


class TranscriptImport(BaseModel):
    semesters: List[ImportSemester] = Field(min_length=1, max_length=40)


class TranscriptImportResult(BaseModel):
    semesters_created: int
    courses_added: int
    courses_updated: int
    courses_unchanged: int
