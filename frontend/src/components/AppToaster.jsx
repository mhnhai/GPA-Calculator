import { createPortal } from 'react-dom';
import toast, { ToastBar, Toaster } from 'react-hot-toast';
import { X } from 'lucide-react';

/**
 * Nơi hiển thị mọi thông báo, kèm nút đóng. Gắn một lần ở main.jsx.
 * Đặt ngoài #root để vẫn bấm được khi hộp thoại đang mở.
 */
function AppToaster() {
  return createPortal(
    <Toaster position="top-center" containerStyle={{ top: 56 }}>
      {(item) => (
        <ToastBar toast={item}>
          {({ icon, message }) => (
            <>
              {icon}
              {message}
              {item.type !== 'loading' && (
                <button
                  type="button"
                  onClick={() => toast.dismiss(item.id)}
                  className="btn-icon -my-1 -mr-1"
                  aria-label="Đóng thông báo"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </ToastBar>
      )}
    </Toaster>,
    document.body,
  );
}

export default AppToaster;
