from collections import Counter
from typing import Optional

from sqlalchemy.orm import Session

from app.crud.semester import get_semesters
from app.models.course import Course
from app.models.semester import MAX_CREDITS_PER_SEMESTER, Semester
from app.schemas.transcript import (
    ImportCourse,
    PreviewCourse,
    PreviewSemester,
    SkippedCourse,
    TranscriptImport,
    TranscriptImportResult,
    TranscriptPreview,
)
from app.utils.gpa import convert_score_to_letter_and_gpa
from app.utils.transcript import ADVISOR_CODE


def _semester_name(year: int, semester_number: int) -> str:
    # Cùng định dạng với generateSemesterName ở frontend/src/pages/Dashboard.jsx
    return f"HK{semester_number} - Năm học {year} - {year + 1}"


def _semesters_by_term(semesters: list[Semester]) -> dict[tuple[int, int], Semester]:
    """Nếu người dùng có nhiều học kỳ cùng năm và số, chọn cái tạo trước."""
    result: dict[tuple[int, int], Semester] = {}
    for semester in sorted(semesters, key=lambda s: s.id):
        result.setdefault((semester.year, semester.semester_number), semester)
    return result


def _courses_by_code(semester: Optional[Semester]) -> dict[str, Course]:
    result: dict[str, Course] = {}
    if semester:
        for course in sorted(semester.courses, key=lambda c: c.id):
            result.setdefault(course.course_code, course)
    return result


def _is_same(course: Course, data) -> bool:
    return (
        course.course_name == data.course_name
        and course.credits == data.credits
        and course.score == data.score
    )


def _skip_reason(row: dict) -> Optional[str]:
    if row["course_code"] == ADVISOR_CODE or row["credits"] == 0:
        return "Không tính tín chỉ"
    if row["conditional"]:
        return "Học phần điều kiện (*)"
    if row["exempt"]:
        return "Được miễn"
    if row["score"] is None:
        return "Chưa có điểm hoặc không đọc được điểm"
    if not 0 <= row["score"] <= 10 or not row["course_name"]:
        return "Dữ liệu không hợp lệ"
    return None


def preview_transcript(db: Session, user_id: int, parsed: dict) -> TranscriptPreview:
    """So bảng điểm đã đọc với dữ liệu hiện có, không ghi vào database."""
    semesters = get_semesters(db, user_id)
    existing = _semesters_by_term(semesters)

    preview_semesters: list[PreviewSemester] = []
    skipped: list[SkippedCourse] = []
    warnings: list[str] = []

    # Các học kỳ (trong file và trên web) có chứa từng mã môn
    terms_by_code: dict[str, set[tuple[int, int]]] = {}
    for semester in semesters:
        for course in semester.courses:
            terms_by_code.setdefault(course.course_code, set()).add(
                (semester.year, semester.semester_number)
            )

    for parsed_semester in parsed["semesters"]:
        year = parsed_semester["year"]
        number = parsed_semester["semester_number"]
        name = _semester_name(year, number)
        rows = parsed_semester["rows"]

        # Đối chiếu tổng tín chỉ để phát hiện dòng bị đọc thiếu
        registered = parsed_semester["registered_credits"]
        read_credits = sum(r["credits"] or 0 for r in rows if not r["exempt"])
        if registered is not None and registered != read_credits:
            warnings.append(
                f"{name}: đọc được {read_credits} tín chỉ nhưng file ghi "
                f"{registered}. Hãy kiểm tra lại học kỳ này"
            )

        current = _courses_by_code(existing.get((year, number)))
        courses: list[PreviewCourse] = []

        for row in rows:
            reason = _skip_reason(row)
            if reason:
                skipped.append(
                    SkippedCourse(
                        year=year,
                        semester_number=number,
                        course_code=row["course_code"],
                        course_name=row["course_name"],
                        reason=reason,
                    )
                )
                continue

            letter, point = convert_score_to_letter_and_gpa(row["score"])
            course_warnings = []
            if letter != row["letter_grade"]:
                course_warnings.append(
                    f"File ghi điểm chữ {row['letter_grade']}, "
                    f"hệ thống quy đổi thành {letter}"
                )

            data = ImportCourse(
                course_code=row["course_code"],
                course_name=row["course_name"],
                credits=row["credits"],
                score=row["score"],
            )
            old = current.get(data.course_code)
            if old is None:
                course_status = "new"
            elif _is_same(old, data):
                course_status = "unchanged"
            else:
                course_status = "update"

            terms_by_code.setdefault(data.course_code, set()).add((year, number))
            courses.append(
                PreviewCourse(
                    **data.model_dump(),
                    letter_grade=letter,
                    grade_point=point,
                    status=course_status,
                    old_score=old.score if old else None,
                    warnings=course_warnings,
                )
            )

        if courses:
            found = existing.get((year, number))
            preview_semesters.append(
                PreviewSemester(
                    name=found.name if found else name,
                    year=year,
                    semester_number=number,
                    existing_semester_id=found.id if found else None,
                    max_credits=(
                        found.max_credits if found else MAX_CREDITS_PER_SEMESTER
                    ),
                    courses=courses,
                )
            )

    for semester in preview_semesters:
        for course in semester.courses:
            if len(terms_by_code[course.course_code]) > 1:
                course.warnings.append(
                    "Môn này có ở nhiều học kỳ, GPA tích lũy chỉ tính lần điểm cao nhất"
                )

    return TranscriptPreview(
        student=parsed["student"],
        semesters=preview_semesters,
        skipped=skipped,
        warnings=warnings,
    )


def import_transcript(
    db: Session,
    user_id: int,
    data: TranscriptImport,
) -> TranscriptImportResult:
    """
    Lưu các học kỳ đã xác nhận trong một giao dịch.

    Học kỳ trùng thì gộp: môn trùng mã được ghi đè, môn mới được thêm,
    môn không có trong dữ liệu nhập được giữ nguyên.
    """
    terms = Counter((s.year, s.semester_number) for s in data.semesters)
    if any(count > 1 for count in terms.values()):
        raise ValueError("Dữ liệu nhập có học kỳ bị lặp")
    for item in data.semesters:
        codes = Counter(c.course_code for c in item.courses)
        repeated = [code for code, count in codes.items() if count > 1]
        if repeated:
            raise ValueError(
                f"{_semester_name(item.year, item.semester_number)}: "
                f"môn {repeated[0]} bị lặp"
            )

    existing = _semesters_by_term(get_semesters(db, user_id))
    result = TranscriptImportResult(
        semesters_created=0,
        courses_added=0,
        courses_updated=0,
        courses_unchanged=0,
    )

    for item in data.semesters:
        semester = existing.get((item.year, item.semester_number))
        current = _courses_by_code(semester)
        if semester is None:
            semester = Semester(
                name=_semester_name(item.year, item.semester_number),
                year=item.year,
                semester_number=item.semester_number,
                user_id=user_id,
            )
            db.add(semester)
            result.semesters_created += 1

        for course_data in item.courses:
            letter, point = convert_score_to_letter_and_gpa(course_data.score)
            course = current.get(course_data.course_code)
            if course is None:
                semester.courses.append(
                    Course(
                        **course_data.model_dump(),
                        letter_grade=letter,
                        grade_point=point,
                    )
                )
                result.courses_added += 1
            elif _is_same(course, course_data):
                result.courses_unchanged += 1
            else:
                for field, value in course_data.model_dump().items():
                    setattr(course, field, value)
                course.letter_grade = letter
                course.grade_point = point
                result.courses_updated += 1

    db.commit()
    return result
