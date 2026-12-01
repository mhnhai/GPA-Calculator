"""Kiểm tra seed chương trình đào tạo và API CTĐT."""

import pytest

from app.core.security import create_access_token
from app.models.catalog import CourseCatalog
from app.models.course_group import CourseGroup, MajorGroupRequirement
from app.models.curriculum import CurriculumItem
from app.models.major import Major
from app.seed.academic import seed_academic_structure
from app.seed.catalog import seed_catalog
from app.seed.catalog_data import CONDITIONAL_COURSE_CODES, COURSE_CATALOG
from app.seed.curriculum_data import CURRICULA

# ngành: (TC bắt buộc, TC tự chọn, số môn trong từng nhóm)
EXPECTED = {
    "LAW": (100, 41, {
        "GDTC": 1, "NGOAI_NGU": 12, "DAI_CUONG": 6, "THUAT_NGU_PHAP_LY": 2,
        "CHUYEN_NGANH_1": 10, "CHUYEN_NGANH_2": 10,
    }),
    "LAW_ADMIN": (100, 41, {
        "GDTC": 1, "NGOAI_NGU": 12, "DAI_CUONG": 6, "THUAT_NGU_PHAP_LY": 2,
        "CHUYEN_NGANH_1": 8, "CHUYEN_NGANH_2": 10,
    }),
    "CHEM": (108, 33, {
        "GDTC": 1, "NGOAI_NGU": 12, "DAI_CUONG": 7, "NGOAI_NGU_CHUYEN_MON": 2,
        "CHUYEN_NGANH_1": 11, "CHUYEN_NGANH_2": 14,
    }),
    "MATH": (103, 38, {
        "GDTC": 1, "NGOAI_NGU": 12, "DAI_CUONG": 7, "NGOAI_NGU_CHUYEN_MON": 2,
        "CHUYEN_NGANH_1": 17, "CHUYEN_NGANH_2": 10,
    }),
}


@pytest.fixture()
def seeded(db):
    seed_catalog(db)
    seed_academic_structure(db)
    return db


def _major(db, code) -> Major:
    return db.query(Major).filter(Major.code == code).one()


def _tier_items(db, code) -> list:
    """Mọi mục CTĐT của ngành, gồm cả các nhóm cha."""
    items = []
    major = _major(db, code)
    while major:
        items.extend(major.curriculum_items)
        major = db.get(Major, major.parent_id) if major.parent_id else None
    return items


def _headers(user):
    token = create_access_token({"sub": user.username})
    return {"Authorization": f"Bearer {token}"}


def test_catalog_data_consistent():
    codes = [code for code, _, _ in COURSE_CATALOG]
    assert len(codes) == len(set(codes))
    assert CONDITIONAL_COURSE_CODES <= set(codes)
    for curriculum in CURRICULA.values():
        used = list(curriculum["required"])
        for entry in curriculum["groups"].values():
            for part in entry.values() if isinstance(entry, dict) else [entry]:
                used.extend(part)
        assert len(used) == len(set(used))
        assert set(used) <= set(codes)


@pytest.mark.parametrize("code", EXPECTED)
def test_major_credits_and_groups(seeded, code):
    required, elective, group_sizes = EXPECTED[code]
    items = _tier_items(seeded, code)
    course_ids = [item.course_catalog_id for item in items]
    assert len(course_ids) == len(set(course_ids))

    assert sum(i.course.credits for i in items if i.group_id is None) == required

    major = _major(seeded, code)
    assert sum(r.required_credits for r in major.group_requirements) == elective
    assert major.required_credits == required + elective == 141

    sizes = {}
    for item in items:
        if item.group:
            sizes[item.group.code] = sizes.get(item.group.code, 0) + 1
    assert sizes == group_sizes
    assert {r.group.code for r in major.group_requirements} == set(group_sizes)


def test_seed_is_idempotent(seeded):
    def snapshot():
        return (
            seeded.query(Major).count(),
            seeded.query(CourseCatalog).count(),
            seeded.query(CourseGroup).count(),
            seeded.query(MajorGroupRequirement).count(),
            sorted(
                (i.major_id, i.course_catalog_id, i.group_id, i.branch or "")
                for i in seeded.query(CurriculumItem).all()
            ),
        )

    before = snapshot()
    assert seed_catalog(seeded) == 0
    result = seed_academic_structure(seeded)
    assert result["curriculum"] == {"added": 0, "updated": 0, "removed": 0}
    assert snapshot() == before


def test_seed_repairs_wrong_data(seeded):
    law = _major(seeded, "LAW")
    wrong = seeded.query(CourseCatalog).filter_by(course_code="KL303").one()
    seeded.add(CurriculumItem(major_id=law.id, course_catalog_id=wrong.id))
    elective = next(i for i in law.curriculum_items if i.group_id)
    elective.group_id = None
    seeded.commit()

    result = seed_academic_structure(seeded)

    assert result["curriculum"] == {"added": 0, "updated": 1, "removed": 1}
    assert (
        seeded.query(CurriculumItem)
        .filter_by(major_id=law.id, course_catalog_id=wrong.id)
        .count()
        == 0
    )


def test_my_curriculum_law(client, seeded, test_user):
    test_user.major_id = _major(seeded, "LAW").id
    seeded.commit()

    response = client.get("/api/curriculum/me", headers=_headers(test_user))

    assert response.status_code == 200
    data = response.json()
    common = {c["course_code"] for c in data["common_courses"]}
    codes = {c["course_code"] for c in data["all_courses"]}
    assert {"ML014", "KL101", "KL233E"} <= common
    assert {"KL222", "KN001"} <= codes
    assert not codes & {"KL303", "TN101"}
    assert not codes & CONDITIONAL_COURSE_CODES
    assert data["major"]["required_credits"] == 141


def test_my_curriculum_chem_excludes_law(client, seeded, test_user):
    test_user.major_id = _major(seeded, "CHEM").id
    seeded.commit()

    response = client.get("/api/curriculum/me", headers=_headers(test_user))

    codes = {c["course_code"] for c in response.json()["all_courses"]}
    assert {"ML014", "TN101"} <= codes
    assert not [c for c in codes if c.startswith("KL") and c != "KL001E"]


def test_my_curriculum_math(client, seeded, test_user):
    test_user.major_id = _major(seeded, "MATH").id
    seeded.commit()

    response = client.get("/api/curriculum/me", headers=_headers(test_user))

    codes = {c["course_code"] for c in response.json()["all_courses"]}
    assert {"ML014", "KL010E", "TN544", "TN360", "XH019"} <= codes
    assert not codes & {"TN101", "KL101"}
    assert not codes & CONDITIONAL_COURSE_CODES


def test_my_curriculum_without_major(client, seeded, test_user):
    response = client.get("/api/curriculum/me", headers=_headers(test_user))

    codes = {c["course_code"] for c in response.json()["all_courses"]}
    assert codes == {"ML014", "ML016", "ML018", "ML019", "ML021",
                     "ML007", "XH028", "KN002E"}


def test_my_curriculum_requires_token(client):
    assert client.get("/api/curriculum/me").status_code == 401


def test_curriculum_by_major_returns_group(client, seeded):
    major = _major(seeded, "COMMON")

    response = client.get(f"/api/curriculum/major/{major.id}")

    assert response.status_code == 200
    by_code = {i["course"]["course_code"]: i for i in response.json()}
    assert by_code["ML014"]["group"] is None
    assert by_code["XH023"]["group"]["code"] == "NGOAI_NGU"
    assert by_code["XH023"]["branch"] == "Anh văn căn bản"
    assert by_code["XH023"]["course"]["is_conditional"] is True
