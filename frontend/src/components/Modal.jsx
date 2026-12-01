import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { X } from 'lucide-react';

const SIZES = {
  md: 'sm:max-w-md',
  lg: 'sm:max-w-2xl',
};

const EASE_OUT = [0.16, 1, 0.3, 1];

function Dialog({ title, onClose, size, header, footer, children }) {
  const panelRef = useRef(null);
  const titleId = useId();
  const isPresent = useIsPresent();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Khóa phần nền, đưa focus vào hộp thoại và trả lại khi đóng.
  useEffect(() => {
    if (!isPresent) return undefined;
    const root = document.getElementById('root');
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    root.inert = true;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const field = panel.querySelector(
      'input:not(:disabled), select:not(:disabled), button[role="combobox"]:not(:disabled)',
    );
    (panel.querySelector('[data-autofocus]') || field || panel).focus({ preventScroll: true });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      root.inert = false;
      document.body.style.overflow = previousOverflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [isPresent]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 ${
        isPresent ? '' : 'pointer-events-none'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ y: 16 }}
        animate={{ y: 0 }}
        exit={{ y: 16 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        className={`flex max-h-[90dvh] w-full flex-col border-2 border-fg bg-surface shadow-2xl shadow-black/40 focus:outline-none ${SIZES[size]}`}
      >
        <div className="board flex items-center justify-between gap-3 py-2.5 pl-4 pr-2.5">
          <h2 id={titleId} className="text-lg font-extrabold [font-stretch:80%]">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="btn-icon-board" aria-label="Đóng">
            <X className="h-4 w-4" />
          </button>
        </div>
        {header && <div className="border-b border-line p-4">{header}</div>}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Hộp thoại dùng chung: trượt từ đáy trên điện thoại, nằm giữa trên màn hình lớn. */
function Modal({ open, size = 'md', ...props }) {
  return createPortal(
    <AnimatePresence>{open && <Dialog size={size} {...props} />}</AnimatePresence>,
    document.body,
  );
}

export default Modal;
