"""Kiểm tra dữ liệu khi đăng ký và tương thích với tài khoản cũ."""

import pytest

from app.core.security import get_password_hash
from app.models.user import User


def _register(client, **overrides):
    payload = {
        "username": "newuser",
        "email": "newuser@example.com",
        "password": "password123",
    }
    payload.update(overrides)
    return client.post("/api/auth/register", json=payload)


@pytest.mark.parametrize(
    "password",
    ["pass word", " password", "password ", "pass	word", "      "],
)
def test_register_rejects_password_with_whitespace(client, password):
    """Mật khẩu có khoảng trắng bị từ chối."""
    response = _register(client, password=password)

    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == "Mật khẩu không được chứa khoảng trắng"


def test_register_username_length_limit(client):
    """Tên đăng nhập tối đa 30 ký tự."""
    too_long = _register(client, username="a" * 31)

    assert too_long.status_code == 422
    assert too_long.json()["detail"][0]["msg"] == "Tên đăng nhập không được dài quá 30 ký tự"
    assert _register(client, username="a" * 30).status_code == 201


def test_register_allows_special_characters(client):
    """Tên đăng nhập được dùng chữ tiếng Anh, chữ số và ký tự đặc biệt."""
    assert _register(client, username="Ha.ngoc_99@#$%!-").status_code == 201


@pytest.mark.parametrize(
    "username",
    ["ngọc", "Hà", "đạt123", "há", "user名", "ａbc", "ab​c", "user😀"],
)
def test_register_rejects_non_english_letters(client, username):
    """Tên đăng nhập có dấu tiếng Việt hoặc chữ ngoài bảng chữ tiếng Anh bị từ chối."""
    response = _register(client, username=username)

    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == (
        "Tên đăng nhập chỉ được dùng chữ cái tiếng Anh không dấu, chữ số và ký tự đặc biệt"
    )


@pytest.mark.parametrize("email", ["abc", "abc@", "@example.com", "a b@example.com"])
def test_invalid_email_message_is_vietnamese(client, email):
    """Email sai định dạng báo lỗi tiếng Việt ở đăng ký và quên mật khẩu."""
    for response in (
        _register(client, email=email),
        client.post("/api/auth/forgot-password", json={"email": email}),
    ):
        assert response.status_code == 422
        assert response.json()["detail"][0]["msg"] == "Email không đúng định dạng"


@pytest.mark.parametrize(
    "new_password, message",
    [
        ("new password", "Mật khẩu không được chứa khoảng trắng"),
        ("12345", "Mật khẩu phải có ít nhất 6 ký tự"),
    ],
)
def test_change_and_reset_password_follow_same_rules(
    client, test_user, new_password, message
):
    """Đổi và đặt lại mật khẩu áp cùng quy tắc với đăng ký."""
    login = client.post(
        "/api/auth/login",
        data={"username": "student", "password": "password123"},
    )
    passwords = {"new_password": new_password, "confirm_password": new_password}

    for response in (
        client.post(
            "/api/auth/change-password",
            json={"old_password": "password123", **passwords},
            headers={"Authorization": f"Bearer {login.json()['access_token']}"},
        ),
        client.post("/api/auth/reset-password", json={"reset_token": "x", **passwords}),
    ):
        assert response.status_code == 422
        assert response.json()["detail"][0]["msg"] == message


@pytest.mark.parametrize(
    "username, message",
    [
        ("", "Tên đăng nhập không được để trống"),
        ("   ", "Tên đăng nhập không được chứa khoảng trắng"),
        ("a b", "Tên đăng nhập không được chứa khoảng trắng"),
        (" abc", "Tên đăng nhập không được chứa khoảng trắng"),
        ("abc ", "Tên đăng nhập không được chứa khoảng trắng"),
        ("a\tb", "Tên đăng nhập không được chứa khoảng trắng"),
    ],
)
def test_register_rejects_invalid_username(client, username, message):
    """Username rỗng hoặc có khoảng trắng bị từ chối."""
    response = _register(client, username=username)

    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == message


def test_register_rejects_short_password(client):
    """Mật khẩu dưới 6 ký tự bị từ chối."""
    response = _register(client, password="12345")

    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == "Mật khẩu phải có ít nhất 6 ký tự"


def test_register_success(client):
    """Dữ liệu hợp lệ thì tạo được tài khoản."""
    response = _register(client, password="123456")

    assert response.status_code == 201
    assert response.json()["username"] == "newuser"


def test_register_rejects_email_differing_only_by_case(client, test_user):
    """Email trùng nhưng khác hoa thường vẫn bị coi là đã dùng."""
    response = _register(client, email="STUDENT@example.com")

    assert response.status_code == 400
    assert response.json()["detail"] == "Email đã được sử dụng"


def test_legacy_username_with_space_still_works(client, db):
    """Tài khoản cũ có khoảng trắng vẫn đăng nhập và xem hồ sơ được."""
    db.add(
        User(
            email="legacy@example.com",
            username="old user",
            hashed_password=get_password_hash("password123"),
        )
    )
    db.commit()

    login = client.post(
        "/api/auth/login",
        data={"username": "old user", "password": "password123"},
    )
    assert login.status_code == 200

    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["username"] == "old user"
