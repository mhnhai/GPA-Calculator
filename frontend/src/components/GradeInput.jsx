import { useRef, useState } from 'react';
import Dropdown from './Dropdown';
import { GRADE_STYLES } from '../utils/grades';

/** Chuyển sang ô điểm kế trước hoặc kế sau trong cùng vùng data-grade-scope. */
const focusSibling = (element, step) => {
  const scope = element.closest('[data-grade-scope]');
  if (!scope) return;
  const cells = [...scope.querySelectorAll('[data-grade-cell]')];
  const index = cells.indexOf(element);
  // Ô của dòng nhập không nằm trong danh sách: chỉ đi ngược lên môn cuối.
  if (index < 0) {
    if (step < 0) cells[cells.length - 1]?.focus();
    return;
  }
  const next = cells[index + step];
  if (next) next.focus();
  else if (step > 0) scope.querySelector('[data-grade-end] input')?.focus();
};

/**
 * Ô chọn điểm chữ. Chọn trong danh sách là lưu ngay (mở bằng cách bấm, Space hoặc mũi tên).
 * Khi danh sách đóng: gõ chữ (và dấu +) đổi lựa chọn, Enter / Shift+Enter lưu rồi xuống
 * hoặc lên một môn, Tab lưu rồi sang ô kế, Esc trả lại điểm cũ.
 *
 * onCommit(letter) được gọi khi điểm đổi; trả về promise nếu việc lưu cần thời gian.
 * Ô không bị khóa trong lúc lưu để không mất focus. Truyền onEnter cho ô của dòng nhập:
 * Enter giao điểm cho onEnter (nơi gọi tự giữ giá trị), không chuyển dòng.
 */
function GradeInput({ value, options, onCommit, onEnter, ariaLabel, className = '', id }) {
  const [draft, setDraft] = useState(null); // null: đang hiện giá trị đã lưu
  const draftRef = useRef(null);
  const sentRef = useRef(null);

  const updateDraft = (next) => {
    draftRef.current = next;
    setDraft(next);
  };

  const shown = draft ?? value;

  const commit = async (letter) => {
    if (!letter || letter === (sentRef.current ?? value)) {
      if (sentRef.current === null) updateDraft(null);
      return;
    }
    sentRef.current = letter;
    updateDraft(letter);
    try {
      await onCommit(letter);
    } finally {
      // Chỉ lần gửi mới nhất được trả ô về giá trị đã lưu.
      if (sentRef.current === letter) {
        sentRef.current = null;
        if (draftRef.current === letter) updateDraft(null);
      }
    }
  };

  const commitDraft = () => {
    if (draftRef.current !== null) commit(draftRef.current);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (onEnter && !e.shiftKey) {
        updateDraft(null);
        onEnter(shown);
        return;
      }
      commitDraft();
      focusSibling(e.currentTarget, e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape' && draftRef.current !== null) {
      e.preventDefault();
      updateDraft(null);
    } else if (e.key.length === 1 && e.key !== ' ') {
      e.preventDefault();
      const letter = e.key === '+' ? `${shown.replace('+', '')}+` : e.key.toUpperCase();
      if (options.some((option) => option.letter === letter)) updateDraft(letter);
    }
  };

  return (
    <Dropdown
      id={id}
      data-grade-cell={onEnter ? undefined : true}
      value={shown}
      options={options.map((option) => ({
        value: option.letter,
        label: option.letter,
        description: `Hệ 4: ${option.point.toFixed(1)}`,
      }))}
      onChange={commit}
      onKeyDown={handleKeyDown}
      onBlur={commitDraft}
      placeholder="–"
      ariaLabel={ariaLabel}
      className={`!inline-block align-middle ${className}`}
      buttonClassName={`h-10 w-full rounded border pl-2 pr-6 text-center text-base font-bold focus:!border-fg focus:!bg-highlight focus:!text-highlight-fg focus:outline-none focus:ring-1 focus:ring-fg sm:h-9 ${
        GRADE_STYLES[shown] || 'border-control bg-surface text-fg'
      }`}
      iconClassName="right-1.5 h-3.5 w-3.5"
      minListWidth={128}
    />
  );
}

export default GradeInput;
