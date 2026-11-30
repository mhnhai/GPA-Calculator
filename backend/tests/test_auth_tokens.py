"""Test đăng nhập + access/refresh token còn hạn / hết hạn."""

from datetime import timedelta

from fastapi.testclient import TestClient

from app.core.security import create_access_token, create_refresh_token
from app.models.user import User


def _login(client: TestClient, username: str = "student", password: str = "password123"):
    return client.post(
        "/api/auth/login",
        data={"username": username, "password": password},
    )


def test_login_success(client: TestClient, test_user: User):
    """Đăng nhập đúng username/password → nhận access + refresh token."""
    response = _login(client)

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["access_token"] != body["refresh_token"]


def test_login_wrong_password(client: TestClient, test_user: User):
    """Sai mật khẩu → 401."""
    response = _login(client, password="sai-mat-khau")
    assert response.status_code == 401


def test_tokens_still_valid_can_use_me_and_refresh(
    client: TestClient, test_user: User
):
    """Cả access và refresh còn hạn → /me OK, /refresh cấp cặp token mới."""
    login = _login(client)
    assert login.status_code == 200
    tokens = login.json()

    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["username"] == test_user.username

    refreshed = client.post(
        "/api/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert refreshed.status_code == 200
    new_tokens = refreshed.json()
    assert new_tokens["access_token"]
    assert new_tokens["refresh_token"]
    assert new_tokens["token_type"] == "bearer"

    me_after = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {new_tokens['access_token']}"},
    )
    assert me_after.status_code == 200


def test_refresh_expired_cannot_refresh_must_login_again(
    client: TestClient, test_user: User
):
    """
    Refresh token hết hạn → /refresh bị từ chối (không 'đăng nhập' lại bằng refresh).
    Vẫn đăng nhập được bằng username/password.
    """
    expired_refresh = create_refresh_token(
        {"sub": test_user.username},
        expires_delta=timedelta(minutes=-1),
    )

    refreshed = client.post(
        "/api/auth/refresh",
        json={"refresh_token": expired_refresh},
    )
    assert refreshed.status_code == 401
    assert "Refresh token" in refreshed.json()["detail"]

    # Không dùng được refresh hết hạn như access token
    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_refresh}"},
    )
    assert me.status_code == 401

    # Đăng nhập lại bằng mật khẩu vẫn OK
    login = _login(client)
    assert login.status_code == 200
    assert login.json()["access_token"]
    assert login.json()["refresh_token"]


def test_access_expired_but_refresh_valid_can_refresh(
    client: TestClient, test_user: User
):
    """Access hết hạn nhưng refresh còn hạn → /me fail, /refresh vẫn OK."""
    expired_access = create_access_token(
        {"sub": test_user.username},
        expires_delta=timedelta(minutes=-1),
    )
    valid_refresh = create_refresh_token({"sub": test_user.username})

    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_access}"},
    )
    assert me.status_code == 401

    refreshed = client.post(
        "/api/auth/refresh",
        json={"refresh_token": valid_refresh},
    )
    assert refreshed.status_code == 200
    new_access = refreshed.json()["access_token"]

    me_after = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {new_access}"},
    )
    assert me_after.status_code == 200
