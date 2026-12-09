import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Glass surface with pointer-tracking molten amber border & inner radial spotlight.
 */
export function SpotlightCard({
  children,
  className = '',
  delay = 0,
  ...rest
}) {
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mouse-x', `${x}px`);
    el.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth numeric counter for pricing switches and live telemetry stats.
 */
export function AnimatedCounter({ value, prefix = '', suffix = '', duration = 650 }) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    const startVal = Number(prevValue.current) || 0;
    const endVal = Number(value) || 0;
    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayValue(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevValue.current = endVal;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevValue.current = endVal;
    };
  }, [value, duration]);

  return (
    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}
      {displayValue.toLocaleString()}
      {suffix}
    </span>
  );
}
