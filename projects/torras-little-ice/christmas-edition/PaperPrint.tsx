import { useLayoutEffect, useRef } from 'react';
import { SoftText, type SoftTextHandle } from '../inline-notes/SoftText';
import { weekdayProgress } from '../inline-notes/weekdayTiming';
import { codeLayouts, CodeStudy, codeLabel, type CodeLayout } from './CodeStudies';
import { ChristmasArc, arcLabel, prepareArc } from './ChristmasArc';
import { CodeLine } from '../motion-edition/WeekdayField';
import { useArtClock } from '../inline-notes/useArtClock';
import { Fold, prepareFold, set } from './fold';
import { Greeting, nightPeriod, lampLevel, crownCue, prepareCrown, prepareInsertLight, prepareFace, Verse } from './Night';
import { paperWind, Snow, snowClock, Sparkler } from './Winter';

export const paperLayouts = [
  { id: 'closer', key: 'D', en: 'If / Else', zh: 'If / Else' },
  { id: 'current', key: 'E', en: 'Current', zh: '流动丝带' },
] as const;
type Paper = typeof paperLayouts[number]['id'] | CodeLayout;
export function isPaper(layout: string): layout is Paper {
  return paperLayouts.some(item => item.id === layout) || codeLayouts.some(item => item.id === layout);
}

const scenes = [
  { day: 'CHRISTMAS EVE', light: 'on', plan: 'wait for Santa', mood: '(˶>﹏<˶)', time: 'midnight', note: 'one more cookie', verb: 'leave', gift: '🥛' },
  { day: 'CHRISTMAS', light: 'gold', plan: 'open the presents', mood: '(っ˘ᵕ˘)っ', time: 'morning', note: 'five more minutes', verb: 'unwrap', gift: '🎁' },
  { day: 'DECEMBER 26', light: 'low', plan: 'take the train home', mood: '(づ◡‿◡)づ', time: 'dusk', note: 'i missed you', verb: 'send', gift: '💌' },
];

