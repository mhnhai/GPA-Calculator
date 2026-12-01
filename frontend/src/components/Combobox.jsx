import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { matchesSearch } from '../utils/search';

const LIST_MAX_HEIGHT = 288;
const LIST_MIN_WIDTH = 288;
const GAP = 4;
const EDGE = 8;

/** Vị trí danh sách nổi: dưới ô nhập, hoặc lật lên trên khi phía dưới thiếu chỗ. */
const getFloatingStyle = (input) => {
  const rect = input.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const width = Math.min(Math.max(rect.width, LIST_MIN_WIDTH), viewportWidth - EDGE * 2);
  const left = Math.max(EDGE, Math.min(rect.left, viewportWidth - width - EDGE));
  const below = window.innerHeight - rect.bottom - GAP - EDGE;
  const above = rect.top - GAP - EDGE;
  const openUp = below < LIST_MAX_HEIGHT && above > below;

  return {
    left,
    width,
    maxHeight: Math.min(LIST_MAX_HEIGHT, openUp ? above : below),
    ...(openUp
      ? { bottom: window.innerHeight - rect.top + GAP }
      : { top: rect.bottom + GAP }),
  };
};

/**
 * Ô chọn có tìm kiếm. Chỉ nhận giá trị trong danh sách: chữ gõ vào chỉ để lọc,
 * rời ô mà chưa chọn thì giá trị cũ hiện lại.
 *
 * Mặc định danh sách nằm trong luồng (dùng trong hộp thoại). Bật `floating` để danh
 * sách nổi đè lên nội dung, dùng trong bảng.
 */
function Combobox({
  id,
  options,
  value,
  onSelect,
  getKey,
  getLabel,
  getDescription,
  getSearchText = getLabel,
  isDisabled = () => false,
  disabledHint,
  placeholder,
  emptyMessage = 'Không tìm thấy kết quả',
  loading = false,
  inputClassName = '',
  ariaLabel,
  floating = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(null); // null: chưa gõ, hiện toàn bộ danh sách
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [floatingStyle, setFloatingStyle] = useState(null);
  const listId = useId();

  const filtered = query
    ? options.filter((option) => matchesSearch(getSearchText(option), query))
    : options;
  const optionId = (index) => `${listId}-${index}`;

  // Tìm mục chọn được tiếp theo theo hướng step, bỏ qua mục bị khóa.
  const findEnabled = (list, from, step) => {
    for (let i = from; i >= 0 && i < list.length; i += step) {
      if (!isDisabled(list[i])) return i;
    }
    return -1;
  };

  const openList = () => {
    if (open) return;
    const selected = options.findIndex((option) => getLabel(option) === value);
    setActiveIndex(selected >= 0 ? selected : findEnabled(options, 0, 1));
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    setQuery(null);
  };

  const choose = (option) => {
    if (isDisabled(option)) return;
    onSelect(option);
    closeList();
    requestAnimationFrame(() => inputRef.current?.select());
  };

  useEffect(() => {
    if (open && !floating) listRef.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  // Danh sách nổi bám theo ô nhập khi cuộn hoặc đổi kích thước cửa sổ.
  useLayoutEffect(() => {
    if (!open || !floating) return undefined;
    const update = () => setFloatingStyle(getFloatingStyle(inputRef.current));
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, floating]);

  useEffect(() => {
    if (open && activeIndex >= 0) {
      document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  const handleChange = (e) => {
    const text = e.target.value;
    const next = text ? options.filter((o) => matchesSearch(getSearchText(o), text)) : options;
    setQuery(text);
    setActiveIndex(findEnabled(next, 0, 1));
    setOpen(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next = findEnabled(filtered, activeIndex + step, step);
      if (next >= 0) setActiveIndex(next);
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (filtered[activeIndex]) choose(filtered[activeIndex]);
    } else if (e.key === 'Escape' && open) {
      // Chỉ đóng danh sách, không đóng hộp thoại chứa nó.
      e.preventDefault();
      e.stopPropagation();
      closeList();
    }
  };

  const list = (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      hidden={!open}
      style={floating ? floatingStyle ?? undefined : undefined}
      // Giữ focus ở ô nhập khi bấm hoặc cuộn danh sách.
      onMouseDown={(e) => e.preventDefault()}
      className={`overflow-y-auto rounded-md border border-line-strong bg-surface p-1 ${
        floating ? 'fixed z-50 text-left shadow-lg' : 'mt-1 max-h-56'
      }`}
    >
      {open && loading && <li className="px-2 py-2 text-fg-muted">Đang tải...</li>}
      {open && !loading && filtered.length === 0 && (
        <li className="px-2 py-2 text-fg-muted">{emptyMessage}</li>
      )}
      {open &&
        !loading &&
        filtered.map((option, index) => {
          const disabled = isDisabled(option);
          return (
            <li
              key={getKey(option)}
              id={optionId(index)}
              role="option"
              aria-selected={getLabel(option) === value}
              aria-disabled={disabled || undefined}
              onClick={() => choose(option)}
              onMouseMove={() => !disabled && setActiveIndex(index)}
              className={`rounded px-2 py-2 ${
                disabled ? 'cursor-not-allowed text-fg-muted' : 'cursor-pointer'
              } ${index === activeIndex ? 'bg-subtle' : ''}`}
            >
              <span className="block break-words font-medium">{getLabel(option)}</span>
              {getDescription && (
                <span className="block text-xs text-fg-muted">
                  {getDescription(option)}
                  {disabled && disabledHint && ` · ${disabledHint}`}
                </span>
              )}
            </li>
          );
        })}
    </ul>
  );

  return (
    <div>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          aria-label={ariaLabel}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          autoComplete="off"
          spellCheck="false"
          value={query ?? value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={(e) => e.target.select()}
          onClick={(e) => {
            if (!open) e.target.select();
            openList();
          }}
          onBlur={closeList}
          placeholder={placeholder}
          className={`input-field truncate pr-9 ${inputClassName}`}
        />
        <ChevronDown
          className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </div>

      {/* Đưa ra body để không bị bảng hay khối bao ngoài cắt */}
      {floating ? createPortal(list, document.body) : list}
    </div>
  );
}

export default Combobox;
