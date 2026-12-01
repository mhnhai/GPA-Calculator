"""
Đọc bảng điểm PDF của Trường Đại học Cần Thơ (mẫu D5050A0).

Chỉ đọc được PDF có lớp chữ ("Lưu dưới dạng PDF" của trình duyệt).
Tên học phần dài bị xuống dòng, nằm trên và dưới dòng chứa điểm, nên phải
ghép theo vị trí của từng từ.
"""

import io
import re
import unicodedata

import pdfplumber

MAX_PAGES = 30
# Khoảng cách dọc tối đa (pt) giữa dòng điểm và phần tên bị xuống dòng
MAX_WRAP_DISTANCE = 15.0
# Hai từ lệch nhau không quá mức này (pt) thì thuộc cùng một dòng
LINE_TOLERANCE = 2.0
# Phần tên xuống dòng phải thụt vào so với cột mã học phần ít nhất mức này (pt)
NAME_INDENT = 20.0

ADVISOR_CODE = "SHCVHT"

SEMESTER_RE = re.compile(
    r"Học\s+Kỳ\s+([123])\s*-\s*Năm\s+Học\s+(\d{2})\s*-\s*(\d{2})", re.IGNORECASE
)
CODE_RE = re.compile(r"^(?:[A-Z]{2,4}\d{3}[A-Z]?|SHCVHT)$")
GRADED_RE = re.compile(
    r"^(?P<name>.*?)\s*(?<!\S)(?P<group>[A-Z]?\d{1,3})\s+(?P<credits>\d{1,2})"
    r"\s+\d{1,2}\.\d(?:\s+\d{1,2}\.\d)?"
    r"\s+(?P<score>\d{1,2}\.\d)\s+(?P<letter>A|B\+|B|C\+|C|D\+|D|F)"
    r"(?:\s+\*)?$"
)
EXEMPT_RE = re.compile(
    r"^(?P<name>.*?)\s+(?P<credits>\d{1,2})\s+(?:-\d+(?:\.\d+)?\s+)?"
    r"Miễn\s+M(?:\s+\*.*)?$"
)
# Dòng chưa có điểm hoặc có kết quả khác (I, W...): cố lấy tên và số tín chỉ
OTHER_RE = re.compile(
    r"^(?P<name>.*?)\s*(?<!\S)(?P<group>[A-Z]?\d{1,3})\s+(?P<credits>\d{1,2})"
    r"(?!\S).*$"
)


class TranscriptError(ValueError):
    """File bảng điểm không đọc được"""


def extract_pages(content: bytes) -> list[list[dict]]:
    """Lấy danh sách từ (kèm tọa độ) của từng trang PDF."""
    if not content.startswith(b"%PDF"):
        raise TranscriptError("File không phải là PDF")
    try:
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            if len(pdf.pages) > MAX_PAGES:
                raise TranscriptError(f"File PDF dài quá {MAX_PAGES} trang")
            pages = [page.extract_words() for page in pdf.pages]
    except TranscriptError:
        raise
    except Exception as exc:  # pdfminer ném nhiều loại lỗi khác nhau
        raise TranscriptError("Không đọc được file PDF") from exc

    if not any(pages):
        raise TranscriptError(
            "File PDF không có chữ để đọc. Hãy mở trang bảng điểm, nhấn Ctrl+P "
            "và chọn 'Lưu dưới dạng PDF' (không chọn 'Microsoft Print to PDF')"
        )
    return pages


def _group_lines(words: list[dict]) -> list[dict]:
    lines: list[dict] = []
    for word in sorted(words, key=lambda w: (w["top"], w["x0"])):
        if lines and abs(word["top"] - lines[-1]["top"]) <= LINE_TOLERANCE:
            lines[-1]["words"].append(word)
        else:
            lines.append({"top": word["top"], "words": [word]})

    for line in lines:
        line["words"].sort(key=lambda w: w["x0"])
        line["text"] = unicodedata.normalize(
            "NFC", " ".join(w["text"] for w in line["words"])
        )
    return lines


def _parse_row(line: dict) -> dict:
    code = line["words"][0]["text"]
    rest = line["text"][len(code):].strip()
    row = {
        "course_code": code,
        "name_parts": [],
        "credits": None,
        "score": None,
        "letter_grade": None,
        "exempt": False,
        "top": line["top"],
        "x0": line["words"][0]["x0"],
        # Mép phải của cột tên: vị trí từ đầu tiên không thuộc tên
        "name_right": None,
    }

    match = GRADED_RE.match(rest)
    if match:
        row["score"] = float(match["score"])
        row["letter_grade"] = match["letter"]
    else:
        match = EXEMPT_RE.match(rest)
        if match:
            row["exempt"] = True
        else:
            match = OTHER_RE.match(rest)

    if match:
        name = match["name"].strip()
        row["credits"] = int(match["credits"])
        name_word_count = 1 + len(name.split())
        if name_word_count < len(line["words"]):
            row["name_right"] = line["words"][name_word_count]["x0"]
    else:
        name = rest
    if name:
        row["name_parts"].append((line["top"], name))
    return row


