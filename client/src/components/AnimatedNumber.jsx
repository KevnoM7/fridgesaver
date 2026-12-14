import { useEffect, useRef, useState } from 'react';

// Counts up to the value; shows the final number straight away if the user prefers reduced motion.
export default function AnimatedNumber({ value }) {
  const [shown, setShown] = useState(typeof value === 'number' ? 0 : value);
  const frame = useRef(0);

  useEffect(() => {
    if (typeof value !== 'number') { setShown(value); return undefined; }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(value); return undefined; }
    const from = typeof shown === 'number' ? shown : 0;
    const start = performance.now();
    const duration = 650;
    const tick = (time) => {
      const progress = Math.min(1, (time - start) / duration);
      setShown(Math.round(from + (value - from) * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <>{shown ?? '—'}</>;
}
