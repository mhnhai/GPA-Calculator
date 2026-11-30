-- 001: nhóm học phần tự chọn, định mức theo ngành, số tín chỉ tốt nghiệp.
-- Chạy tay trong Supabase SQL Editor TRƯỚC KHI deploy backend mới.
-- Dữ liệu được seed tự đồng bộ khi backend khởi động.
-- Chạy lại nhiều lần được.

BEGIN;

CREATE TABLE IF NOT EXISTS course_groups (
  id SERIAL PRIMARY KEY,
  code VARCHAR NOT NULL,
  name VARCHAR NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_course_groups_id ON course_groups (id);
CREATE UNIQUE INDEX IF NOT EXISTS ix_course_groups_code ON course_groups (code);

CREATE TABLE IF NOT EXISTS major_group_requirements (
  id SERIAL PRIMARY KEY,
  major_id INTEGER NOT NULL REFERENCES majors(id),
  group_id INTEGER NOT NULL REFERENCES course_groups(id),
  required_credits INTEGER NOT NULL,
  CONSTRAINT uq_major_group UNIQUE (major_id, group_id)
);
CREATE INDEX IF NOT EXISTS ix_major_group_requirements_id
  ON major_group_requirements (id);
CREATE INDEX IF NOT EXISTS ix_major_group_requirements_major_id
  ON major_group_requirements (major_id);
CREATE INDEX IF NOT EXISTS ix_major_group_requirements_group_id
  ON major_group_requirements (group_id);

ALTER TABLE majors ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES majors(id);
ALTER TABLE majors ADD COLUMN IF NOT EXISTS required_credits INTEGER;
CREATE INDEX IF NOT EXISTS ix_majors_parent_id ON majors (parent_id);

ALTER TABLE course_catalog
  ADD COLUMN IF NOT EXISTS is_conditional BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE curriculum_items
  ADD COLUMN IF NOT EXISTS group_id INTEGER REFERENCES course_groups(id);
ALTER TABLE curriculum_items ADD COLUMN IF NOT EXISTS branch VARCHAR;
CREATE INDEX IF NOT EXISTS ix_curriculum_items_group_id ON curriculum_items (group_id);

COMMIT;
