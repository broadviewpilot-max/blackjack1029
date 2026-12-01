import { useEffect, useRef, useState } from 'react';

/**
 * MI-13: count up to `target` over `duration` ms (ease-out). Decreases and duration 0 jump at once.
 * Only transform-free text changes; the final value is always the source of truth.
 */
export function useCountUp(target: number, duration: number): number {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  useEffect(() => {
    const from = shownRef.current;
    if (from === target) return;
    let raf = 0;
    if (duration <= 0 || target < from) {
      raf = requestAnimationFrame(() => {
        shownRef.current = target;
        setShown(target);
      });
      return () => cancelAnimationFrame(raf);
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const v = p >= 1 ? target : Math.round(from + (target - from) * (1 - (1 - p) ** 3));
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return duration > 0 && target > shown ? shown : target;
}
