// Hỏi xác nhận trước thao tác không hoàn tác được. Hộp thoại do ConfirmDialog vẽ.
let handler = null;

/** ConfirmDialog đăng ký nơi nhận yêu cầu; trả về hàm hủy đăng ký. */
export const registerConfirm = (next) => {
  handler = next;
  return () => {
    if (handler === next) handler = null;
  };
};

/**
 * if (!(await confirmAction({ title, message, confirmLabel }))) return;
 * Trả về true khi người dùng bấm nút xác nhận.
 */
const confirmAction = (options) =>
  new Promise((resolve) => {
    if (handler) handler({ ...options, resolve });
    else resolve(false);
  });

export default confirmAction;
