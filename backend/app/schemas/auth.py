from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.validators import Email, NewPassword


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class TokenData(BaseModel):
    username: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: Email


class ForgotPasswordResponse(BaseModel):
    message: str
    masked_email: str
    expires_in_minutes: int


class VerifyOTPRequest(BaseModel):
    email: Email
    otp: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class VerifyOTPResponse(BaseModel):
    message: str
    reset_token: str
    expires_in_minutes: int


class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: NewPassword
    confirm_password: str
