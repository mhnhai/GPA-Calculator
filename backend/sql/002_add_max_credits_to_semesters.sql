-- 002: thêm số tín chỉ tối đa cho mỗi học kỳ (mặc định 20).
-- Chạy tay trong Supabase SQL Editor TRƯỚC KHI deploy backend mới.
-- Chạy lại nhiều lần được.

ALTER TABLE semesters
  ADD COLUMN IF NOT EXISTS max_credits INTEGER NOT NULL DEFAULT 20;
