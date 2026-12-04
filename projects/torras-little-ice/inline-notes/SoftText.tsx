import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import './softText.css';

export type SoftTextFrame = { from: number; to: number; progress: number };
export type SoftTextHandle = { paint: (frame: SoftTextFrame) => void };
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

/** Sampled by the artwork clock, so blur, width, pause and seeking stay together. */
export const SoftText = forwardRef<SoftTextHandle, { labels: string[]; initial: number }>(function SoftText({ labels, initial }, ref) {
  const host = useRef<HTMLSpanElement>(null);
  const widths = useRef<number[]>([]);
  const current = useRef<SoftTextFrame>({ from: initial, to: initial, progress: 1 });
  const paint = (frame: SoftTextFrame) => {
    current.current = frame;
    const root = host.current;
    if (!root || !widths.current.length) return;
    const progress = frame.from === frame.to ? 1 : Math.max(0, Math.min(1, frame.progress));
    const mix = smooth(progress);
    root.style.width = `${widths.current[frame.from] + (widths.current[frame.to] - widths.current[frame.from]) * mix}px`;
    root.dataset.progress = progress.toFixed(3);
    root.dataset.from = labels[frame.from];
    root.dataset.to = labels[frame.to];
    [...root.children].forEach((child, index) => {
      const layer = child as HTMLSpanElement;
      const incoming = index === frame.to;
      const outgoing = index === frame.from && frame.from !== frame.to;
      const opacity = incoming ? smooth((progress - .22) / .78) : outgoing ? 1 - smooth(progress / .78) : 0;
      const blur = incoming ? (1 - mix) * 6 : outgoing ? mix * 6 : 0;
      layer.style.opacity = String(opacity);
      layer.style.filter = blur > .01 ? `blur(${blur}px)` : 'none';
      layer.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    });
  };
  useImperativeHandle(ref, () => ({ paint }));
  useLayoutEffect(() => {
    const root = host.current!;
    const measure = () => {
      widths.current = [...root.children].map(child => parseFloat(getComputedStyle(child).width));
      paint(current.current);
    };
    const observer = new ResizeObserver(measure);
    [...root.children].forEach(child => observer.observe(child));
    measure();
    return () => observer.disconnect();
  }, [labels]);
  return <span className="soft-text" ref={host} aria-hidden="true">
    {labels.map((label, index) => <span key={label} style={{ opacity: index === initial ? 1 : 0 }}>{label}</span>)}
  </span>;
});
