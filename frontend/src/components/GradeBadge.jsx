import { GRADE_STYLES } from '../utils/grades';

function GradeBadge({ letter }) {
  return (
    <span
      className={`num inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded border px-1.5 text-xs font-semibold ${
        GRADE_STYLES[letter] || 'border-line bg-subtle text-fg-muted'
      }`}
    >
      {letter}
    </span>
  );
}

export default GradeBadge;
