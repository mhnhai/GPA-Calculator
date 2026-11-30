import { useEffect } from 'react';
import { motion, animate, useMotionValue, useTransform, useReducedMotion } from 'framer-motion';

/** Số GPA đếm mượt tới giá trị mới khi dữ liệu thay đổi. */
function AnimatedGPA({ value, className = '' }) {
  const reduceMotion = useReducedMotion();
  const motionValue = useMotionValue(value);
  const text = useTransform(motionValue, (v) => v.toFixed(2));

  useEffect(() => {
    if (reduceMotion) {
      motionValue.set(value);
      return undefined;
    }
    const controls = animate(motionValue, value, { duration: 0.4, ease: 'easeOut' });
    return () => controls.stop();
  }, [value, reduceMotion, motionValue]);

  return <motion.span className={`num ${className}`}>{text}</motion.span>;
}

export default AnimatedGPA;
