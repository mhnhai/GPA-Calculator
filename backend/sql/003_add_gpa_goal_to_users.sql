-- 003: lưu mục tiêu GPA tốt nghiệp của người dùng.
-- Chạy tay trong Supabase SQL Editor TRƯỚC KHI deploy backend mới.
-- Chạy lại nhiều lần được.

ALTER TABLE users ADD COLUMN IF NOT EXISTS target_gpa DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN IF NOT EXISTS target_total_credits INTEGER;
