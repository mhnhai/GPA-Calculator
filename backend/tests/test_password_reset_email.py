"""Kiểm thử trường hợp gửi email OTP thất bại."""

from __future__ import annotations

import httpx
import pytest

from app.core.config import settings
from app.models.password_reset import PasswordResetOTP
from app.services import email as email_service


def _brevo_401(*args, **kwargs):
    return httpx.Response(401, text="Key not found for owner@example.com")


def _network_error(*args, **kwargs):
    raise httpx.ConnectTimeout("timeout")


def _use_brevo(monkeypatch, fake_post, sender="GPA Calculator <no-reply@example.com>"):
    monkeypatch.setattr(settings, "BREVO_API_KEY", "test-key")
    monkeypatch.setattr(settings, "EMAIL_FROM", sender)
    monkeypatch.setattr(email_service.httpx, "post", fake_post)


def test_send_uses_brevo_format(monkeypatch):
    calls = []

    def fake_post(url, **kwargs):
        calls.append((url, kwargs))
        return httpx.Response(201, json={"messageId": "abc"})

    _use_brevo(monkeypatch, fake_post)
    email_service.send_otp_email("student@example.com", "123456")

    url, kwargs = calls[0]
    assert url == email_service.BREVO_SEND_URL
    assert kwargs["headers"]["api-key"] == "test-key"
    body = kwargs["json"]
    assert body["sender"] == {"name": "GPA Calculator", "email": "no-reply@example.com"}
    assert body["to"] == [{"email": "student@example.com"}]
    assert "123456" in body["htmlContent"]


def test_missing_sender_fails_without_calling_brevo(monkeypatch):
    def fake_post(*args, **kwargs):
        raise AssertionError("không được gọi Brevo")

    _use_brevo(monkeypatch, fake_post, sender="")
    with pytest.raises(RuntimeError):
        email_service.send_otp_email("student@example.com", "123456")


@pytest.mark.parametrize("fake_post", [_brevo_401, _network_error])
def test_send_failure_hides_detail_and_allows_retry(client, db, test_user, monkeypatch, fake_post):
    _use_brevo(monkeypatch, fake_post)

    # Gọi hai lần liên tiếp: lần hai không được bị thời gian chờ chặn
    for _ in range(2):
        res = client.post("/api/auth/forgot-password", json={"email": test_user.email})
        assert res.status_code == 502
        assert res.json()["detail"] == email_service.SEND_FAILED_MESSAGE

    assert db.query(PasswordResetOTP).count() == 0


def test_send_failure_keeps_previous_otp(client, db, test_user, monkeypatch):
    monkeypatch.setattr(settings, "OTP_RESEND_COOLDOWN_SECONDS", 0)
    payload = {"email": test_user.email}
    assert client.post("/api/auth/forgot-password", json=payload).status_code == 200

    _use_brevo(monkeypatch, _brevo_401)
    assert client.post("/api/auth/forgot-password", json=payload).status_code == 502

    db.expire_all()
    records = db.query(PasswordResetOTP).all()
    assert len(records) == 1
    assert records[0].is_used is False
