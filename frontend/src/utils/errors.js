/** Lấy thông báo lỗi từ phản hồi API (chuỗi hoặc danh sách lỗi kiểm tra dữ liệu). */
export function getErrorMessage(error, fallback) {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || JSON.stringify(item)).join(', ');
  }
  return fallback;
}
