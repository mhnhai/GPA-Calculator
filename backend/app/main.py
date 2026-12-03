from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.base import Base
from app.db.session import SessionLocal, engine, get_db
from app.models import (  # noqa: F401
    Announcement,
    Cohort,
    Course,
    CourseCatalog,
    CourseGroup,
    CurriculumItem,
    Major,
    MajorGroupRequirement,
    PasswordResetOTP,
    PlannedCourse,
    Semester,
    User,
)
from app.routers import (
    announcements,
    auth,
    catalog,
    cohorts,
    courses,
    curriculum,
    goals,
    gpa,
    majors,
    semesters,
    transcripts,
)
from app.seed.academic import seed_academic_structure
from app.seed.catalog import seed_catalog

# Create database tables
Base.metadata.create_all(bind=engine)


def init_db() -> None:
    db = SessionLocal()
    try:
        catalog_added = seed_catalog(db)
        if catalog_added > 0:
            print(f"✅ Đã thêm/cập nhật {catalog_added} môn học vào kho")

        academic = seed_academic_structure(db)
        if academic["cohorts"]:
            print(f"✅ Đã thêm {academic['cohorts']} khóa học")
        if academic["majors"]:
            print(f"✅ Đã thêm {academic['majors']} ngành học")
        if academic["course_groups"]:
            print(f"✅ Đã thêm {academic['course_groups']} nhóm học phần")
        curriculum_stats = academic["curriculum"]
        if any(curriculum_stats.values()):
            print(
                f"✅ Đồng bộ CTĐT: thêm {curriculum_stats['added']}, "
                f"sửa {curriculum_stats['updated']}, "
                f"xóa {curriculum_stats['removed']} mục"
            )

    finally:
        db.close()


init_db()

app = FastAPI(
    title="GPA Calculator API",
    description="API để tính điểm trung bình tích lũy (GPA) cho sinh viên",
    version="1.1.0",
)

allowed_origins = [
    origin.strip()
    for origin in settings.ALLOWED_ORIGINS.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(semesters.router)
app.include_router(courses.router)
app.include_router(gpa.router)
app.include_router(catalog.router)
app.include_router(cohorts.router)
app.include_router(majors.router)
app.include_router(curriculum.router)
app.include_router(transcripts.router)
app.include_router(goals.router)
app.include_router(announcements.router)


@app.get("/")
def root():
    return {
        "message": "Chào mừng đến với GPA Calculator API",
        "docs": "/docs",
        "redoc": "/redoc",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "healthy", "database": "connected"}
