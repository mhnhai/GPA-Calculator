from typing import Optional

from sqlalchemy.orm import Session, joinedload

from app.crud.curriculum import _common_major_ids
from app.models.catalog import CourseCatalog
from app.models.course import Course
from app.models.curriculum import CurriculumItem
from app.models.major import Major
from app.models.planned_course import PlannedCourse
from app.models.semester import Semester
from app.models.user import User
from app.schemas.goal import GoalResponse, GoalUpdate
from app.utils.goal import (
    PASSING_GRADES,
    analyze_goal,
    best_attempts,
    normalize_code,
)


def _user_curriculum(db: Session, user: User) -> tuple[Optional[Major], list]:
    """Ngành của user và mọi mục CTĐT, gồm cả các nhóm môn chung."""
    if not user.major_id:
        return None, []
    major = db.query(Major).filter(Major.id == user.major_id).first()
    if not major:
        return None, []
    major_ids = [major.id] + _common_major_ids(db, major)
    items = (
        db.query(CurriculumItem)
        .options(
            joinedload(CurriculumItem.course),
            joinedload(CurriculumItem.group),
        )
        .filter(CurriculumItem.major_id.in_(major_ids))
        .all()
    )
    return major, items


def _split_curriculum(
    major: Optional[Major], items: list
) -> tuple[Optional[int], list, list]:
    """
    Trả về (tín chỉ tính GPA khi tốt nghiệp, môn bắt buộc, nhóm tự chọn),
    đã bỏ học phần điều kiện (môn bắt buộc và định mức của nhóm tự chọn chỉ gồm
    môn điều kiện).
    """
    if not major:
        return None, [], []

    required = {}
    conditional = {}
    grouped = {}
    for item in items:
        course = item.course
        if item.group_id is None:
            target = conditional if course.is_conditional else required
            target[course.id] = course
        else:
            grouped.setdefault(item.group_id, []).append(item)

    excluded = sum(course.credits for course in conditional.values())
    groups = []
    requirements = sorted(
        major.group_requirements, key=lambda r: r.group.sort_order
    )
    for requirement in requirements:
        members = grouped.get(requirement.group_id, [])
        if not members:
            continue
        courses = {
            item.course.id: item.course
            for item in members
            if not item.course.is_conditional
        }
        if courses:
            groups.append(
                (
                    requirement.group.name,
                    requirement.required_credits,
                    list(courses.values()),
                )
            )
        else:
            excluded += requirement.required_credits

    total = (
        major.required_credits - excluded if major.required_credits else None
    )
    return total, list(required.values()), groups


def _user_courses(db: Session, user_id: int) -> list:
    return (
        db.query(Course)
        .join(Semester, Course.semester_id == Semester.id)
        .filter(Semester.user_id == user_id)
        .order_by(Course.id)
        .all()
    )


def _conditional_codes(db: Session) -> set:
    rows = (
        db.query(CourseCatalog.course_code)
        .filter(CourseCatalog.is_conditional == True)  # noqa: E712
        .all()
    )
    return {normalize_code(code) for (code,) in rows}


def _planned_query(db: Session, user_id: int):
    return db.query(PlannedCourse).filter(PlannedCourse.user_id == user_id)


def get_goal(db: Session, user: User) -> GoalResponse:
    default_total, required, groups = _split_curriculum(*_user_curriculum(db, user))
    total = user.target_total_credits or default_total
    valid_grades = {letter for letter, _ in PASSING_GRADES}
    planned = {
        row.course_code: row.letter_grade
        for row in _planned_query(db, user.id).all()
        if row.letter_grade in valid_grades
    }
    analysis = analyze_goal(
        _user_courses(db, user.id),
        _conditional_codes(db),
        user.target_gpa,
        total,
        required,
        groups,
        planned,
    )
    return GoalResponse(
        target_gpa=user.target_gpa,
        custom_total_credits=user.target_total_credits,
        default_total_credits=default_total,
        total_credits=total,
        **analysis,
    )


def save_goal(db: Session, user: User, data: GoalUpdate) -> GoalResponse:
    if data.total_credits is not None:
        attempts = best_attempts(
            _user_courses(db, user.id), _conditional_codes(db)
        )
        earned = sum(c.credits for c in attempts if c.grade_point > 0)
        if data.total_credits < earned:
            raise ValueError(
                f"Tổng tín chỉ không được nhỏ hơn {earned} tín chỉ đã tích lũy"
            )

    user.target_gpa = data.target_gpa
    user.target_total_credits = data.total_credits
    db.commit()
    db.refresh(user)
    return get_goal(db, user)


def delete_goal(db: Session, user: User) -> None:
    user.target_gpa = None
    user.target_total_credits = None
    db.commit()


def save_planned_course(
    db: Session, user: User, course_code: str, letter_grade: str
) -> Optional[GoalResponse]:
    """Lưu điểm dự kiến (và chọn môn nếu là môn tự chọn)."""
    if letter_grade not in {letter for letter, _ in PASSING_GRADES}:
        raise ValueError("Điểm chữ dự kiến không hợp lệ")

    code = normalize_code(course_code)
    goal = get_goal(db, user)
    available = {c.course_code for c in goal.remaining_courses}
    available |= {c.course_code for g in goal.elective_groups for c in g.courses}
    if code not in available:
        return None

    row = (
        _planned_query(db, user.id)
        .filter(PlannedCourse.course_code == code)
        .first()
    )
    if row:
        row.letter_grade = letter_grade
    else:
        db.add(
            PlannedCourse(
                user_id=user.id, course_code=code, letter_grade=letter_grade
            )
        )
    db.commit()
    return get_goal(db, user)


def delete_planned_course(db: Session, user_id: int, course_code: str) -> bool:
    row = (
        _planned_query(db, user_id)
        .filter(PlannedCourse.course_code == normalize_code(course_code))
        .first()
    )
    if not row:
        return False
    db.delete(row)
    db.commit()
    return True
