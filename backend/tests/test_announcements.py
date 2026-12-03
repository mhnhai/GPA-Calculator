"""Kiểm tra thông báo và API quản trị bằng khóa bí mật."""

from datetime import datetime, timedelta, timezone

import pytest

from app.core.config import settings
from app.core.security import create_access_token

URL = "/api/announcements/"
PUBLIC = "/api/announcements/public"
ADMIN = "/api/announcements/admin"
KEY = "khoa-quan-tri-test"


@pytest.fixture(autouse=True)
def admin_key(monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", KEY)


def _admin(key=KEY):
    return {"X-Admin-Key": key}


def _headers(user):
    token = create_access_token({"sub": user.username})
    return {"Authorization": f"Bearer {token}"}


def _create(client, **fields):
    payload = {"title": "Bảo trì", "content": "Hệ thống tạm dừng", **fields}
    response = client.post(ADMIN, headers=_admin(), json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def _at(**delta):
    return (datetime.now(timezone.utc) + timedelta(**delta)).isoformat()


def _titles(response):
    assert response.status_code == 200, response.text
    return [item["title"] for item in response.json()]


def test_create_defaults(client):
    data = _create(client, title="  Xin chào  ")
    assert data["title"] == "Xin chào"
    assert data["level"] == "info"
    assert data["pinned"] is False
    assert data["show_on_login"] is False


@pytest.mark.parametrize("headers", [{}, {"X-Admin-Key": "sai"}])
@pytest.mark.parametrize(
    "method,path",
    [("get", "/all"), ("post", ""), ("patch", "/1"), ("delete", "/1")],
)
def test_admin_requires_key(client, method, path, headers):
    assert getattr(client, method)(ADMIN + path, headers=headers).status_code == 401


def test_user_token_is_not_admin(client, test_user):
    response = client.get(ADMIN + "/all", headers=_headers(test_user))
    assert response.status_code == 401


def test_admin_disabled_without_configured_key(client, monkeypatch):
    monkeypatch.setattr(settings, "ADMIN_API_KEY", "")
    response = client.get(ADMIN + "/all", headers={"X-Admin-Key": ""})
    assert response.status_code == 503


@pytest.mark.parametrize(
    "fields",
    [
        {"title": "   "},
        {"content": ""},
        {"title": "a" * 201},
        {"level": "khac"},
        {"starts_at": "2030-01-02T00:00:00Z", "ends_at": "2030-01-01T00:00:00Z"},
    ],
)
def test_create_invalid(client, fields):
    payload = {"title": "T", "content": "C", **fields}
    assert client.post(ADMIN, headers=_admin(), json=payload).status_code == 422


def test_update_and_delete(client):
    item = _create(client, ends_at=_at(days=1))
    url = f"{ADMIN}/{item['id']}"

    response = client.patch(
        url, headers=_admin(), json={"level": "important", "ends_at": None}
    )
    assert response.status_code == 200
    assert response.json()["level"] == "important"
    assert response.json()["ends_at"] is None
    assert response.json()["title"] == "Bảo trì"

    assert client.patch(url, headers=_admin(), json={"title": None}).status_code == 422
    assert client.delete(url, headers=_admin()).status_code == 204
    assert client.delete(url, headers=_admin()).status_code == 404
    assert client.patch(url, headers=_admin(), json={}).status_code == 404


def test_update_rejects_bad_period(client):
    item = _create(client, starts_at=_at(days=2))
    response = client.patch(
        f"{ADMIN}/{item['id']}", headers=_admin(), json={"ends_at": _at(days=1)}
    )
    assert response.status_code == 400


def test_list_requires_token(client, test_user):
    assert client.get(URL).status_code == 401
    assert client.get(URL, headers=_headers(test_user)).status_code == 200


def test_public_only_login_flag(client, test_user):
    _create(client, title="Chỉ trong tab")
    _create(client, title="Ở trang login", show_on_login=True)
    assert _titles(client.get(PUBLIC)) == ["Ở trang login"]
    assert len(_titles(client.get(URL, headers=_headers(test_user)))) == 2


def test_period_with_timezone(client, test_user):
    vietnam = timezone(timedelta(hours=7))
    now = datetime.now(vietnam)
    _create(
        client,
        title="Đang diễn ra",
        show_on_login=True,
        starts_at=(now - timedelta(hours=1)).isoformat(),
        ends_at=(now + timedelta(hours=1)).isoformat(),
    )
    _create(client, title="Chưa tới", show_on_login=True, starts_at=_at(hours=1))
    _create(client, title="Hết hạn", show_on_login=True, ends_at=_at(hours=-1))

    assert _titles(client.get(PUBLIC)) == ["Đang diễn ra"]
    assert _titles(client.get(URL, headers=_headers(test_user))) == ["Đang diễn ra"]
    assert len(client.get(ADMIN + "/all", headers=_admin()).json()) == 3


def test_pinned_then_newest(client, test_user):
    _create(client, title="Ghim cũ", pinned=True, starts_at=_at(days=-5))
    _create(client, title="Cũ", starts_at=_at(days=-3))
    _create(client, title="Mới", starts_at=_at(days=-1))
    assert _titles(client.get(URL, headers=_headers(test_user))) == [
        "Ghim cũ",
        "Mới",
        "Cũ",
    ]
