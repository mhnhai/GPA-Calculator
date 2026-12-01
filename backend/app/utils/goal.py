"""
Tính toán mục tiêu GPA tốt nghiệp (hàm thuần, không đụng database).

So sánh bằng số nguyên để tránh sai số float:
- điểm hệ 4 nhân 2 ("nửa điểm"): A = 8, B+ = 7, ...
- mục tiêu nhân 100.
"""

from typing import Optional

from app.utils.gpa import calculate_gpa, convert_score_to_letter_and_gpa


def _grade_scale() -> list:
    """Các bậc (điểm chữ, nửa điểm) từ cao xuống, suy ra từ bảng quy đổi."""
    grades = {convert_score_to_letter_and_gpa(i / 10) for i in range(101)}
    return [
        (letter, round(point * 2))
        for letter, point in sorted(grades, key=lambda g: g[1], reverse=True)
    ]


GRADE_SCALE = _grade_scale()
GRADE_HALVES = dict(GRADE_SCALE)
MAX_HALF = GRADE_SCALE[0][1]
# Điểm dự kiến chỉ gồm điểm đạt (không có F).
PASSING_GRADES = [(letter, half) for letter, half in GRADE_SCALE if half > 0]
# Điểm dự kiến khi chưa đặt mục tiêu.
FALLBACK_GRADE = GRADE_SCALE[2][0]
# Chỉ gợi ý cải thiện môn đã đạt có điểm từ D+ trở xuống.
IMPROVABLE_MAX_HALF = GRADE_SCALE[5][1]


def normalize_code(code: str) -> str:
    return "".join(code.split()).upper()


def best_attempts(courses: list, conditional_codes: set) -> list:
    """Bỏ học phần điều kiện; môn trùng mã chỉ giữ lần điểm cao nhất."""
    best = {}
    for course in courses:
        code = normalize_code(course.course_code)
        if code in conditional_codes:
            continue
        current = best.get(code)
        if current is None or course.grade_point > current.grade_point:
            best[code] = course
    return list(best.values())


