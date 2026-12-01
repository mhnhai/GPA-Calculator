"""Test nhập bảng điểm. Dữ liệu mô phỏng, không dùng bảng điểm của người thật."""

import io

import pytest
from PIL import Image

from app.core.security import create_access_token, get_password_hash
from app.models.course import Course
from app.models.major import Major
from app.models.semester import Semester
from app.models.user import User
from app.utils.transcript import TranscriptError, check_major, parse_pages

PREVIEW_URL = "/api/transcripts/preview"
IMPORT_URL = "/api/transcripts/import"


@pytest.fixture()
def test_user(db, test_user):
    """Người dùng test thuộc đúng ngành của bảng điểm mô phỏng."""
    test_user.major = Major(name="Luật tư pháp", code="LAW")
    db.commit()
    return test_user


def _headers(user):
    token = create_access_token({"sub": user.username})
    return {"Authorization": f"Bearer {token}"}


def _line(top, *segments):
    """Tạo các từ của một dòng; mỗi đoạn là (x bắt đầu, chuỗi)."""
    words = []
    for x, text in segments:
        for word in text.split():
            words.append({"text": word, "top": top, "x0": x, "x1": x + 4 * len(word)})
            x += 4 * len(word) + 3
    return words


def _row(top, code, name, tail):
    segments = [(37, code)]
    if name:
        segments.append((88, name))
    segments.append((293, tail))
    return _line(top, *segments)


def _pages():
    page_1 = [
        *_line(20, (37, "Họ Và Tên Nguyễn Văn A - Mã Số: B0000000")),
        *_line(40, (37, "Ngành Luật (XX0000A1)")),
        *_line(60, (37, "Chuyên ngành Luật tư pháp")),
        *_line(100, (37, "Học Kỳ 1 - Năm Học 24-25 (XX0000A1)")),
        *_row(130, "XH023", "Anh văn căn bản 1 (*)", "4 -2.0 Miễn M *(BL)"),
        *_row(146, "KL101", "Lý luận 1", "D01 2 6.2 6.2 C *"),
        *_row(162, "TC011", "Cầu lông 1 (*)", "08 1 8.8 8.8 B+ *"),
        *_row(178, "SHCVHT", "Sinh hoạt lớp", "D16 0"),
        # Tên xuống dòng: hai phần nằm trên và dưới dòng điểm
        *_line(194, (88, "Pháp luật về hôn nhân và")),
        *_row(201, "KL207", "", "01 3 7.0 9.0 A *"),
        *_line(208, (88, "gia đình")),
        *_row(225, "KL999", "Môn chưa có điểm", "02 2 *"),
        *_line(245, (37, "Tổng Số Tín Chỉ Đăng Ký 8")),
        *_line(262, (208, "8 Điểm T.Bình chung học kỳ (hệ 4) 3.50")),
        *_line(300, (37, "Học Kỳ 3 - Năm Học 24-25 (XX0000A1)")),
    ]
    # Bảng tiếp tục sang trang sau
    page_2 = [
        *_line(20, (37, "Họ Và Tên Nguyễn Văn A - Mã Số: B0000000")),
        *_row(60, "KL101", "Lý luận 1", "02 2 8.0 8.0 B+ *"),
        *_line(80, (37, "Tổng Số Tín Chỉ Đăng Ký 5")),
    ]
    return [page_1, page_2]


def _payload(score=8.0, year=2024, number=1):
    return {
        "semesters": [
            {
                "year": year,
                "semester_number": number,
                "courses": [
                    {
                        "course_code": "KL101",
                        "course_name": "Lý luận 1",
                        "credits": 2,
                        "score": score,
                    }
                ],
            }
        ]
    }


@pytest.fixture()
def fake_pdf(monkeypatch):
    monkeypatch.setattr("app.utils.transcript.extract_pages", lambda content: _pages())


def _upload(client, user, content=b"%PDF-fake"):
    return client.post(
        PREVIEW_URL,
        files={"file": ("bangdiem.pdf", content, "application/pdf")},
        headers=_headers(user) if user else {},
    )


def test_parse_pages():
    parsed = parse_pages(_pages())
    assert parsed["student"]["student_code"] == "B0000000"
    assert parsed["student"]["specialization"] == "Luật tư pháp"

    first, second = parsed["semesters"]
    assert (first["year"], first["semester_number"]) == (2024, 1)
    rows = {r["course_code"]: r for r in first["rows"]}
    assert rows["XH023"]["exempt"] and rows["XH023"]["credits"] == 4
    assert rows["TC011"]["conditional"]
    assert rows["KL207"]["course_name"] == "Pháp luật về hôn nhân và gia đình"
    # Lấy cột tổng hợp, không lấy điểm thi
    assert rows["KL207"]["score"] == 9.0
    assert rows["KL999"]["score"] is None and rows["KL999"]["credits"] == 2
    assert [r["course_code"] for r in second["rows"]] == ["KL101"]


