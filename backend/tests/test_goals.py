"""Kiểm tra mục tiêu GPA tốt nghiệp."""

from types import SimpleNamespace

import pytest

from app.core.security import create_access_token, get_password_hash
from app.models.catalog import CourseCatalog
from app.models.course import Course
from app.models.major import Major
from app.models.semester import Semester
from app.models.user import User
from app.seed.academic import seed_academic_structure
from app.seed.catalog import seed_catalog
from app.seed.curriculum_data import CURRICULA, GROUP_REQUIREMENTS
from app.utils.goal import analyze_goal
from app.utils.gpa import convert_score_to_letter_and_gpa

URL = "/api/goals/me"


def _headers(user):
    token = create_access_token({"sub": user.username})
    return {"Authorization": f"Bearer {token}"}


def _course(code, credits, score):
    letter, point = convert_score_to_letter_and_gpa(score)
    return SimpleNamespace(
        course_code=code,
        course_name=f"Môn {code}",
        credits=credits,
        score=score,
        letter_grade=letter,
        grade_point=point,
    )


def _add_courses(db, user, courses):
    semester = Semester(name="HK1", year=2025, semester_number=1, user_id=user.id)
    db.add(semester)
    db.flush()
    for course in courses:
        db.add(Course(semester_id=semester.id, **vars(course)))
    db.commit()


