import { forwardRef, useImperativeHandle, useMemo, useRef, type ReactNode } from 'react';
import { makeInlineMotion } from '../inline-notes/motion';
import type { WeekdayFrame } from '../inline-notes/weekdays';

/** The adjacent fragments share the line's actual width, including its spring. */
export function CodeLine({ children, before, after, className = '' }: {
  children: ReactNode; before: ReactNode; after: ReactNode; className?: string;
}) {
  return <div className={`weekday-program-line ${className}`}><span className="weekday-line-content">
    <span className="weekday-line-neighbour neighbour-before" aria-hidden="true">{before}</span>
    {children}
    <span className="weekday-line-neighbour neighbour-after" aria-hidden="true">{after}</span>
  </span></div>;
}

export type WeekdayFieldHandle = { paint: (clock: WeekdayFrame, reduced?: boolean) => void };

/** Quiet, unexecuted branches form the paper around the current if / else. */
export const WeekdayField = forwardRef<WeekdayFieldHandle>(function WeekdayField(_, ref) {
  const symbol = useRef<HTMLSpanElement>(null);
  const motion = useMemo(() => makeInlineMotion(48), []);
  const rest = motion.frame(-1, 0);
  useImperativeHandle(ref, () => ({
    paint(clock, reduced = false) {
      const node = symbol.current;
      if (!node) return;
      // One secondary output follows the same clock, later in the execution.
      const openingAt = clock.openingAt + 660;
      const hold = Math.max(0, clock.closingAt - openingAt - motion.sampler.openDuration);
      const age = clock.time < clock.closingAt ? clock.time - openingAt
        : motion.sampler.openDuration + hold
          + (clock.time - clock.closingAt) * motion.sampler.closeDuration / clock.closeDuration;
      const frame = motion.frame(reduced ? 1000 : age, hold, reduced);
      node.style.width = `${frame.width}px`;
      node.querySelectorAll('path').forEach(path => path.setAttribute('d', frame.path));
      const glyph = node.querySelector<HTMLElement>('.symbol-emoji')!;
      // Crop at the real inner edge, so the small output never crosses a line.
      glyph.style.clipPath = `inset(0 ${Math.max(0, (frame.width - Math.max(0, frame.innerEdge * motion.scale * 2 - 6)) / 2)}px)`;
      glyph.style.opacity = String(frame.reveal);
    },
  }), [motion]);
  const output = <span ref={symbol} className="inline-symbol weekday-field-symbol" style={{ width: rest.width, height: motion.height }}>
    <svg className="symbol-contour" width="100%" height="100%"><g className="symbol-centre"><g
      transform={`scale(${motion.scale})`} fill="none" stroke="currentColor" strokeWidth={1.65 / motion.scale}
      strokeLinecap="round" strokeLinejoin="round">
      <path d={rest.path} /><path d={rest.path} transform="rotate(180)" />
    </g></g></svg>
    <span className="symbol-emoji" style={{ fontSize: motion.emojiSize, opacity: 0 }}>🌱</span>
  </span>;
  return <div className="weekday-paper weekday-program" aria-hidden="true">
    <div className="weekday-paper-row paper-top-edge">{'yesterday.save();  // leave a little room for tomorrow'}</div>
    <div className="weekday-paper-row paper-top">{'const week = [ "MON", "TUE", "WED", "THU", "FRI" ];'}</div>
    <div className="weekday-paper-row paper-middle-one">{'else if (day === "TUESDAY") { keep.going(); }'}</div>
    <div className="weekday-paper-row paper-middle-two"><span>{'  small.steps += '}</span>{output}<span>{';  // one thing at a time'}</span></div>
    <div className="weekday-paper-row paper-middle-three">{'// WEDNESDAY: '}<em>halfway there</em>{';  breathe.in();'}</div>
    <div className="weekday-paper-row paper-bottom"><span className="weekday-line-neighbour neighbour-before">{'// a little more room'}</span><span className="weekday-signature">{'// vibe design'}</span>{'  plans.clear();  '}<em>see you outside</em></div>
    <div className="weekday-paper-row paper-bottom-edge">{'// tomorrow can wait;  return a little more room;'}</div>
  </div>;
});
