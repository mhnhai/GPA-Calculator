"""Kiểu dữ liệu dùng chung cho các schema nhập liệu, báo lỗi bằng tiếng Việt."""

from typing import Annotated, Any

from pydantic import AfterValidator, EmailStr, ValidationError, WrapValidator
from pydantic_core import PydanticCustomError

USERNAME_MAX_LENGTH = 30
PASSWORD_MIN_LENGTH = 6


def _validate_email(value: Any, handler) -> str:
    try:
        return handler(value)
    except ValidationError:
        raise PydanticCustomError("email_invalid", "Email không đúng định dạng")


def _validate_username(value: str) -> str:
    if not value:
        raise PydanticCustomError("username_empty", "Tên đăng nhập không được để trống")
    if any(char.isspace() for char in value):
        raise PydanticCustomError(
            "username_whitespace", "Tên đăng nhập không được chứa khoảng trắng"
        )
    # Mã 33–126: chữ cái tiếng Anh, chữ số và ký tự đặc biệt trên bàn phím.
    if not all("!" <= char <= "~" for char in value):
        raise PydanticCustomError(
            "username_non_ascii",
            "Tên đăng nhập chỉ được dùng chữ cái tiếng Anh không dấu, chữ số và ký tự đặc biệt",
        )
    if len(value) > USERNAME_MAX_LENGTH:
        raise PydanticCustomError(
            "username_too_long",
            f"Tên đăng nhập không được dài quá {USERNAME_MAX_LENGTH} ký tự",
        )
    return value


def _validate_password(value: str) -> str:
    if any(char.isspace() for char in value):
        raise PydanticCustomError(
            "password_whitespace", "Mật khẩu không được chứa khoảng trắng"
        )
    if len(value) < PASSWORD_MIN_LENGTH:
        raise PydanticCustomError(
            "password_too_short",
            f"Mật khẩu phải có ít nhất {PASSWORD_MIN_LENGTH} ký tự",
        )
    return value


# Chỉ dùng cho dữ liệu người dùng gửi lên. Không dùng cho schema response hay
# đăng nhập, để tài khoản cũ không đúng quy tắc mới vẫn hoạt động.
Email = Annotated[EmailStr, WrapValidator(_validate_email)]
Username = Annotated[str, AfterValidator(_validate_username)]
NewPassword = Annotated[str, AfterValidator(_validate_password)]
