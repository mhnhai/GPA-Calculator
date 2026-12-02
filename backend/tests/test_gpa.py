"""Kiểm tra GPA và tín chỉ tích lũy."""

from app.crud.gpa import get_gpa_summary
from app.models.catalog import CourseCatalog
from app.models.course import Course
from app.models.semester import Semester
from app.utils.gpa import convert_score_to_letter_and_gpa


def _add_semester(db, user, number, *courses):
    semester = Semester(
        name=f"HK{number}", year=2025, semester_number=number, user_id=user.id
    )
    for code, credits, score in courses:
        letter, point = convert_score_to_letter_and_gpa(score)
        semester.courses.append(
            Course(
                course_code=code,
                course_name=f"Môn {code}",
                credits=credits,
                score=score,
                letter_grade=letter,
                grade_point=point,
            )
        )
    db.add(semester)
    db.commit()


def test_cumulative_keeps_best_attempt(db, test_user):
    _add_semester(db, test_user, 1, ("AA001", 3, 5.0), ("BB002", 2, 3.0))
    _add_semester(db, test_user, 2, ("AA001", 3, 3.0))
    _add_semester(db, test_user, 3, ("AA001", 3, 7.0))

    summary = get_gpa_summary(db, test_user.id)
    assert (summary.cumulative_gpa, summary.total_credits) == (3.0, 3)
    assert summary.total_courses == 4
    # Điểm từng học kỳ vẫn tính mọi môn đã đăng ký trong kỳ đó.
    semesters = {s.name: (s.semester_gpa, s.total_credits) for s in summary.semesters}
    assert semesters == {"HK1": (0.9, 5), "HK2": (0.0, 3), "HK3": (3.0, 3)}


def test_cumulative_skips_conditional(db, test_user):
    db.add(
        CourseCatalog(
            course_code="QP010E", course_name="Quốc phòng", credits=4, is_conditional=True
        )
    )
    _add_semester(db, test_user, 1, ("AA001", 3, 8.0), ("QP010E", 4, 9.0))

    summary = get_gpa_summary(db, test_user.id)
    assert (summary.cumulative_gpa, summary.total_credits) == (3.5, 3)


def test_cumulative_only_failed(db, test_user):
    _add_semester(db, test_user, 1, ("AA001", 3, 2.0))

    summary = get_gpa_summary(db, test_user.id)
    assert (summary.cumulative_gpa, summary.total_credits) == (0.0, 0)