def _attach_wrapped_names(rows: list[dict], others: list[dict]) -> None:
    """Gắn các dòng chỉ chứa phần tên vào dòng học phần gần nhất."""
    for line in others:
        if not rows:
            return
        row = min(rows, key=lambda r: abs(r["top"] - line["top"]))
        if abs(row["top"] - line["top"]) > MAX_WRAP_DISTANCE:
            continue
        if line["words"][0]["x0"] < row["x0"] + NAME_INDENT:
            continue
        if row["name_right"] and line["words"][-1]["x1"] > row["name_right"]:
            continue
        row["name_parts"].append((line["top"], line["text"]))


def parse_pages(pages: list[list[dict]]) -> dict:
    """
    Phân tích bảng điểm thành thông tin sinh viên và danh sách học kỳ.

    Trả về mọi dòng học phần (kể cả môn sẽ bị bỏ qua khi nhập).
    """
    student = {
        "full_name": None,
        "student_code": None,
        "major": None,
        "specialization": None,
    }
    semesters: list[dict] = []
    current = None

    for words in pages:
        lines = _group_lines(words)
        page_rows: list[dict] = []
        others: list[dict] = []

        for line in lines:
            text = line["text"]
            header = SEMESTER_RE.search(text)
            if header:
                current = {
                    "year": 2000 + int(header[2]),
                    "semester_number": int(header[1]),
                    "registered_credits": None,
                    "rows": [],
                }
                semesters.append(current)
                continue

            if current is None:
                name = re.search(r"Họ Và Tên\s+(.+?)\s*-\s*Mã Số:\s*(\S+)", text)
                if name:
                    student["full_name"], student["student_code"] = name[1], name[2]
                elif text.startswith("Chuyên ngành "):
                    student["specialization"] = text[len("Chuyên ngành "):]
                elif text.startswith("Ngành "):
                    student["major"] = text[len("Ngành "):]
                continue

            if CODE_RE.match(line["words"][0]["text"]):
                row = _parse_row(line)
                current["rows"].append(row)
                page_rows.append(row)
                continue

            registered = re.match(r"Tổng Số Tín Chỉ Đăng Ký\s+(\d+)", text)
            if registered:
                current["registered_credits"] = int(registered[1])
                continue

            others.append(line)

        _attach_wrapped_names(page_rows, others)

    if not semesters:
        raise TranscriptError(
            "Không tìm thấy học kỳ nào. Hãy kiểm tra đúng file bảng điểm "
            "của Trường Đại học Cần Thơ"
        )

    for semester in semesters:
        for row in semester["rows"]:
            name = " ".join(part for _, part in sorted(row.pop("name_parts")))
            row["course_name"] = name.strip()
            row["conditional"] = "(*)" in name
            for key in ("top", "x0", "name_right"):
                row.pop(key)

    return {"student": student, "semesters": semesters}


def _major_key(name: str) -> str:
    """
    Khóa so sánh tên ngành: bỏ mã trong ngoặc, không phân biệt hoa thường,
    khoảng trắng và vị trí đặt dấu (Hóa / Hoá).
    """
    text = unicodedata.normalize("NFD", re.sub(r"\([^)]*\)", " ", name).casefold())
    words = []
    for word in text.split():
        letters = "".join(c for c in word if not unicodedata.combining(c))
        marks = "".join(sorted(c for c in word if unicodedata.combining(c)))
        words.append(letters + marks)
    return " ".join(words)


def check_major(student: dict, major_name: str | None) -> None:
    """
    Chỉ cho nhập bảng điểm đúng ngành của tài khoản.

    Ngành của tài khoản phải trùng dòng "Ngành" hoặc "Chuyên ngành" trong file
    (hai ngành Luật chỉ khác nhau ở dòng "Chuyên ngành").
    """
    if not major_name:
        raise TranscriptError(
            "Tài khoản chưa được gán ngành nên không thể nhập bảng điểm"
        )
    found = [
        value for value in (student["specialization"], student["major"]) if value
    ]
    if not found:
        raise TranscriptError(
            "Không đọc được tên ngành trong file bảng điểm nên không thể đối chiếu"
        )
    if _major_key(major_name) not in {_major_key(value) for value in found}:
        file_major = re.sub(r"\s*\([^)]*\)", "", found[0]).strip()
        raise TranscriptError(
            f"Bảng điểm thuộc ngành {file_major}, không khớp ngành {major_name} "
            "của tài khoản"
        )


def parse_transcript(content: bytes) -> dict:
    """Đọc file PDF bảng điểm."""
    return parse_pages(extract_pages(content))
