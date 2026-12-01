// Phần chung của danh sách thả xuống: Combobox (có tìm kiếm) và Dropdown (chỉ chọn).
// Viết đủ tên class để Tailwind sinh được.

const MAX_HEIGHT = 288;
const GAP = 4;
const EDGE = 8;

/** Vị trí danh sách nổi: dưới ô, hoặc lật lên trên khi phía dưới thiếu chỗ. */
export const getFloatingStyle = (anchor, minWidth) => {
  const rect = anchor.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const width = Math.min(Math.max(rect.width, minWidth), viewportWidth - EDGE * 2);
  const left = Math.max(EDGE, Math.min(rect.left, viewportWidth - width - EDGE));
  const below = window.innerHeight - rect.bottom - GAP - EDGE;
  const above = rect.top - GAP - EDGE;
  const openUp = below < MAX_HEIGHT && above > below;

  return {
    left,
    width,
    maxHeight: Math.min(MAX_HEIGHT, openUp ? above : below),
    ...(openUp
      ? { bottom: window.innerHeight - rect.top + GAP }
      : { top: rect.bottom + GAP }),
  };
};

export const LIST_CLASS = 'overflow-y-auto border-2 border-fg bg-surface text-fg';
// Cao hơn hộp thoại (z-50) để không bị che.
export const FLOATING_CLASS = 'fixed z-[60] text-left shadow-lg';

export const optionClass = ({ active, disabled = false }) =>
  `group px-2.5 py-2 ${disabled ? 'cursor-not-allowed text-fg-muted' : 'cursor-pointer'} ${
    active ? 'is-active bg-highlight text-highlight-fg' : ''
  }`;

export const OPTION_LABEL_CLASS = 'block break-words font-semibold';
export const OPTION_DESCRIPTION_CLASS =
  'block text-xs text-fg-muted group-[.is-active]:text-highlight-fg';
