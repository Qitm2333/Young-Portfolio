import { useMemo, useRef, useState, type ComponentProps } from 'react';
import { Weekdays, type WeekdayFrame } from '../inline-notes/weekdays';
import { makeInlineMotion } from '../inline-notes/motion';
import { SoftText, type SoftTextHandle } from '../inline-notes/SoftText';
import { CodeLine, WeekdayField, type WeekdayFieldHandle } from './WeekdayField';

const DAYS = [
  { energy: '2%', plans: 'five more minutes', pace: 'slow', take: 'a little break', action: 'daydream', symbol: '🌙' },
  { energy: '38%', plans: 'one thing at a time', pace: 'steady', take: 'one small step', action: 'keep.going', symbol: '🌱' },
  { energy: '50%', plans: 'a tiny reset', pace: 'easy', take: 'a deep breath', action: 'breathe', symbol: '🫧' },
  { energy: '78%', plans: 'somewhere new', pace: 'curious', take: 'a little detour', action: 'wander', symbol: '☀️' },
  { energy: '100%', plans: 'no more plans', pace: 'off duty', take: 'the evening off', action: 'play', symbol: '🎵' },
];
const LABELS = {
  energy: DAYS.map(day => `"${day.energy}"`),
  plans: DAYS.map(day => `"${day.plans}"`),
  pace: DAYS.map(day => `"${day.pace}"`),
  take: DAYS.map(day => `"${day.take}"`),
  action: DAYS.map(day => day.action),
};
type Field = keyof typeof LABELS;
const DELAYS: Record<Field, number> = { energy: 80, plans: 160, pace: 240, take: 320, action: 360 };
const OUTPUT_DELAY = 180;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** The active branches sit inside a continuous, quieter code field. */
export function WeekdayEdition(props: ComponentProps<typeof Weekdays>) {
  const [day, setDay] = useState(() => Math.max(0, Math.min(4, Number(new URLSearchParams(location.search).get('day')) || 0)));
  const initialDay = useRef(day);
  const host = useRef<HTMLDivElement>(null);
  const symbol = useRef<HTMLSpanElement>(null);
  const fields = useRef<Partial<Record<Field, SoftTextHandle>>>({});
  const paper = useRef<WeekdayFieldHandle>(null);
  const motion = useMemo(() => makeInlineMotion(52), []);
  const paint = (clock: WeekdayFrame) => {
    paper.current?.paint(clock, props.reduced);
    for (const field of Object.keys(LABELS) as Field[]) {
      fields.current[field]?.paint({ ...clock, progress: props.reduced ? 1 : clamp((clock.time - DELAYS[field]) / 520) });
    }
    const openingAt = clock.openingAt + OUTPUT_DELAY;
    const hold = Math.max(0, clock.closingAt - openingAt - motion.sampler.openDuration);
    const age = clock.time < clock.closingAt ? clock.time - openingAt
      : motion.sampler.openDuration + hold
        + (clock.time - clock.closingAt) * motion.sampler.closeDuration / clock.closeDuration;
    if (host.current) {
      host.current.dataset.time = String(clock.time);
      host.current.dataset.openingAt = String(clock.openingAt);
      host.current.dataset.closingAt = String(clock.closingAt);
      host.current.dataset.duration = String(clock.duration);
      host.current.dataset.day = String(clock.to);
      host.current.dataset.phase = clock.time < openingAt ? 'rest'
        : clock.time < motion.sampler.openDuration + openingAt ? 'opening'
        : clock.time < clock.closingAt ? 'hold' : clock.time < clock.duration - 120 ? 'closing' : 'rest';
    }
    const node = symbol.current;
    if (!node) return;
    const frame = motion.frame(props.reduced ? 1000 : age, hold, props.reduced);
    node.style.width = `${frame.width}px`;
    node.dataset.active = String(frame.active);
    node.querySelectorAll('path').forEach(path => path.setAttribute('d', frame.path));
    const emoji = node.querySelector<HTMLElement>('.symbol-emoji')!;
    if (emoji.textContent !== DAYS[clock.to].symbol) emoji.textContent = DAYS[clock.to].symbol;
    emoji.style.opacity = String(frame.reveal);
  };
  const field = (name: Field) => <SoftText
    ref={handle => { if (handle) fields.current[name] = handle; else delete fields.current[name]; }}
    labels={LABELS[name]} initial={initialDay.current} />;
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
    <WeekdayField ref={paper} />
    <div className="weekday-primary"><Weekdays {...props} onDayChange={setDay} softDayChanges
      leadIn={0} onDayFrame={paint} renderComposition={({ dayControl, face }) => <div className="weekday-code weekday-program" aria-label="If today, a little state of mind">
        <CodeLine className="code-condition" before={'return today;'} after={'// a slow start, perhaps'}><span className="code-keyword">if</span> (<span className="weekday-today">today</span> === <span className="code-day">{dayControl}<span>) {'{'}</span></span></CodeLine>
        <CodeLine className="weekday-indent" before={'sleep();'} after={<>coffee.refill(); <em>// not quite awake</em></>}><span className="weekday-field-name">energy</span><span className="weekday-assignment"> = </span><span className="weekday-energy">{field('energy')}</span><span className="weekday-syntax">;</span></CodeLine>
        <CodeLine className="weekday-indent weekday-plan-line" before={'// later'} after={'// nothing urgent today'}><span className="weekday-field-name">plans</span><span className="weekday-assignment"> = </span><span className="weekday-plans">{field('plans')}</span><span className="weekday-syntax">;</span></CodeLine>
        <CodeLine className="weekday-indent weekday-mood-line" before={'status = idle;'} after={<>let the day <em>find its rhythm</em>;</>}><span className="weekday-mood-key"><span className="weekday-field-name">mood</span><span className="weekday-assignment"> = </span></span>{face}<span className="weekday-syntax">;</span></CodeLine>
        <CodeLine before={'next();'} after={'// no need to do it all at once'}><span className="weekday-syntax">{'}'}</span></CodeLine>
      </div>} /></div>
    <div className="weekday-reply weekday-program" aria-label={`Else, ${DAYS[day].action}`}>
      <CodeLine before={'// THURSDAY: leave the window open;'} after={'next();'}><span className="code-keyword">else</span> {'{'}</CodeLine>
      <CodeLine before={<>a little less hurry; <em>a little more sky</em>;</>} after={'// easy'}><span className="weekday-field-name">pace</span><span className="weekday-assignment"> = </span><span className="weekday-pace">{field('pace')}</span><span className="weekday-syntax">;</span></CodeLine>
      <CodeLine before={'pause.notifications(); // just for a moment'} after={'// breathe'}><span className="weekday-field-name">take</span><span className="weekday-syntax">(</span><span className="weekday-take">{field('take')}</span><span className="weekday-syntax">);</span></CodeLine>
      <CodeLine className="weekday-reply-action" before={<>nothing.to.prove(); <em>nowhere else to be</em>;</>} after={'// stay'}><span className="weekday-action">{field('action')}</span>{replySymbol}<span className="weekday-syntax">;</span></CodeLine>
      <CodeLine before={'// save a little something for yourself'} after={'return;'}><span className="weekday-syntax">{'}'}</span></CodeLine>
    </div>
  </div>;
}
