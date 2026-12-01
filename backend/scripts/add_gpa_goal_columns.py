"""
Thêm cột mục tiêu GPA vào bảng users của database đang cấu hình (DATABASE_URL).

Dùng cho database local (SQLite). Trên Supabase chạy sql/003_add_gpa_goal_to_users.sql.
Chỉ thêm cột còn thiếu, không đổi dữ liệu, chạy lại nhiều lần được.

Chạy trong backend/:  python -m scripts.add_gpa_goal_columns
"""

from sqlalchemy import inspect, text

from app.db.session import engine

COLUMNS = {
    "target_gpa": "DOUBLE PRECISION",
    "target_total_credits": "INTEGER",
}


def main() -> None:
    print(f"Database: {engine.url.render_as_string(hide_password=True)}")
    inspector = inspect(engine)
    if not inspector.has_table("users"):
        raise SystemExit(
            "Không có bảng users. Kiểm tra DATABASE_URL có giống lúc chạy backend không."
        )

    existing = {column["name"] for column in inspector.get_columns("users")}
    with engine.begin() as connection:
        for name, column_type in COLUMNS.items():
            if name in existing:
                print(f"Đã có cột {name}")
                continue
            connection.execute(
                text(f"ALTER TABLE users ADD COLUMN {name} {column_type}")
            )
            print(f"Đã thêm cột {name}")


if __name__ == "__main__":
    main()