const fields = {
  day: scenes.map(s => '"' + s.day + '"'),
  energy: scenes.map(s => '"' + s.light + '"'),
  plans: scenes.map(s => '"' + s.plan + '"'),
  pace: scenes.map(s => '"' + s.time + '"'),
  take: scenes.map(s => '"' + s.note + '"'),
  action: scenes.map(s => s.verb),
};
type Field = keyof typeof fields;
type Handles = Partial<Record<Field, SoftTextHandle>>;
function HolidayCode({ layout, wide, initial, handles }: { layout: 'closer' | CodeLayout; wide: boolean; initial: number; handles: Handles }) {
  const field = (name: Field, labels = fields[name]) => <SoftText labels={labels} initial={initial}
    ref={handle => { if (handle) handles[name] = handle; else delete handles[name]; }} />;
  const output = (role: 'mood' | 'gift' | 'snow' | 'extra', delay: number, values?: string[],
    kind: 'face' | 'emoji' | 'text' = role === 'mood' ? 'face' : role === 'gift' ? 'emoji' : 'text') =>
    <svg className={'code-fold insert-' + kind} data-output={role} width="66" height="80">
      <g transform="translate(33 40)"><Fold gift delay={delay} tone={kind === 'face' ? 'strands' : ''}>
        {scenes.map((day, i) => {
          const value = values?.[i] ?? (role === 'snow' ? '❄' : role === 'mood' ? day.mood : day.gift);
          return kind === 'face' ? <Verse key={i} line={value} row={4} index={i} /> :
            <text key={i} dominantBaseline="central" textAnchor="middle">{value}</text>;
        })}
      </Fold></g>
    </svg>;
  const assign = (key: string, value: Field, italic = false) => <>
    <span className="weekday-field-name">{key}</span><span className="weekday-assignment"> = </span>
    <span className={italic ? 'weekday-plans' : 'code-value'}>{field(value)}</span><span className="weekday-syntax">;</span>
  </>;
  const w = wide ? 1440 : 1080, h = wide ? 1080 : 1440;
  return <foreignObject x={-w/2} y={-h/2} width={w} height={h}>
    <div className={'holiday-code is-weekdays' + (wide ? ' format-landscape' : '')}>
      {layout !== 'closer' ? <CodeStudy layout={layout} field={field} output={output} /> : <>
      <div className="weekday-paper weekday-program">
        <div className="tiny-tree"><span>{'// snow += '}</span>{output('snow', 660)}<span>{';  // one flake at a time'}</span></div>
      </div>
      <div className="weekday-primary weekday-program">
        <CodeLine before="return;" after="// 23:58"><span className="code-keyword">if</span>{' ('}<span className="weekday-today">today</span>{' === '}<span className="code-value">{field('day')}</span>{') {'}</CodeLine>
        <CodeLine className="weekday-indent" before="glow();" after={<>// by the <em className="print-aside">window</em></>}>{assign('lights', 'energy')}</CodeLine>
        <CodeLine className="weekday-indent weekday-plan-line" before="// later" after="// no rush">{assign('plans', 'plans', true)}</CodeLine>
        <CodeLine className="weekday-indent weekday-mood-line" before="status = idle;" after="// trying to stay awake"><span className="weekday-field-name">mood</span>{' = '}{output('mood', 0)};</CodeLine>
        <CodeLine before="next();" after="// all through the house, not a sound">{'}'}</CodeLine>
      </div>
      <div className="weekday-reply weekday-program">
        <CodeLine before={<>// a little <em className="print-aside">closer</em>, a little warmer</>} after="next();"><span className="code-keyword">else</span>{' {'}</CodeLine>
        <CodeLine before="the lights are still on; the snow settles;" after="// shh">{assign('time', 'pace')}</CodeLine>
        <CodeLine before="// in familiar handwriting" after="// dear"><span className="weekday-field-name">say</span>(<span className="weekday-take">{field('take')}</span>);</CodeLine>
        <CodeLine before={<>a little something <span className="print-aside">under</span> the tree;</>} after="// xo"><span className="weekday-action">{field('action')}</span>{output('gift', 180)};</CodeLine>
        <CodeLine before="// and all the way home, it snowed" after="return;">{'}'}</CodeLine>
      </div>
      </>}
    </div>
  </foreignObject>;
}

export function paperLabel(layout: Paper, index: number) {
  if (layout === 'current') return arcLabel(index);
  return layout === 'closer' ? Object.values(scenes[index]).join(' ') : codeLabel(layout, index);
}

const codeRule = (wide: boolean) => wide ? 405 : 425;
function CodeFrame({ wide, skylight, next, label }: { wide: boolean; skylight: boolean; next: () => void; label: string }) {
  const rule = codeRule(wide);
  const greeting = wide ? 486 : 595;
  return <>
    <g className="column-side-copy column-margin-copy" aria-hidden="true">
      {!wide && <>
        <text x="-640" y="-680" dominantBaseline="central">the city sounds a little softer tonight. one by one the windows light up.</text>
        <text x="-680" y="-510" dominantBaseline="central">a little frost on the window, a little light left in the sky.</text>
        <text x="-690" y="510" dominantBaseline="central" className="column-copy-italic">one more chair, one more plate, one more story by the fire.</text>
        <text x="-720" y="680" dominantBaseline="central">and for a moment the whole house listens to the falling snow.</text>
      </>}
      <text x="-88" y={-greeting} textAnchor="end" dominantBaseline="central">a little light left on</text>
      <text x="88" y={-greeting} className="column-copy-italic" dominantBaseline="central">for you, all through winter.</text>
      <text x="-225" y={greeting} textAnchor="end" dominantBaseline="central">from all of us to you,</text>
      <text x="225" y={greeting} className="column-copy-italic" dominantBaseline="central">and all our love, from here.</text>
    </g>
    <Greeting offset={greeting} light={skylight} />
    <g className="strands"><g className="print-rule">
      <path d={`M-740 ${-rule}H-62 M62 ${-rule}H740 M-740 ${rule}H740`} />
      {[-1,1].map(side => <path key={side} transform={`translate(${side * 478} ${side * rule})`} d="M-15 -15L15 15M-15 15L15 -15M0 -37V37" />)}
    </g></g>
    <g className="wish-star" transform={'translate(0 ' + -rule + ')'} tabIndex={0} role="button" aria-label={label}
      onClick={next} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } }}>
      {skylight ? <Sparkler /> : <g className="star-light"><g className="star-glyph"><text className="star-base" y="32" textAnchor="middle">*</text></g></g>}
      <circle r="52" fill="transparent" />
    </g>
  </>;
}

