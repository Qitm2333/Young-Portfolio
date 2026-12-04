import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { Weekdays } from '../inline-notes/weekdays';
import { makeInlineMotion } from '../inline-notes/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { SoftText, type SoftTextHandle } from '../inline-notes/SoftText';

const DAYS = [
  { action: 'daydream', symbol: '🌙' },
  { action: 'keep.going', symbol: '✨' },
  { action: 'breathe', symbol: '🫧' },
  { action: 'wander', symbol: '☀️' },
  { action: 'play', symbol: '🎵' },
];
const ACTIONS = DAYS.map(day => day.action);

/** A diagonal reply to the live weekday, using the original M-2 symbol motion. */
export function WeekdayEdition(props: ComponentProps<typeof Weekdays>) {
  const [day, setDay] = useState(() => Math.max(0, Math.min(4, Number(new URLSearchParams(location.search).get('day')) || 0)));
  const initialDay = useRef(day);
  const host = useRef<HTMLDivElement>(null);
  const symbol = useRef<HTMLSpanElement>(null);
  const action = useRef<SoftTextHandle>(null);
  const motion = useMemo(() => makeInlineMotion(96), []);
  useLayoutEffect(() => {
    if ((props.paused || props.reduced) && symbol.current) {
      symbol.current.querySelector<HTMLElement>('.symbol-emoji')!.textContent = DAYS[day].symbol;
    }
  }, [day, props.paused, props.reduced, props.seek]);
  const paint = (time: number) => {
    const local = time % 9600;
    const node = symbol.current;
    if (!node) return;
    const age = local >= 3950 ? local - 3950 : time >= 9600 ? local - 3950 + 9600 : -1;
    const frame = motion.frame(props.reduced ? 1000 : age, 1200, props.reduced);
    node.style.width = `${frame.width}px`;
    node.dataset.active = String(frame.active);
    node.querySelectorAll('path').forEach(path => path.setAttribute('d', frame.path));
    const emoji = node.querySelector<HTMLElement>('.symbol-emoji')!;
    // Change the set only while its symbol is shut, never swap a visible glyph.
    if (frame.reveal < .01 || props.reduced) emoji.textContent = DAYS[day].symbol;
    emoji.style.opacity = String(frame.reveal);
  };
  useArtClock({ active: props.active, paused: props.paused, reduced: props.reduced,
    seek: props.seek, initialTime: props.initialTime, paint, stats: host });
  const rest = motion.frame(-1, 0);
  const replySymbol = <span className="inline-symbol weekday-reply-symbol" aria-hidden="true" ref={symbol}
      style={{ width: rest.width, height: motion.height }}>
      <svg className="symbol-contour" width="100%" height="100%"><g className="symbol-centre"><g
        transform={`scale(${motion.scale})`} fill="none" stroke="currentColor" strokeWidth={1.65 / motion.scale}
        strokeLinecap="round" strokeLinejoin="round">
        <path d={rest.path} /><path d={rest.path} transform="rotate(180)" />
      </g></g></svg>
      <span className="symbol-emoji" style={{ fontSize: motion.emojiSize }}>{DAYS[initialDay.current].symbol}</span>
    </span>;
  return <div className="weekday-edition" ref={host}>
    <div className="weekday-primary"><Weekdays {...props} onDayChange={setDay} softDayChanges onDayFrame={frame => action.current?.paint(frame)} /></div>
    <div className="weekday-reply" aria-label={`Else, ${DAYS[day].action}`}>
      <div><span className="code-keyword">else</span> {'{'}</div>
      <div className="weekday-reply-action"><SoftText ref={action} labels={ACTIONS} initial={initialDay.current} />{replySymbol}</div>
      <div className="weekday-reply-end">{'}'}</div>
    </div>
  </div>;
}
