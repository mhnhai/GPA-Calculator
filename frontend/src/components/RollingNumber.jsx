import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const DELTA_VISIBLE_MS = 3500;

// Tăng thì chữ số mới đi từ dưới lên, giảm thì từ trên xuống.
const DIGIT_VARIANTS = {
  enter: (direction) => ({ y: `${direction * 100}%` }),
  center: { y: '0%' },
  exit: (direction) => ({ y: `${direction * -100}%` }),
};

function Digit({ char, direction, delay }) {
  return (
    <span className="inline-grid h-[1em] overflow-hidden">
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={char}
          custom={direction}
          variants={DIGIT_VARIANTS}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'spring', stiffness: 260, damping: 28, delay }}
          className="col-start-1 row-start-1 block leading-none"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Số GPA lăn từng chữ số khi giá trị thay đổi, kèm mức chênh hiện vài giây ngay bên dưới.
 * Đặt trong khối còn khoảng trống phía dưới cho mức chênh.
 */
function RollingNumber({ value, className = '' }) {
  const reduceMotion = useReducedMotion();
  const text = value.toFixed(2);
  const [change, setChange] = useState({ text, direction: 1, delta: 0, version: 0 });
  const [showDelta, setShowDelta] = useState(false);

  // Cập nhật ngay trong lúc render để chữ số biết hướng lăn từ lần vẽ đầu tiên.
  if (change.text !== text) {
    const delta = Number(text) - Number(change.text);
    setChange({ text, direction: delta > 0 ? 1 : -1, delta, version: change.version + 1 });
  }

  useEffect(() => {
    if (change.version === 0) return undefined;
    setShowDelta(true);
    const timer = setTimeout(() => setShowDelta(false), DELTA_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [change.version]);

  const delta = `${change.delta > 0 ? '+' : '−'}${Math.abs(change.delta).toFixed(2)}`;

  return (
    <span className={`figure relative inline-block ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {reduceMotion
          ? text
          : [...text].map((char, index) =>
              char === '.' ? (
                <span key="dot" className="leading-none">
                  .
                </span>
              ) : (
                <Digit
                  // Đếm vị trí từ phải sang để chữ số giữ nguyên chỗ.
                  key={text.length - index}
                  char={char}
                  direction={change.direction}
                  delay={index * 0.04}
                />
              ),
            )}
      </span>
      <span role="status" className="absolute left-0 top-full">
        {showDelta && (
          <span className="mt-1.5 block whitespace-nowrap text-sm font-bold leading-none [font-stretch:100%]">
            {delta}
            <span className="sr-only"> so với trước</span>
          </span>
        )}
      </span>
    </span>
  );
}

export default RollingNumber;