def test_preview(client, db, test_user, fake_pdf):
    response = _upload(client, test_user)
    assert response.status_code == 200
    body = response.json()

    first, second = body["semesters"]
    assert first["name"] == "HK1 - Năm học 2024 - 2025"
    assert first["max_credits"] == 20
    assert [c["course_code"] for c in first["courses"]] == ["KL101", "KL207"]
    assert all(c["status"] == "new" for c in first["courses"])
    # KL101 học ở hai kỳ
    assert second["courses"][0]["warnings"]
    assert {s["course_code"] for s in body["skipped"]} == {
        "XH023",
        "TC011",
        "SHCVHT",
        "KL999",
    }
    # Học kỳ 3 ghi 5 tín chỉ đăng ký nhưng chỉ đọc được 2
    assert len(body["warnings"]) == 1
    assert db.query(Semester).count() == 0


def test_import_creates_and_merges(client, db, test_user):
    semester = Semester(
        name="Kỳ đầu", year=2024, semester_number=1, user_id=test_user.id
    )
    semester.courses = [
        Course(
            course_code=code,
            course_name="Lý luận 1",
            credits=2,
            score=5.0,
            letter_grade="D+",
            grade_point=1.5,
        )
        for code in ("KL101", "TAY01")
    ]
    db.add(semester)
    db.commit()

    payload = _payload(score=9.2)
    payload["semesters"] += _payload(year=2025)["semesters"]
    response = client.post(IMPORT_URL, json=payload, headers=_headers(test_user))

    assert response.status_code == 200
    assert response.json() == {
        "semesters_created": 1,
        "courses_added": 1,
        "courses_updated": 1,
        "courses_unchanged": 0,
    }
    db.expire_all()
    scores = {c.course_code: (c.score, c.letter_grade) for c in semester.courses}
    assert scores == {"KL101": (9.2, "A"), "TAY01": (5.0, "D+")}
    assert semester.name == "Kỳ đầu"
    new = db.query(Semester).filter(Semester.year == 2025).one()
    assert new.max_credits == 20

    # Nhập lại không tạo trùng
    again = client.post(IMPORT_URL, json=payload, headers=_headers(test_user))
    assert again.json()["courses_unchanged"] == 2
    assert db.query(Course).count() == 3


def test_other_user_data_is_untouched(client, db, test_user):
    client.post(IMPORT_URL, json=_payload(score=5.0), headers=_headers(test_user))
    other = User(
        email="other@example.com",
        username="other",
        hashed_password=get_password_hash("password123"),
    )
    db.add(other)
    db.commit()

    response = client.post(IMPORT_URL, json=_payload(), headers=_headers(other))

    assert response.json()["semesters_created"] == 1
    mine = db.query(Semester).filter(Semester.user_id == test_user.id).one()
    assert mine.courses[0].score == 5.0


def test_requires_token(client):
    assert _upload(client, None).status_code == 401
    assert client.post(IMPORT_URL, json=_payload()).status_code == 401


@pytest.mark.parametrize(
    "content, message",
    [
        (b"hello", "không phải là PDF"),
        (b"%PDF-broken", "Không đọc được"),
        (b"%PDF" + b"0" * (5 * 1024 * 1024), "5 MB"),
    ],
)
def test_preview_rejects_bad_file(client, test_user, content, message):
    response = _upload(client, test_user, content)
    assert response.status_code == 400
    assert message in response.json()["detail"]


def test_import_rejects_duplicates(client, db, test_user):
    payload = _payload()
    payload["semesters"] *= 2
    response = client.post(IMPORT_URL, json=payload, headers=_headers(test_user))
    assert response.status_code == 400
    assert db.query(Semester).count() == 0


def test_import_rejects_invalid_score(client, test_user):
    response = client.post(
        IMPORT_URL, json=_payload(score=11), headers=_headers(test_user)
    )
    assert response.status_code == 422


def test_preview_rejects_pdf_without_text(client, test_user):
    buffer = io.BytesIO()
    Image.new("RGB", (100, 100), "white").save(buffer, "PDF")
    response = _upload(client, test_user, buffer.getvalue())
    assert response.status_code == 400
    assert "Lưu dưới dạng PDF" in response.json()["detail"]


@pytest.mark.parametrize(
    "major_name, message",
    [
        ("Luật hành chính", "không khớp ngành Luật hành chính"),
        ("Hóa học", "Bảng điểm thuộc ngành Luật tư pháp"),
        (None, "chưa được gán ngành"),
    ],
)
def test_preview_rejects_other_major(
    client, db, test_user, fake_pdf, major_name, message
):
    test_user.major = Major(name=major_name) if major_name else None
    db.commit()

    response = _upload(client, test_user)

    assert response.status_code == 400
    assert message in response.json()["detail"]


@pytest.mark.parametrize(
    "major, specialization, user_major",
    [
        ("Hóa học (XX0000A1)", None, "Hóa học"),
        ("Hoá  Học (XX0000A1)", None, "Hóa học"),
        ("Toán ứng dụng (XX0000A1)", "Chuyên ngành khác", "Toán ứng dụng"),
        ("Luật (XX0000A1)", "Luật hành chính", "Luật hành chính"),
    ],
)
def test_check_major_accepts(major, specialization, user_major):
    check_major({"major": major, "specialization": specialization}, user_major)


def test_check_major_rejects_file_without_major():
    with pytest.raises(TranscriptError, match="Không đọc được tên ngành"):
        check_major({"major": None, "specialization": None}, "Hóa học")
