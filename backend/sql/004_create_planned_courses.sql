-- 004: điểm dự kiến của các môn chưa học (trang Mục tiêu).
-- Chạy tay trong Supabase SQL Editor TRƯỚC KHI deploy backend mới.
-- Chạy lại nhiều lần được.

CREATE TABLE IF NOT EXISTS planned_courses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_code VARCHAR NOT NULL,
  letter_grade VARCHAR NOT NULL,
  CONSTRAINT uq_planned_user_course UNIQUE (user_id, course_code)
);
CREATE INDEX IF NOT EXISTS ix_planned_courses_id ON planned_courses (id);
CREATE INDEX IF NOT EXISTS ix_planned_courses_user_id
  ON planned_courses (user_id);
