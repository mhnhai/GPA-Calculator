-- 005: bỏ khóa K48 và K49, chỉ giữ K50, K51, K52.
-- Chạy tay trong Supabase SQL Editor SAU KHI deploy backend mới
-- (backend cũ sẽ tạo lại hai khóa này khi khởi động).
-- Chạy lại nhiều lần được.

BEGIN;

-- Ẩn khỏi danh sách chọn khi đăng ký.
UPDATE cohorts SET is_active = FALSE WHERE code IN ('K48', 'K49');

-- Chỉ xóa hẳn khóa không còn tài khoản hay ngành nào tham chiếu.
DELETE FROM cohorts c
WHERE c.code IN ('K48', 'K49')
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.cohort_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM majors m WHERE m.cohort_id = c.id);

COMMIT;

-- Kết quả: khóa K48/K49 còn lại (đã ẩn) và số tài khoản, ngành đang giữ nó.
-- Không có dòng nào nghĩa là đã xóa hết.
SELECT
  c.code,
  (SELECT COUNT(*) FROM users u WHERE u.cohort_id = c.id) AS so_tai_khoan,
  (SELECT COUNT(*) FROM majors m WHERE m.cohort_id = c.id) AS so_nganh
FROM cohorts c
WHERE c.code IN ('K48', 'K49');