def _floor_gpa(half_total: int, credits: int) -> float:
    """GPA cắt xuống 2 chữ số, để không hiện đạt mục tiêu khi thực tế còn thiếu."""
    return (half_total * 50 // credits) / 100


def _default_grade(gap: Optional[int], remaining: int) -> str:
    """Bậc thấp nhất mà nếu mọi môn còn lại đều đạt thì đủ mục tiêu."""
    if gap is None or remaining <= 0:
        return FALLBACK_GRADE
    for letter, half in reversed(PASSING_GRADES):
        if half * remaining * 100 >= gap:
            return letter
    return PASSING_GRADES[0][0]


def _suggest_improvements(passed: list, deficit_half: int) -> list:
    """Chọn môn D/D+ cải thiện lên A, ưu tiên mức tăng lớn, đến khi đủ."""
    candidates = []
    for course in passed:
        half = round(course.grade_point * 2)
        if half <= IMPROVABLE_MAX_HALF:
            gain = course.credits * (MAX_HALF - half)
            candidates.append((gain, course))
    candidates.sort(key=lambda c: (-c[0], c[1].course_code))

    chosen = []
    covered = 0
    for gain, course in candidates:
        if covered >= deficit_half:
            break
        chosen.append((gain, course))
        covered += gain
    return chosen


def _course_info(course) -> dict:
    return {
        "course_code": course.course_code,
        "course_name": course.course_name,
        "credits": course.credits,
        "letter_grade": course.letter_grade,
    }


def _remaining_courses(
    passed: list,
    failed: list,
    required: list,
    groups: list,
    planned: dict,
    default_grade: str,
) -> tuple[list, list]:
    """
    Môn còn phải học: môn bắt buộc và môn F, cùng các nhóm tự chọn còn thiếu.

    required: danh sách môn trong CTĐT (course_code, course_name, credits).
    groups: danh sách (tên nhóm, số tín chỉ phải chọn, danh sách môn).
    planned: mã môn → điểm chữ người dùng đã lưu.
    """
    passed_credits = {normalize_code(c.course_code): c.credits for c in passed}
    failed_codes = {normalize_code(c.course_code) for c in failed}

    def entry(course) -> dict:
        code = normalize_code(course.course_code)
        return {
            "course_code": code,
            "course_name": course.course_name,
            "credits": course.credits,
            "letter_grade": planned.get(code, default_grade),
            "saved": code in planned,
            "retake": code in failed_codes,
        }

    remaining = {}
    for course in required:
        code = normalize_code(course.course_code)
        if code not in passed_credits:
            remaining[code] = entry(course)

    elective_codes = set()
    elective_groups = []
    for name, required_credits, courses in groups:
        codes = {normalize_code(c.course_code) for c in courses}
        elective_codes |= codes
        earned = sum(passed_credits.get(code, 0) for code in codes)
        if earned >= required_credits:
            continue
        options = [
            {**entry(c), "selected": normalize_code(c.course_code) in planned}
            for c in sorted(courses, key=lambda c: c.course_code)
            if normalize_code(c.course_code) not in passed_credits
        ]
        elective_groups.append(
            {
                "name": name,
                "required_credits": required_credits,
                "earned_credits": earned,
                "selected_credits": sum(
                    o["credits"] for o in options if o["selected"]
                ),
                "courses": options,
            }
        )

    # Môn F ngoài nhóm tự chọn phải học lại, kể cả khi không có trong CTĐT.
    for course in failed:
        code = normalize_code(course.course_code)
        if code not in remaining and code not in elective_codes:
            remaining[code] = entry(course)

    return sorted(remaining.values(), key=lambda c: c["course_code"]), elective_groups


def analyze_goal(
    courses: list,
    conditional_codes: set,
    target_gpa: Optional[float],
    total_credits: Optional[int],
    required: Optional[list] = None,
    groups: Optional[list] = None,
    planned: Optional[dict] = None,
) -> dict:
    """Phân tích mục tiêu GPA: trạng thái, GPA dự kiến, gợi ý cải thiện."""
    attempts = best_attempts(courses, conditional_codes)
    passed = [c for c in attempts if c.grade_point > 0]
    failed = [c for c in attempts if c.grade_point <= 0]
    current_gpa, earned = calculate_gpa(passed)
    earned_half = sum(c.credits * round(c.grade_point * 2) for c in passed)
    target = None if target_gpa is None else round(target_gpa * 100)

    result = {
        "status": "no_target",
        "earned_credits": earned,
        "remaining_credits": None,
        "current_gpa": current_gpa if earned else None,
        "achieved": None,
        "max_gpa": None,
        "improvements": [],
        "improved_max_gpa": None,
        "improvement_enough": None,
    }

    # Phần còn thiếu, đơn vị: tín chỉ × nửa điểm × 100.
    gap = None
    remaining = 0
    if total_credits is not None:
        remaining = max(total_credits - earned, 0)
        result["remaining_credits"] = remaining
        if target is not None:
            gap = 2 * target * (earned + remaining) - 100 * earned_half

    default_grade = _default_grade(gap, remaining)
    required_list, elective_groups = _remaining_courses(
        passed, failed, required or [], groups or [], planned or {}, default_grade
    )
    chosen_courses = required_list + [
        c for group in elective_groups for c in group["courses"] if c["selected"]
    ]
    planned_credits = sum(c["credits"] for c in chosen_courses)
    planned_half = sum(
        c["credits"] * GRADE_HALVES[c["letter_grade"]] for c in chosen_courses
    )
    projected_credits = earned + planned_credits
    projected_half = earned_half + planned_half

    result.update(
        {
            "grade_options": [
                {"letter": letter, "point": half / 2}
                for letter, half in PASSING_GRADES
            ],
            "default_grade": default_grade,
            "remaining_courses": required_list,
            "elective_groups": elective_groups,
            "planned_credits": planned_credits,
            "projected_gpa": (
                _floor_gpa(projected_half, projected_credits)
                if projected_credits
                else None
            ),
            "projected_achieved": (
                projected_half * 50 >= target * projected_credits
                if target is not None and projected_credits
                else None
            ),
        }
    )

    if target is None:
        return result
    if total_credits is None:
        result["status"] = "missing_total"
        return result

    graduation_credits = earned + remaining
    max_total = earned_half + remaining * MAX_HALF
    result["max_gpa"] = _floor_gpa(max_total, graduation_credits)

    if remaining == 0:
        result["status"] = "completed"
        result["achieved"] = gap <= 0
    else:
        reachable = gap <= remaining * MAX_HALF * 100
        result["status"] = "reachable" if reachable else "unreachable"

    if result["status"] == "unreachable" or result["achieved"] is False:
        # Làm tròn lên số nguyên.
        deficit = -(-(2 * target * graduation_credits - 100 * max_total) // 100)
        chosen = _suggest_improvements(passed, deficit)
        improved = sum(gain for gain, _ in chosen)
        result["improvements"] = [_course_info(c) for _, c in chosen]
        if chosen:
            result["improved_max_gpa"] = _floor_gpa(
                max_total + improved, graduation_credits
            )
        result["improvement_enough"] = improved >= deficit

    return result
