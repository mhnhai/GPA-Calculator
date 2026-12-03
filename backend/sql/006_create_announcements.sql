-- 006: thông báo hiển thị cho người dùng (trang đăng nhập và tab Thông báo).
-- Chạy tay trong Supabase SQL Editor TRƯỚC KHI deploy backend mới.
-- Chạy lại nhiều lần được.

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  level VARCHAR(20) NOT NULL DEFAULT 'info'
    CONSTRAINT ck_announcements_level CHECK (level IN ('info', 'warning', 'important')),
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  show_on_login BOOLEAN NOT NULL DEFAULT FALSE,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_announcements_id ON announcements (id);
CREATE INDEX IF NOT EXISTS ix_announcements_period
  ON announcements (starts_at, ends_at);
