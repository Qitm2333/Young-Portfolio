import { useMemo, useRef, useState, type ComponentProps } from 'react';
import { Weekdays, type WeekdayFrame } from '../inline-notes/weekdays';
import { makeInlineMotion } from '../inline-notes/motion';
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
  const paint = (clock: WeekdayFrame) => {
    action.current?.paint(clock);
    // Open with the new captions and first face; keep the reply visible through
    // all three expressions, then finish the return alongside the final face.
    const hold = Math.max(0, clock.closingAt - clock.openingAt - motion.sampler.openDuration);
    const age = clock.time < clock.closingAt ? clock.time - clock.openingAt
      : motion.sampler.openDuration + hold
        + (clock.time - clock.closingAt) * motion.sampler.closeDuration / clock.closeDuration;
    if (host.current) {
      host.current.dataset.time = String(clock.time);
      host.current.dataset.openingAt = String(clock.openingAt);
      host.current.dataset.closingAt = String(clock.closingAt);
      host.current.dataset.duration = String(clock.duration);
      host.current.dataset.phase = clock.time < clock.openingAt ? 'rest'
        : clock.time < motion.sampler.openDuration + clock.openingAt ? 'opening'
        : clock.time < clock.closingAt ? 'hold' : clock.time < clock.duration - 120 ? 'closing' : 'rest';
    }
    const node = symbol.current;
    if (!node) return;
    const frame = motion.frame(props.reduced ? 1000 : age, hold, props.reduced);
    node.style.width = `${frame.width}px`;
    node.dataset.active = String(frame.active);
    node.querySelectorAll('path').forEach(path => path.setAttribute('d', frame.path));
    const emoji = node.querySelector<HTMLElement>('.symbol-emoji')!;
    // Days advance only after this reply has closed. Also restore the right
    // glyph when seeking directly into an open reply or changing the format.
    if (emoji.textContent !== DAYS[clock.to].symbol) emoji.textContent = DAYS[clock.to].symbol;
    emoji.style.opacity = String(frame.reveal);
  };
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
    <div className="weekday-primary"><Weekdays {...props} onDayChange={setDay} softDayChanges
      leadIn={0} onDayFrame={paint} /></div>
    <div className="weekday-reply" aria-label={`Else, ${DAYS[day].action}`}>
      <div><span className="code-keyword">else</span> {'{'}</div>
      <div className="weekday-reply-action"><SoftText ref={action} labels={ACTIONS} initial={initialDay.current} />{replySymbol}<span className="weekday-reply-end">{'}'}</span></div>
    </div>
  </div>;
}
