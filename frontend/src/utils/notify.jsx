import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';

// Thông báo dùng chung. Thêm trạng thái mới chỉ cần khai báo ở TYPES.
// Viết đủ tên class để Tailwind sinh được.
const TYPES = {
  success: { Icon: CheckCircle2, iconClass: 'text-success', border: 'toast-success', duration: 3000 },
  error: { Icon: XCircle, iconClass: 'text-danger', border: 'toast-error', duration: 5000 },
  warning: { Icon: AlertTriangle, iconClass: 'text-warning', border: 'toast-warning', duration: 5000 },
  info: { Icon: Info, iconClass: 'text-accent-text', border: 'toast-info', duration: 4000 },
  loading: { Icon: Loader2, iconClass: 'animate-spin text-fg-muted', border: '', duration: Infinity },
};

const buildOptions = (type, message, options) => {
  const { Icon, iconClass, border, duration } = TYPES[type];
  return {
    // Cùng loại, cùng nội dung thì chỉ hiện một thông báo.
    id: `${type}:${message}`,
    duration,
    className: `toast-theme ${border}`,
    icon: <Icon className={`h-5 w-5 shrink-0 ${iconClass}`} aria-hidden="true" />,
    ...options,
  };
};

const show = (type) => (message, options) => {
  const method = type === 'success' || type === 'error' || type === 'loading' ? toast[type] : toast;
  return method(message, buildOptions(type, message, options));
};

/**
 * notify.success | error | warning | info | loading (message, options)
 * Mỗi hàm trả về id. Truyền lại { id } để thay nội dung của thông báo đang hiện.
 */
const notify = {
  success: show('success'),
  error: show('error'),
  warning: show('warning'),
  info: show('info'),
  loading: show('loading'),
  dismiss: (id) => toast.dismiss(id),
};

export default notify;