// Finish three folds per reading. Only the closed gift gets the extra coast time.
const isCodePoster = (layout: string) => isPaper(layout) && layout !== 'current';
const baseFoldPeriod = 4000;
const baseCodePeriod = 3 * baseFoldPeriod;
export function paperPeriod(layout: string) {
  return isCodePoster(layout) ? baseCodePeriod : nightPeriod;
}

// All staggered rows are open halfway through a code fold.
export function paperPreview(layout: string, fallback: number) {
  return isCodePoster(layout) ? baseFoldPeriod / 2 : fallback;
}

function prepareCode(root: HTMLElement, handles: Handles, wide: boolean, foldPeriod: number, codePeriod: number, layout: 'closer' | CodeLayout) {
  const greeting = root.querySelector<SVGGElement>('.greeting');
  const footerLight = greeting?.querySelector('.greeting-light .sign-off');
  const crown = prepareCrown(root, wide ? 81 : 85, foldPeriod);
  const { wind, add } = paperWind(foldPeriod);
  const page = root.querySelector<SVGSVGElement>('.paper-print')!;
  const bounds = page.getBoundingClientRect();
  const scale = page.viewBox.baseVal.width / (bounds.width || page.viewBox.baseVal.width);
  const outputs = Array.from(root.querySelectorAll<SVGSVGElement>('.code-fold'), svg => {
    const faces = Array.from(svg.querySelectorAll<SVGGElement>('.verse'), prepareFace);
    const fold = svg.querySelector<SVGGElement>('.fold')!;
    const paint = prepareFold(fold, foldPeriod, 250, {
      inertia: svg.dataset.output === 'snow' ? 'inline' : 'one-sided', selectionPeriod: codePeriod, singleReveal: true,
      ifElseHandoff: layout === 'closer',
      animate: (index, age, peak, still) => faces[index]?.(age, peak, still),
    });
    const illuminate = footerLight && prepareInsertLight(fold, paint, foldPeriod);
    const star = svg.dataset.output === 'mood' ? crownCue(paint.timing, codePeriod / foldPeriod) : undefined;
    if (star && footerLight) wind.crown = star;
    const program = footerLight && svg.closest<HTMLElement>('.weekday-program');
    const reflect = (level: number) => program?.style.setProperty('--reflection', Math.round(level * 100) + '%');
    // Measure the fixed endpoint once. The other end travels twice the
    // half-width, to the right in mood and to the left in the reply.
    const side = svg.closest('.weekday-primary') ? 1 : svg.closest('.weekday-reply') ? -1 : 0;
    const box = svg.getBoundingClientRect();
    add(paint, { x: side ? ((side > 0 ? box.left : box.right) - bounds.left - bounds.width / 2) * scale + side * 12 : 0,
      y: (box.top + box.height / 2 - bounds.top - bounds.height / 2) * scale, dx: 1, dy: 0 }, side);
    const anchor = svg.querySelector('g')!;
    return (t: number, still: boolean) => {
      const age = t % foldPeriod;
      const cue = paint.timing[Math.floor(t / codePeriod) % scenes.length];
      illuminate?.(t, still);
      if (star) reflect(crown(age, star.launch, cue.close, still));
      if (svg.dataset.output === 'gift' && greeting) {
        const light = still ? 1 : lampLevel(age, cue.open + 165, cue.close);
        reflect(light);
        if (footerLight) set(footerLight, 'opacity', light.toFixed(3));
        greeting.style.setProperty('--footer-on', light.toFixed(3));
      }
      const half = paint(t, still) + 12;
      set(svg, 'width', String(half * 2));
      set(anchor, 'transform', 'translate(' + half + ' 40)');
    };
  });
  const names = Object.keys(fields) as Field[];
  return (time: number, still: boolean) => {
    const to = Math.floor(time / codePeriod) % scenes.length;
    const from = time < codePeriod ? to : (to + scenes.length - 1) % scenes.length;
    const local = time % codePeriod;
    for (const name of names) handles[name]?.paint({ from, to, progress: still ? 1 : weekdayProgress(local, name) });
    outputs.forEach(draw => draw(time, still));
    return wind;
  };
}