def _other_user(db):
    user = User(
        email="other@example.com",
        username="other",
        hashed_password=get_password_hash("password123"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.mark.parametrize("method", ["get", "put", "delete"])
def test_requires_token(client, method):
    assert getattr(client, method)(URL).status_code == 401


def test_save_read_delete(client, db, test_user):
    _add_courses(db, test_user, [_course("AA001", 3, 8.5)])
    headers = _headers(test_user)

    response = client.get(URL, headers=headers)
    assert response.status_code == 200
    assert response.json()["status"] == "no_target"

    response = client.put(
        URL, headers=headers, json={"target_gpa": 3.6, "total_credits": 15}
    )
    assert response.status_code == 200
    data = client.get(URL, headers=headers).json()
    assert data["target_gpa"] == 3.6
    assert data["total_credits"] == data["custom_total_credits"] == 15
    assert data["status"] == "reachable"
    assert data["earned_credits"] == 3
    assert data["remaining_credits"] == 12
    assert data["current_gpa"] == 3.5
    # Cần 3.625 trên phần còn lại nên điểm gợi ý là A
    assert data["default_grade"] == "A"

    assert client.delete(URL, headers=headers).status_code == 204
    data = client.get(URL, headers=headers).json()
    assert data["target_gpa"] is None
    assert data["custom_total_credits"] is None


def test_isolated_between_users(client, db, test_user):
    other = _other_user(db)
    _add_courses(db, test_user, [_course("AA001", 3, 9.0)])
    client.put(
        URL,
        headers=_headers(test_user),
        json={"target_gpa": 3.2, "total_credits": 30},
    )

    data = client.get(URL, headers=_headers(other)).json()
    assert data["target_gpa"] is None
    assert data["earned_credits"] == 0
    assert data["current_gpa"] is None

    assert client.delete(URL, headers=_headers(other)).status_code == 204
    assert client.get(URL, headers=_headers(test_user)).json()["target_gpa"] == 3.2


@pytest.mark.parametrize(
    "payload",
    [
        {"target_gpa": 0},
        {"target_gpa": 4.01},
        {"target_gpa": 3, "total_credits": 0},
        {},
    ],
)
def test_invalid_input(client, test_user, payload):
    response = client.put(URL, headers=_headers(test_user), json=payload)
    assert response.status_code == 422


def test_total_below_earned(client, db, test_user):
    _add_courses(db, test_user, [_course("AA001", 3, 9.0)])
    headers = _headers(test_user)
    response = client.put(
        URL, headers=headers, json={"target_gpa": 3, "total_credits": 2}
    )
    assert response.status_code == 400
    assert "3 tín chỉ" in response.json()["detail"]
    assert client.get(URL, headers=headers).json()["target_gpa"] is None


def test_missing_total_without_major(client, test_user):
    headers = _headers(test_user)
    data = client.put(URL, headers=headers, json={"target_gpa": 3}).json()
    assert data["status"] == "missing_total"
    assert data["default_total_credits"] is None


def test_best_attempt_failed_and_conditional():
    courses = [
        _course("AA001", 3, 5.0),  # học lại, bị thay bằng lần sau
        _course(" aa001", 3, 9.0),
        _course("BB002", 2, 3.0),  # F
        _course("QP010E", 4, 9.0),  # điều kiện
    ]
    result = analyze_goal(courses, {"QP010E"}, 3.0, 20)
    assert result["earned_credits"] == 3
    assert result["current_gpa"] == 4.0
    assert result["remaining_credits"] == 17
    [retake] = result["remaining_courses"]
    assert retake["course_code"] == "BB002" and retake["retake"] is True


def _catalog(code, credits):
    return SimpleNamespace(course_code=code, course_name=f"Môn {code}", credits=credits)


def test_exact_boundary():
    # 3.2 × 10 = 32; đã có 4.0 × 5 = 20, cần đúng 12 điểm trên 5 tín chỉ (2.4)
    courses = [_course("AA001", 5, 9.0)]
    required = [_catalog("BB002", 3), _catalog("CC003", 2)]
    result = analyze_goal(courses, set(), 3.2, 10, required)
    assert result["default_grade"] == "C+"
    assert result["projected_gpa"] == 3.25
    assert result["projected_achieved"] is True

    planned = {"BB002": "B", "CC003": "D+"}  # 9 + 3 = đúng 12 điểm
    result = analyze_goal(courses, set(), 3.2, 10, required, planned=planned)
    assert result["projected_gpa"] == 3.2
    assert result["projected_achieved"] is True

    planned = {"BB002": "C+", "CC003": "C"}  # 11.5 điểm
    result = analyze_goal(courses, set(), 3.2, 10, required, planned=planned)
    assert result["projected_gpa"] == 3.15
    assert result["projected_achieved"] is False
    # Đổi một môn không làm đổi điểm các môn khác
    assert [c["letter_grade"] for c in result["remaining_courses"]] == ["C+", "C"]


def test_default_grade_without_target():
    result = analyze_goal([], set(), None, 10, [_catalog("BB002", 3)])
    assert result["default_grade"] == "B"
    assert result["projected_gpa"] == 3.0
    assert result["projected_achieved"] is None


def test_elective_groups():
    group = ("Tự chọn", 4, [_catalog("EE001", 2), _catalog("EE002", 2), _catalog("EE003", 2)])
    courses = [_course("EE001", 2, 9.0)]
    result = analyze_goal(courses, set(), 3.0, 10, groups=[group])
    [data] = result["elective_groups"]
    assert (data["earned_credits"], data["selected_credits"]) == (2, 0)
    assert [c["course_code"] for c in data["courses"]] == ["EE002", "EE003"]
    assert result["planned_credits"] == 0

    result = analyze_goal(courses, set(), 3.0, 10, groups=[group], planned={"EE003": "C"})
    assert result["elective_groups"][0]["selected_credits"] == 2
    assert result["planned_credits"] == 2
    assert result["projected_gpa"] == 3.0

    # Đủ định mức thì nhóm không còn hiện
    courses.append(_course("EE002", 2, 8.0))
    assert analyze_goal(courses, set(), 3.0, 10, groups=[group])["elective_groups"] == []


def _seed_major(db, user, code="CHEM"):
    seed_catalog(db)
    seed_academic_structure(db)
    user.major_id = db.query(Major).filter(Major.code == code).one().id
    db.commit()


def test_planned_course_flow(client, db, test_user):
    _seed_major(db, test_user)
    headers = _headers(test_user)
    client.put(URL, headers=headers, json={"target_gpa": 3.2})

    data = client.get(URL, headers=headers).json()
    codes = [c["course_code"] for c in data["remaining_courses"]]
    assert codes and "QP010E" not in codes and "CT003" not in codes
    names = [g["name"] for g in data["elective_groups"]]
    assert "Giáo dục thể chất" not in names and "Ngoại ngữ" not in names
    # Môn bắt buộc cộng định mức tự chọn bằng tổng tín chỉ tính GPA
    listed = sum(c["credits"] for c in data["remaining_courses"])
    elective = sum(g["required_credits"] for g in data["elective_groups"])
    assert listed + elective == data["default_total_credits"]

    required = codes[0]
    option = data["elective_groups"][0]["courses"][0]["course_code"]
    for code, grade in ((required, "C"), (option, "B+")):
        response = client.put(
            f"{URL}/courses/{code}", headers=headers, json={"letter_grade": grade}
        )
        assert response.status_code == 200
    data = client.get(URL, headers=headers).json()
    assert data["remaining_courses"][0]["letter_grade"] == "C"
    assert data["remaining_courses"][0]["saved"] is True
    assert data["elective_groups"][0]["selected_credits"] > 0
    assert data["target_gpa"] == 3.2

    # Người dùng khác không thấy và không xóa được
    other = _other_user(db)
    _seed_other = db.get(User, other.id)
    _seed_other.major_id = test_user.major_id
    db.commit()
    other_data = client.get(URL, headers=_headers(other)).json()
    assert other_data["remaining_courses"][0]["saved"] is False
    url = f"{URL}/courses/{option}"
    assert client.delete(url, headers=_headers(other)).status_code == 404

    assert client.delete(url, headers=headers).status_code == 204
    assert client.delete(url, headers=headers).status_code == 404
    data = client.get(URL, headers=headers).json()
    assert data["elective_groups"][0]["selected_credits"] == 0


def test_planned_course_errors(client, db, test_user):
    _seed_major(db, test_user)
    headers = _headers(test_user)
    code = client.get(URL, headers=headers).json()["remaining_courses"][0]["course_code"]
    url = f"{URL}/courses/{code}"

    assert client.put(url, json={"letter_grade": "A"}).status_code == 401
    assert client.delete(url).status_code == 401
    for grade in ("F", "Z"):
        response = client.put(url, headers=headers, json={"letter_grade": grade})
        assert response.status_code == 400
    response = client.put(
        f"{URL}/courses/XX999", headers=headers, json={"letter_grade": "A"}
    )
    assert response.status_code == 404


def test_unreachable_with_improvements():
    courses = [
        _course("AA001", 3, 4.0),  # D, tăng được 9 điểm
        _course("BB002", 2, 5.0),  # D+, tăng được 5 điểm
        _course("CC003", 3, 6.0),  # C, tăng được 6 điểm
    ]
    # Tối đa: (3 + 3 + 6 + 4 × 4) / 12 = 2.33
    result = analyze_goal(courses, set(), 3.0, 12)
    assert result["status"] == "unreachable"
    assert result["max_gpa"] == 2.33
    assert [c["course_code"] for c in result["improvements"]] == ["AA001"]
    assert result["improved_max_gpa"] == 3.08

    result = analyze_goal(courses, set(), 3.9, 12)
    assert [c["course_code"] for c in result["improvements"]] == [
        "AA001",
        "CC003",
        "BB002",
    ]
    assert result["improved_max_gpa"] == 4.0


def test_improvements_include_b_plus_but_not_a():
    courses = [
        _course("AA001", 3, 9.0),  # A, không gợi ý
        _course("BB002", 3, 8.0),  # B+
    ]
    result = analyze_goal(courses, set(), 4.0, 6)
    assert [c["course_code"] for c in result["improvements"]] == ["BB002"]
    assert result["improved_max_gpa"] == 4.0


@pytest.mark.parametrize("target,achieved", [(3.5, True), (3.6, False)])
def test_completed(target, achieved):
    result = analyze_goal([_course("AA001", 3, 8.5)], set(), target, 3)
    assert result["status"] == "completed"
    assert result["achieved"] is achieved
    assert result["remaining_credits"] == 0


@pytest.mark.parametrize("code", ["LAW", "LAW_ADMIN", "CHEM", "MATH"])
def test_default_total_excludes_conditional(client, db, test_user, code):
    seed_catalog(db)
    seed_academic_structure(db)
    test_user.major_id = db.query(Major).filter(Major.code == code).one().id
    db.commit()

    parents = ["LAW_COMMON", "COMMON"] if code.startswith("LAW") else ["COMMON"]
    required = [
        c for tier in [code, *parents] for c in CURRICULA[tier]["required"]
    ]
    conditional = (
        db.query(CourseCatalog)
        .filter(
            CourseCatalog.course_code.in_(required),
            CourseCatalog.is_conditional == True,  # noqa: E712
        )
        .all()
    )
    requirements = GROUP_REQUIREMENTS[code]
    expected = (
        141
        - sum(c.credits for c in conditional)
        - requirements["GDTC"]
        - requirements["NGOAI_NGU"]
    )

    data = client.get(URL, headers=_headers(test_user)).json()
    assert data["default_total_credits"] == data["total_credits"] == expected
    assert 0 < expected < 141
