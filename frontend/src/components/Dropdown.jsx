import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import {
  FLOATING_CLASS,
  LIST_CLASS,
  OPTION_DESCRIPTION_CLASS,
  OPTION_LABEL_CLASS,
  getFloatingStyle,
  optionClass,
} from '../utils/floatingList';

/**
 * Danh sách chọn một giá trị, cùng kiểu hiển thị với Combobox nhưng không gõ để lọc.
 * Bấm, Enter, Space hoặc mũi tên để mở; Enter chọn; Esc đóng.
 *
 * options: [{ value, label, description? }]. onKeyDown chạy trước khi danh sách đóng xử lý
 * phím; gọi preventDefault để thay hành vi mặc định.
 */
function Dropdown({
  value,
  options,
  onChange,
  onKeyDown,
  placeholder,
  ariaLabel,
  className = '',
  buttonClassName = 'input-field pl-3 pr-9 text-left',
  iconClassName = 'right-3 h-4 w-4',
  minListWidth = 0,
  ...buttonProps
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [floatingStyle, setFloatingStyle] = useState(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const optionId = (index) => `${listId}-${index}`;
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  const openList = () => {
    setActiveIndex(Math.max(selectedIndex, 0));
    setOpen(true);
  };

  const choose = (option) => {
    setOpen(false);
    onChange(option.value);
  };

  // Danh sách nổi bám theo nút khi cuộn hoặc đổi kích thước cửa sổ.
  useLayoutEffect(() => {
    if (!open) {
      setFloatingStyle(null);
      return undefined;
    }
    // Cuộn chính danh sách không được tính lại vị trí (và không kéo về mục đang chọn).
    const update = (e) => {
      if (e?.target && listRef.current?.contains(e.target)) return;
      setFloatingStyle(getFloatingStyle(buttonRef.current, minListWidth));
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, minListWidth]);

  // Chỉ cuộn trong danh sách (không cuộn trang), và chỉ khi mở xong hoặc đổi mục đang trỏ.
  const positioned = floatingStyle !== null;
  useEffect(() => {
    const list = listRef.current;
    const item = open && positioned && activeIndex >= 0
      ? document.getElementById(optionId(activeIndex))
      : null;
    if (!list || !item) return;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
    }
  }, [open, activeIndex, positioned]);

  const handleKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!open) {
      onKeyDown?.(e);
      if (!e.defaultPrevented && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = activeIndex + (e.key === 'ArrowDown' ? 1 : -1);
      if (options[next]) setActiveIndex(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (options[activeIndex]) choose(options[activeIndex]);
    } else if (e.key === 'Escape') {
      // Chỉ đóng danh sách, không đóng hộp thoại chứa nó.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    } else if (e.key.length === 1) {
      // Gõ chữ cái đầu để nhảy tới mục; ưu tiên mục trùng hẳn.
      e.preventDefault();
      const typed = e.key.toLowerCase();
      const exact = options.findIndex((option) => option.label.toLowerCase() === typed);
      const index =
        exact >= 0
          ? exact
          : options.findIndex((option) => option.label.toLowerCase().startsWith(typed));
      if (index >= 0) setActiveIndex(index);
    }
  };

  return (
    <span className={`relative block ${className}`}>
      <button
        {...buttonProps}
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        value={value}
        onClick={() => {
          buttonRef.current.focus();
          if (open) setOpen(false);
          else openList();
        }}
        onKeyDown={handleKeyDown}
        onBlur={(e) => {
          setOpen(false);
          buttonProps.onBlur?.(e);
        }}
        className={`peer cursor-pointer truncate ${buttonClassName}`}
      >
        {selected ? selected.label : <span className="opacity-70">{placeholder}</span>}
      </button>
      <ChevronDown
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-fg-muted transition-transform duration-150 peer-focus:text-highlight-fg ${iconClassName} ${
          open ? 'rotate-180' : ''
        }`}
        aria-hidden="true"
      />

      {/* Đưa ra body để không bị bảng hay hộp thoại cắt */}
      {createPortal(
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          hidden={!open}
          style={floatingStyle ?? undefined}
          // Giữ focus ở nút khi bấm hoặc cuộn danh sách.
          onMouseDown={(e) => e.preventDefault()}
          className={`${LIST_CLASS} ${FLOATING_CLASS}`}
        >
          {open &&
            options.map((option, index) => (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={option.value === value}
                data-value={option.value}
                onClick={() => choose(option)}
                onMouseMove={() => setActiveIndex(index)}
                className={optionClass({ active: index === activeIndex })}
              >
                <span className={OPTION_LABEL_CLASS}>{option.label}</span>
                {option.description && (
                  <span className={OPTION_DESCRIPTION_CLASS}>{option.description}</span>
                )}
              </li>
            ))}
        </ul>,
        document.body,
      )}
    </span>
  );
}

export default Dropdown;