export function PaperPrint({ layout, landscape, skylight, paused, reduced, seek, period, clipDuration, onTime, onWish, next, label }: {
  layout: Paper; landscape: boolean; skylight: boolean; paused: boolean; reduced: boolean; seek: number; period: number; clipDuration?: number; onTime?: (time: number) => void; onWish: (i: number) => void; next: () => void; label: string;
}) {
  const clipEnd = Math.floor(seek / period) * period + (clipDuration ?? Infinity);
  const foldPeriod = isCodePoster(layout) ? period / 3 : period;
  const initialScene = Math.floor(seek / period) % scenes.length;
  const handles = useRef<Handles>({});
  const host = useRef<HTMLElement>(null);
  const width = landscape ? 1440 : 1080, height = landscape ? 1080 : 1440;
  const draw = useRef<(t: number) => void>(() => {});
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek,
    paint: time => draw.current(time), stats: host });
  useLayoutEffect(() => {
    const root = host.current!;
    const snow = snowClock(root, width, height, 0, layout === 'current' ? 0 : -codeRule(landscape));
    const paint = layout !== 'current' ? prepareCode(root, handles.current, landscape, foldPeriod, period, layout) : prepareArc(root, width, height);
    let previous = -1;
    draw.current = elapsed => {
      const time = Math.min(elapsed, clipEnd);
      root.dataset.time = String(time);
      onTime?.(time % period);
      const index = Math.floor(time / period) % scenes.length;
      if (index !== previous) {
        previous = index;
        onWish(index);
      }
      const wind = paint(time, reduced);
      snow(time, reduced ? undefined : wind);
    };
    draw.current(clock.current);
  }, [layout, period, clipEnd, foldPeriod, width, height, landscape, reduced, clock, onTime, onWish, skylight]);
  return <section ref={host} className="edition-column">
    {skylight && <div aria-hidden="true" className={layout === 'current' ? 'pine-skylight arc-skylight' : 'pine-skylight'} />}
    {layout === 'current' && <canvas className="arc-copy" width={width} height={height} aria-hidden="true" />}
    <svg key={skylight ? 'halo' : 'print'} className="column-field paper-print" viewBox={[-width/2, -height/2, width, height].join(' ')}>
      <Snow count={layout !== 'current' ? 98 : 92} />
      {layout !== 'current' ? <>
        <CodeFrame wide={landscape} skylight={skylight} next={next} label={label} />
        <HolidayCode layout={layout} initial={initialScene} wide={landscape} handles={handles.current} />
      </> : <g transform={'translate(' + -width/2 + ' ' + -height/2 + ')'}>
        <ChristmasArc width={width} height={height} halo={skylight} />
      </g>}
    </svg>
  </section>;
}
