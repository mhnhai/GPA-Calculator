"""Seed khóa học, ngành học (gắn theo khóa), nhóm học phần và CTĐT.

Quy tắc:
- Ngành riêng gắn 1 khóa: K50 → Luật tư pháp / Luật hành chính; K51 → Hóa học;
  K52 → Toán ứng dụng
- Môn chung nằm ở nhóm cha (cohort_id = NULL), ngành con kế thừa qua parent_id
- CTĐT của các ngành khai báo trong curriculum_data được đồng bộ mỗi lần chạy:
  thêm mục thiếu, sửa mục sai và xóa mục thừa
"""

from sqlalchemy.orm import Session

from app.models.catalog import CourseCatalog
from app.models.cohort import Cohort
from app.models.course_group import CourseGroup, MajorGroupRequirement
from app.models.curriculum import CurriculumItem
from app.models.major import Major
from app.seed.curriculum_data import COURSE_GROUPS, CURRICULA, GROUP_REQUIREMENTS

DEFAULT_COHORTS = [
    ("K48", "Khóa 48"),
    ("K49", "Khóa 49"),
    ("K50", "Khóa 50"),
    ("K51", "Khóa 51"),
    ("K52", "Khóa 52"),
]

# (code, name, major_type, description, cohort_code, parent_code, required_credits)
# Nhóm cha phải đứng trước ngành con.
DEFAULT_MAJORS = [
    ("COMMON", "Môn học chung", "common", "Môn chung cả 4 ngành", None, None, None),
    (
        "LAW_COMMON", "Môn chung ngành Luật", "common",
        "Môn chung 2 chuyên ngành Luật", None, "COMMON", None,
    ),
    (
        "LAW", "Luật tư pháp", "specific",
        "Ngành Luật tư pháp — chỉ K50", "K50", "LAW_COMMON", 141,
    ),
    (
        "LAW_ADMIN", "Luật hành chính", "specific",
        "Ngành Luật hành chính — chỉ K50", "K50", "LAW_COMMON", 141,
    ),
    ("CHEM", "Hóa học", "specific", "Ngành Hóa học — chỉ K51", "K51", "COMMON", 141),
    (
        "MATH", "Toán ứng dụng", "specific",
        "Ngành Toán ứng dụng — chỉ K52", "K52", "COMMON", 141,
    ),
]


def seed_cohorts(db: Session) -> int:
    added = 0
    for code, name in DEFAULT_COHORTS:
        existing = db.query(Cohort).filter(Cohort.code == code).first()
        if existing:
            continue
        db.add(Cohort(code=code, name=name, is_active=True))
        added += 1
    if added:
        db.commit()
    return added


def _find_major(db: Session, code: str, name: str) -> Major | None:
    major = (
        db.query(Major).filter(Major.code == code).first()
        or db.query(Major).filter(Major.name == name).first()
    )
    if not major and code == "LAW":
        # Tên cũ của ngành Luật tư pháp
        major = db.query(Major).filter(Major.name == "Luật").first()
    return major


def seed_majors(db: Session) -> int:
    added = 0
    for (
        code, name, major_type, description,
        cohort_code, parent_code, required_credits,
    ) in DEFAULT_MAJORS:
        cohort_id = None
        if cohort_code:
            cohort = db.query(Cohort).filter(Cohort.code == cohort_code).first()
            if not cohort:
                print(f"⚠️  Chưa có cohort {cohort_code}, bỏ qua ngành {code}")
                continue
            cohort_id = cohort.id

        parent_id = None
        if parent_code:
            parent = db.query(Major).filter(Major.code == parent_code).first()
            parent_id = parent.id if parent else None

        major = _find_major(db, code, name)
        if not major:
            major = Major(is_active=True)
            db.add(major)
            added += 1

        major.code = code
        major.name = name
        major.major_type = major_type
        major.description = description
        major.cohort_id = cohort_id
        major.parent_id = parent_id
        major.required_credits = required_credits
        db.commit()

    return added


def seed_course_groups(db: Session) -> int:
    added = 0
    for code, name, sort_order in COURSE_GROUPS:
        group = db.query(CourseGroup).filter(CourseGroup.code == code).first()
        if not group:
            group = CourseGroup(code=code)
            db.add(group)
            added += 1
        group.name = name
        group.sort_order = sort_order
    db.commit()
    return added


def _desired_items(major_code: str) -> dict[str, tuple[str | None, str | None]]:
    """Trả về {mã môn: (mã nhóm, nhánh)}; mã nhóm None là môn bắt buộc."""
    curriculum = CURRICULA[major_code]
    items = {code: (None, None) for code in curriculum["required"]}
    for group_code, entry in curriculum["groups"].items():
        branches = entry if isinstance(entry, dict) else {None: entry}
        for branch, codes in branches.items():
            for code in codes:
                items[code] = (group_code, branch)
    return items


def sync_curriculum(db: Session) -> dict:
    """Đồng bộ mục CTĐT và định mức nhóm tự chọn theo curriculum_data."""
    stats = {"added": 0, "updated": 0, "removed": 0}
    course_ids = dict(db.query(CourseCatalog.course_code, CourseCatalog.id).all())
    group_ids = dict(db.query(CourseGroup.code, CourseGroup.id).all())

    for major_code in CURRICULA:
        major = db.query(Major).filter(Major.code == major_code).first()
        if not major:
            continue

        desired = {}
        for code, (group_code, branch) in _desired_items(major_code).items():
            if code not in course_ids:
                print(f"⚠️  Bỏ qua mã chưa có trong catalog: {code}")
                continue
            group_id = group_ids[group_code] if group_code else None
            desired[course_ids[code]] = (group_id, branch)

        existing = {
            item.course_catalog_id: item
            for item in db.query(CurriculumItem)
            .filter(CurriculumItem.major_id == major.id)
            .all()
        }

        for course_id, item in existing.items():
            if course_id not in desired:
                db.delete(item)
                stats["removed"] += 1

        for course_id, (group_id, branch) in desired.items():
            item = existing.get(course_id)
            if not item:
                db.add(
                    CurriculumItem(
                        major_id=major.id,
                        course_catalog_id=course_id,
                        group_id=group_id,
                        branch=branch,
                    )
                )
                stats["added"] += 1
            elif (item.group_id, item.branch) != (group_id, branch):
                item.group_id = group_id
                item.branch = branch
                stats["updated"] += 1

        _sync_requirements(db, major, group_ids)

    db.commit()
    return stats


def _sync_requirements(db: Session, major: Major, group_ids: dict) -> None:
    desired = {
        group_ids[group_code]: credits
        for group_code, credits in GROUP_REQUIREMENTS.get(major.code, {}).items()
    }
    existing = {
        req.group_id: req
        for req in db.query(MajorGroupRequirement)
        .filter(MajorGroupRequirement.major_id == major.id)
        .all()
    }
    for group_id, requirement in existing.items():
        if group_id not in desired:
            db.delete(requirement)
    for group_id, credits in desired.items():
        if group_id in existing:
            existing[group_id].required_credits = credits
        else:
            db.add(
                MajorGroupRequirement(
                    major_id=major.id,
                    group_id=group_id,
                    required_credits=credits,
                )
            )


def seed_academic_structure(db: Session) -> dict:
    return {
        "cohorts": seed_cohorts(db),
        "majors": seed_majors(db),
        "course_groups": seed_course_groups(db),
        "curriculum": sync_curriculum(db),
    }
