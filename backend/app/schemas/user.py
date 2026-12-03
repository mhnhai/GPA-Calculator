from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr

from app.schemas.cohort import CohortResponse
from app.schemas.major import MajorResponse
from app.schemas.validators import Email, NewPassword, Username


class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: Optional[str] = None
    cohort_id: Optional[int] = None
    major_id: Optional[int] = None


class UserCreate(UserBase):
    # Ghi đè ở đây vì UserResponse kế thừa UserBase, không được siết quy tắc ở đó.
    email: Email
    username: Username
    password: NewPassword


class UserLogin(BaseModel):
    username: str
    password: str


class UserUpdateProfile(BaseModel):
    """Chỉ cho phép sửa email và họ tên."""

    email: Optional[Email] = None
    full_name: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: NewPassword
    confirm_password: str


class UserResponse(UserBase):
    id: int
    created_at: datetime
    cohort: Optional[CohortResponse] = None
    major: Optional[MajorResponse] = None

    class Config:
        from_attributes = True
