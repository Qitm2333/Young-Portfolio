import { useEffect, useRef, type RefObject } from 'react';

/** Each artwork keeps its own clock when another tab or browser window is active. */
export function useArtClock({ active, paused, reduced, seek, initialTime, paint, stats }: {
  active: boolean; paused: boolean; reduced: boolean; seek: number; initialTime: number;
  paint: (time: number) => void;
  stats?: RefObject<HTMLElement | null>;
}) {
  const clock = useRef(initialTime);
  const render = useRef(paint);
  render.current = paint;
  useEffect(() => { clock.current = seek; render.current(clock.current); }, [seek]);
  useEffect(() => {
    let raf = 0;
    let previous = 0;
    let frames = 0, elapsed = 0, painting = 0, slow = 0;
    const tick = (now: number) => {
      if (previous) {
        const delta = now - previous;
        clock.current += Math.min(64, delta);
        elapsed += delta; if (delta > 40) slow++;
      }
      previous = now;
      const start = performance.now();
      render.current(clock.current);
      painting += performance.now() - start;
      if (++frames >= 120) {
        if (stats?.current) {
          stats.current.dataset.frameMs = (elapsed / (frames - 1)).toFixed(2);
          stats.current.dataset.paintMs = (painting / frames).toFixed(3);
          stats.current.dataset.slowFrames = String(slow);
        }
        frames = 0; elapsed = painting = slow = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    const resume = () => {
      cancelAnimationFrame(raf); previous = 0;
      render.current(clock.current);
      if (active && !paused && !reduced && !document.hidden) raf = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', resume); resume();
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resume); };
  }, [active, paused, reduced]);
  return clock;
}
