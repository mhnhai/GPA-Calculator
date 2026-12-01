import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Modal from './Modal';
import { registerConfirm } from '../utils/confirm';

/** Hộp thoại xác nhận dùng chung, gọi qua confirmAction. Gắn một lần ở main.jsx. */
function ConfirmDialog() {
  // Giữ nội dung sau khi đóng để hộp thoại không trống trong lúc chạy hiệu ứng.
  const [request, setRequest] = useState(null);
  const [open, setOpen] = useState(false);
  const resolveRef = useRef(null);

  const answer = (confirmed) => {
    resolveRef.current?.(confirmed);
    resolveRef.current = null;
    setOpen(false);
  };

  useEffect(
    () =>
      registerConfirm((next) => {
        // Yêu cầu mới thay yêu cầu đang chờ, coi yêu cầu cũ là đã hủy.
        resolveRef.current?.(false);
        resolveRef.current = next.resolve;
        setRequest(next);
        setOpen(true);
      }),
    [],
  );

  return (
    <Modal open={open} onClose={() => answer(false)} title={request?.title ?? ''}>
      <p className="text-base">{request?.message}</p>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        {/* Nút Hủy nhận focus trước để Enter không xóa nhầm. */}
        <button type="button" data-autofocus onClick={() => answer(false)} className="btn-secondary">
          Hủy
        </button>
        <button type="button" onClick={() => answer(true)} className="btn-danger">
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {request?.confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
