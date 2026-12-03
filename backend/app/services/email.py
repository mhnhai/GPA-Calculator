"""Gửi email OTP qua Brevo (fallback: in ra log khi chưa cấu hình API key)."""

from __future__ import annotations

import logging
from email.utils import parseaddr

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

BREVO_SEND_URL = "https://api.brevo.com/v3/smtp/email"
DEFAULT_SENDER_NAME = "GPA Calculator"
SEND_FAILED_MESSAGE = "Không gửi được email, vui lòng thử lại sau"


def mask_email(email: str) -> str:
    """user@gmail.com -> us***@gmail.com"""
    email = (email or "").strip()
    if "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        masked_local = local[:1] + "***"
    else:
        masked_local = local[:2] + "***"
    return f"{masked_local}@{domain}"


def send_otp_email(to_email: str, otp: str) -> None:
    subject = "Mã OTP đặt lại mật khẩu - GPA Calculator"
    html = f"""
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2>Đặt lại mật khẩu</h2>
      <p>Mã OTP của bạn là:</p>
      <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">{otp}</p>
      <p>Mã có hiệu lực trong <strong>{settings.OTP_EXPIRE_MINUTES} phút</strong>.</p>
      <p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
    </div>
    """

    if not settings.BREVO_API_KEY:
        print(f"[DEV EMAIL] To={to_email} OTP={otp} (chưa cấu hình BREVO_API_KEY)")
        return

    # EMAIL_FROM dạng "Tên <dia-chi@mien.com>" hoặc chỉ địa chỉ email
    sender_name, sender_email = parseaddr(settings.EMAIL_FROM)
    if "@" not in sender_email:
        logger.error("EMAIL_FROM chưa được cấu hình hoặc không hợp lệ")
        raise RuntimeError(SEND_FAILED_MESSAGE)

    try:
        response = httpx.post(
            BREVO_SEND_URL,
            headers={
                "api-key": settings.BREVO_API_KEY,
                "Content-Type": "application/json",
            },
            json={
                "sender": {
                    "name": sender_name or DEFAULT_SENDER_NAME,
                    "email": sender_email,
                },
                "to": [{"email": to_email}],
                "subject": subject,
                "htmlContent": html,
            },
            timeout=20.0,
        )
    except httpx.HTTPError as exc:
        logger.error("Không kết nối được tới Brevo: %r", exc)
        raise RuntimeError(SEND_FAILED_MESSAGE) from exc

    if response.status_code >= 400:
        # Chi tiết lỗi chỉ ghi vào log, không trả về cho người dùng
        logger.error("Brevo từ chối gửi email: %s %s", response.status_code, response.text)
        raise RuntimeError(SEND_FAILED_MESSAGE)
