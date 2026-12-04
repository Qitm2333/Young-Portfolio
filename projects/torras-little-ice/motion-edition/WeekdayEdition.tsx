import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { Weekdays } from '../inline-notes/weekdays';
import { makeInlineMotion } from '../inline-notes/motion';
import { useArtClock } from '../inline-notes/useArtClock';

const DAYS = [
  { action: 'daydream', symbols: ['☕️', '💭', '🌙'] },
  { action: 'keep.going', symbols: ['☕️', '🎧', '✨'] },
  { action: 'breathe', symbols: ['🍃', '☕️', '🫧'] },
  { action: 'wander', symbols: ['✨', '🦋', '☀️'] },
  { action: 'play', symbols: ['🍒', '🪩', '🎵'] },
];
const SIZES = [58, 78, 96];
const STARTS = [750, 2350, 3950];

/** A diagonal reply to the live weekday, using the original M-2 symbol motion. */
export function WeekdayEdition(props: ComponentProps<typeof Weekdays>) {
  const [day, setDay] = useState(() => Math.max(0, Math.min(4, Number(new URLSearchParams(location.search).get('day')) || 0)));
  const initialDay = useRef(day);
  const host = useRef<HTMLDivElement>(null);
  const symbols = useRef(new Map<number, HTMLSpanElement>());
  const motions = useMemo(() => SIZES.map(makeInlineMotion), []);
  useLayoutEffect(() => {
    if (props.paused || props.reduced) symbols.current.forEach((node, index) => {
      node.querySelector<HTMLElement>('.symbol-emoji')!.textContent = DAYS[day].symbols[index];
    });
  }, [day, props.paused, props.reduced, props.seek]);
  const paint = (time: number) => {
    const local = time % 9600;
    motions.forEach((motion, index) => {
      const node = symbols.current.get(index);
      if (!node) return;
      const start = STARTS[index];
      const age = local >= start ? local - start : time >= 9600 ? local - start + 9600 : -1;
      const frame = motion.frame(props.reduced ? 1000 : age, 1200, props.reduced);
      node.style.width = `${frame.width}px`;
      node.dataset.active = String(frame.active);
      node.querySelectorAll('path').forEach(path => path.setAttribute('d', frame.path));
      const emoji = node.querySelector<HTMLElement>('.symbol-emoji')!;
      // Change the set only while its symbol is shut, never swap a visible glyph.
      if (frame.reveal < .01 || props.reduced) emoji.textContent = DAYS[day].symbols[index];
      emoji.style.opacity = String(frame.reveal);
    });
  };
  useArtClock({ active: props.active, paused: props.paused, reduced: props.reduced,
    seek: props.seek, initialTime: props.initialTime, paint, stats: host });
  const symbol = (index: number) => {
    const motion = motions[index];
    const rest = motion.frame(-1, 0);
    return <span className={`inline-symbol weekday-reply-symbol reply-symbol-${index}`} aria-hidden="true"
      ref={node => { if (node) symbols.current.set(index, node); else symbols.current.delete(index); }}
      style={{ width: rest.width, height: motion.height }}>
      <svg className="symbol-contour" width="100%" height="100%"><g className="symbol-centre"><g
        transform={`scale(${motion.scale})`} fill="none" stroke="currentColor" strokeWidth={1.65 / motion.scale}
        strokeLinecap="round" strokeLinejoin="round">
        <path d={rest.path} /><path d={rest.path} transform="rotate(180)" />
      </g></g></svg>
      <span className="symbol-emoji" style={{ fontSize: motion.emojiSize }}>{DAYS[initialDay.current].symbols[index]}</span>
    </span>;
  };
  return <div className="weekday-edition" ref={host}>
    <div className="weekday-primary"><Weekdays {...props} onDayChange={setDay} /></div>
    <div className="weekday-echo echo-first">{symbol(0)}</div>
    <div className="weekday-echo echo-second">{symbol(1)}</div>
    <div className="weekday-reply" aria-label={`Else, ${DAYS[day].action}`}>
      <div><span className="code-keyword">else</span> {'{'}</div>
      <div className="weekday-reply-action"><span>{DAYS[day].action}</span>{symbol(2)}</div>
      <div className="weekday-reply-end">{'}'}</div>
    </div>
  </div>;
}
