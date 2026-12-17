import { weekdayProgress } from './weekdayTiming';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';
import { faceReleaseAt, type FaceRebound } from '../playground/layoutMotion';
import { FaceShow, faceAccent, faceDuration, readFaces, type FaceCue, type FaceEntry } from '../playground/Faces';
import { faceEnvelope, paintFaceClip } from '../playground/faceGeometry';
import { SoftText, type SoftTextFrame, type SoftTextHandle } from './SoftText';
import './weekdays.css';

const SCALE = .64;
const DESIGN_WIDTH = 780;
const DESIGN_HEIGHT = 232;
const FONT_SIZE = 46;
const PADDING = new URLSearchParams(location.search).has('padding')
  ? Math.max(0, Math.min(64, Number(new URLSearchParams(location.search).get('padding')) || 0)) : 32;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;

const WEEK = [
  { name: 'MONDAY', short: 'Mon', faces: [
    { id: 'lounging', text: '∠( ᐛ 」∠)＿ ᶻᶻᶻ', motion: 'breathe' },
    { id: 'sleepy', text: 'ᴗ_ᴗ', motion: 'blink' },
    { id: 'table-flip', text: '(╯°□°)╯︵ ┻━┻', motion: 'wave' },
  ] },
  { name: 'TUESDAY', short: 'Tue', faces: [
    { id: 'peek', text: '˙꒳˙', motion: 'sway' },
    { id: 'tuesday-start', text: 'ᕦ(ò_óˇ)ᕤ', motion: 'bounce' },
    { id: 'running', text: 'ε=ε=┌( >_<)┘', motion: 'dash' },
  ] },
  { name: 'WEDNESDAY', short: 'Wed', faces: [
    { id: 'wednesday-overload', text: '┐(￣ヘ￣)┌', motion: 'sway' },
    { id: 'table-flip', text: '(╯°□°)╯︵ ┻━┻', motion: 'wave' },
    { id: 'wednesday-reset', text: '¯\\_(ツ)_/¯', motion: 'breathe' },
  ] },
  { name: 'THURSDAY', short: 'Thu', faces: [
    { id: 'smile', text: '•̀ᴗ•́', motion: 'sway' },
    { id: 'spell', text: '(∩｀・ω・)⊃━☆ﾟ.*･｡ﾟ', motion: 'wave' },
    { id: 'thursday-ready', text: '٩(ˊᗜˋ*)و', motion: 'bounce' },
  ] },
  { name: 'FRIDAY', short: 'Fri', faces: [
    { id: 'friday-happy', text: 'ヽ(≧▽≦)ﾉ', motion: 'wave' },
    { id: 'friday-dance', text: '♪┏(・o･)┛♪┗(･o・)┓♪', motion: 'bounce' },
    { id: 'friday-free', text: '(ﾉ◕ヮ◕)ﾉ ✧', motion: 'wave' },
  ] },
] satisfies { name: string; short: string; faces: FaceEntry[] }[];
const DAY_LABELS = WEEK.map(day => `"${day.name}"`);

type Sampler = ReturnType<typeof createMotionSampler>;
type Segment = {
  entry: FaceEntry; sampler: Sampler; spread: number; textWidth: number;
  start: number; closingAt: number; end: number; rebound?: FaceRebound;
};
type Scene = { day: number; segments: Segment[]; duration: number };
export type WeekdayFrame = SoftTextFrame & {
  time: number; duration: number; openingAt: number; closingAt: number; closeDuration: number;
};

/** Carry the accepted Face spring through its inward turning point. */
function reboundAt(segment: Segment): FaceRebound {
  const turn = segment.sampler.closingTurnaround;
  const sample = (time: number) => segment.sampler.frame('close', time);
  return { extension: sample(turn).extension, orbit: sample(turn).phaseNow,
    orbitVelocity: (sample(turn + .5).phaseNow - sample(turn - .5).phaseNow) * 1000 };
}

function buildScene(day: number, faces: FaceEntry[][], widths: Map<string, number>, carry?: FaceRebound,
  leadIn = 300): Scene {
  let start = carry ? 0 : leadIn;
  let rebound = carry;
  const segments = faces[day].map((entry, index, entries): Segment => {
    const textWidth = widths.get(entry.text) ?? entry.text.length * FONT_SIZE * .58;
    // Reserve room for both eye dots, the glyph motion, and actual content padding.
    const envelope = faceEnvelope(textWidth, FONT_SIZE * 1.12 * 1.3, entry.motion);
    const contentWidth = Math.max(textWidth + 40, envelope.x * 2 + 24);
    const spread = Math.max(1, ((contentWidth + PADDING * 2) / (2 * SCALE) - innerOffset + 2) / innerSlope);
    const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread });
    const accent = faceAccent(entry);
    const releaseDelay = rebound ? 95 : 0;
    const closingAt = start + Math.max(sampler.openDuration,
      sampler.openingPeak + faceDuration(entry) - accent.peak) + releaseDelay + 150;
    const last = index === entries.length - 1;
    const end = closingAt + (last ? sampler.closeDuration : sampler.closingTurnaround);
    const segment = { entry, sampler, spread, textWidth, start, closingAt, end, rebound };
    rebound = last ? undefined : reboundAt(segment);
    start = end;
    return segment;
  });
  return { day, segments, duration: start + 120 };
}

function sampleScene(scene: Scene, time: number) {
  const index = Math.max(0, scene.segments.findIndex(segment => time < segment.end));
  const segment = time >= scene.segments.at(-1)!.end ? scene.segments.at(-1)! : scene.segments[index];
  const actualIndex = scene.segments.indexOf(segment);
  const { sampler, entry, rebound, spread, textWidth } = segment;
  const local = Math.max(0, time - segment.start);
  const rest = time < segment.start || time >= segment.end;
  const closing = time >= segment.closingAt;
  const closingTime = Math.max(0, time - segment.closingAt);
  const release = rebound ? faceReleaseAt(local, rebound) : undefined;
  const openingTime = release?.clock ?? local;
  const pose = rest ? sampler.frame('open', 0) : closing ? sampler.frame('close', closingTime)
    : sampler.frame('open', openingTime, spread, false, false, release);
  const accent = faceAccent(entry);
  const peak = sampler.openingPeak;
  const progress = clamp(openingTime / peak);
  const actionTime = openingTime >= peak ? accent.peak + openingTime - peak
    : accent.start + (accent.peak - accent.start) * (progress + .22 * Math.sin(Math.PI * progress) * progress * (1 - progress));
  const eyeProgress = rest ? 0 : ease(Math.max(0, pose.extension) / Math.max(12, Math.min(spread * .55, 120)));
  const eyeTarget = innerOffset + innerSlope * Math.max(0, pose.extension) - (PADDING + 5) / SCALE;
  const eyeX = 19 + Math.max(0, eyeTarget - 19) * eyeProgress;
  const reveal = rest ? 0 : 1;
  // Only a closed, resting capsule blinks. All timelines share this clock.
  const blink = rest ? 1 - .88 * Math.exp(-(((time % 4200 - 180) / 48) ** 2)) : 1;
  return { segment, index: actualIndex, pose, actionTime, reveal, eyeX, eyeSize: 1 - .25 * eyeProgress,
    eyeRoundness: (1 - (1 - 17 / 28) * eyeProgress) * blink, closing, rest };
}

export function Weekdays({ active, paused, reduced, seek, initialTime, capture, onPause, reviewing, onSeek, onDayChange,
  softDayChanges = false, onDayFrame, leadIn = 300, renderComposition }: {
  active: boolean; paused: boolean; reduced: boolean; seek: number; initialTime: number;
  capture: boolean; onPause: () => void;
  reviewing: boolean; onSeek: (time: number) => void; onDayChange?: (day: number) => void;
  softDayChanges?: boolean; onDayFrame?: (frame: WeekdayFrame) => void;
  leadIn?: number;
  renderComposition?: (parts: { day: number; dayControl: ReactNode; face: ReactNode }) => ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const faceSlot = useRef<HTMLDivElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const clock = useRef(initialTime);
  const pending = useRef<number | null>(null);
  const lastView = useRef('');
  const paintNow = useRef<() => void>(() => {});
  const restart = useRef<(day: number) => void>(() => {});
  const [ready, setReady] = useState(false);
  const [fit, setFit] = useState(1);
  const [auto, setAuto] = useState(() => new URLSearchParams(location.search).get('auto') !== '0');
  const [view, setView] = useState({ day: Math.max(0, Math.min(4, Number(new URLSearchParams(location.search).get('day')) || 0)), index: 0, serial: 0 });
  const initialDay = useRef(view.day);
  const previousDay = useRef(view.day);
  const dayText = useRef<SoftTextHandle>(null);
  const captionCallback = useRef(onDayFrame);
  captionCallback.current = onDayFrame;
  useEffect(() => { onDayChange?.(view.day); }, [view.day, onDayChange]);
  const faces = useMemo(() => {
    const saved = new Map(readFaces().map(entry => [entry.id, entry]));
    return WEEK.map(day => day.faces.map(entry => saved.get(entry.id) ?? entry));
  }, []);
  const widths = useRef(new Map<string, number>());
  const baseFit = useRef(1);
  const cue: FaceCue = { entry: faces[view.day][view.index], start: 0, serial: view.serial,
    anticipate: false, arrive: false, index: view.index, total: faces[view.day].length };

  useLayoutEffect(() => {
    const root = host.current!;
    let live = true;
    const measure = () => { if (root.clientWidth) setFit(Math.min(1, root.clientWidth / DESIGN_WIDTH) * baseFit.current); };
    const observer = new ResizeObserver(measure); observer.observe(root); measure();
    void Promise.all([document.fonts.load('300 56px "Weekday Mono"'), document.fonts.load(`${FONT_SIZE * 1.12}px "Avenir Next"`)]).then(() => {
      if (!live) return;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      context.font = getComputedStyle(root.querySelector('.face-show')!).font;
      for (const day of faces) for (const entry of day) widths.current.set(entry.text, context.measureText(entry.text).width);
      // Fit the widest actual opening, including its overshoot. Font size and
      // padding are scaled with the complete scene, never independently.
      let furthest = DESIGN_WIDTH;
      faces.forEach((_, day) => buildScene(day, faces, widths.current).segments.forEach(segment => {
        for (let time = 0; time < segment.sampler.openDuration; time += 16) {
          const extension = segment.sampler.frame('open', time).extension;
          furthest = Math.max(furthest, (69 + extension) * SCALE * 2 + 16);
        }
      }));
      baseFit.current = DESIGN_WIDTH / furthest; measure();
      sceneRef.current = buildScene(initialDay.current, faces, widths.current, undefined, leadIn);
      setReady(true);
    });
    return () => { live = false; observer.disconnect(); };
  }, [faces, leadIn]);

  useEffect(() => {
    clock.current = seek; pending.current = null;
    sceneRef.current = buildScene(initialDay.current, faces, widths.current, undefined, leadIn);
    previousDay.current = initialDay.current;
    lastView.current = ''; paintNow.current();
  }, [seek, faces, leadIn]);

  useEffect(() => {
    if (!ready) return;
    let raf = 0, previous = 0;
    const startDay = (day: number, time = 0, carry?: FaceRebound) => {
      previousDay.current = sceneRef.current?.day ?? day;
      sceneRef.current = buildScene(day, faces, widths.current, carry, leadIn);
      clock.current = time; pending.current = null; lastView.current = '';
    };
    const paint = () => {
      let scene = sceneRef.current!;
      let time = clock.current;
      while (time >= scene.duration && (pending.current !== null || auto)) {
        startDay(pending.current ?? (scene.day + 1) % WEEK.length, time - scene.duration);
        scene = sceneRef.current!; time = clock.current;
      }
      const state = sampleScene(scene, time);
      const caption = { from: previousDay.current, to: scene.day, progress: reduced ? 1 : weekdayProgress(time, 'day') };
      dayText.current?.paint(caption);
      const final = scene.segments.at(-1)!;
      captionCallback.current?.({ ...caption, time, duration: scene.duration,
        openingAt: scene.segments[0].start, closingAt: final.closingAt, closeDuration: final.sampler.closeDuration });
      // A requested day takes over at the current expression's inward turn,
      // carrying its compressed contour and tangent into the next throw.
      const key = `${scene.day}:${state.index}`;
      if (lastView.current !== key) {
        lastView.current = key;
        setView(value => ({ day: scene.day, index: state.index, serial: value.serial + 1 }));
      }
      const root = host.current;
      if (!root || !shape.current || !eyes.current) return;
      if (faceSlot.current) {
        // The inline slot follows the actual contour, while the measuring stage
        // stays fixed. Changing a sentence must never resize its glyphs.
        const width = (2 * (REST_HEX_EXTENTS.halfWidth + Math.max(0, state.pose.extension)) * SCALE + 16) * fit;
        faceSlot.current.style.width = `${width}px`;
        root.style.transform = `translateX(${(width - root.clientWidth) / 2}px)`;
        faceSlot.current.dataset.width = width.toFixed(3);
      }
      root.dataset.phase = state.rest ? 'rest' : state.closing ? 'closing' : 'opening';
      root.dataset.day = WEEK[scene.day].name;
      root.dataset.time = String(Math.round(time));
      if (reviewing) {
        root.dataset.index = String(state.index);
        root.dataset.segmentStart = String(state.segment.start);
        root.dataset.closingAt = String(state.segment.closingAt);
        root.dataset.segmentEnd = String(state.segment.end);
        root.dataset.sceneDuration = String(scene.duration);
        root.dataset.openingPeak = String(state.segment.sampler.openingPeak);
      }
      root.style.setProperty('--face-clock', `${state.actionTime}ms`);
      root.style.setProperty('--reveal', String(state.reveal));
      paintFaceClip(root, state.pose.path, SCALE, 1, state.eyeX, state.eyeSize,
        state.rest ? 0 : state.pose.extension, 2.6);
      shape.current.setAttribute('d', state.pose.path);
      for (const [index, eye] of [...eyes.current.children].entries()) {
        eye.setAttribute('transform', `translate(${(index ? 1 : -1) * state.eyeX} 0) scale(${state.eyeSize})`);
        eye.firstElementChild!.setAttribute('transform', `scale(1 ${state.eyeRoundness})`);
      }
    };
    paintNow.current = paint;
    restart.current = day => {
      initialDay.current = day;
      if (reduced || paused || sampleScene(sceneRef.current!, clock.current).rest) {
        startDay(day, reduced ? 1000 : 0);
        if (paused || reduced) previousDay.current = day;
        paint();
      } else pending.current = day;
    };
    const animate = (now: number) => {
      const dt = previous ? Math.min(now - previous, 48) : 0;
      previous = now;
      const before = sceneRef.current!;
      const beforeTime = clock.current;
      clock.current += dt;
      if (pending.current !== null) {
        const segment = sampleScene(before, beforeTime).segment;
        if (clock.current >= segment.end && beforeTime < segment.end) {
          const carry = segment === before.segments.at(-1) ? undefined : reboundAt(segment);
          startDay(pending.current, clock.current - segment.end, carry);
        }
      }
      paint(); raf = requestAnimationFrame(animate);
    };
    const resume = () => {
      cancelAnimationFrame(raf); previous = 0;
      if (reduced) clock.current = 1000;
      paint();
      if (active && !paused && !reduced && !document.hidden) raf = requestAnimationFrame(animate);
    };
    document.addEventListener('visibilitychange', resume); resume();
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resume); };
  }, [active, paused, reduced, ready, auto, faces, reviewing, leadIn, fit]);

  useLayoutEffect(() => { if (ready) paintNow.current(); }, [view, ready]);

  const dayControl = <button onClick={() => restart.current((view.day + 1) % WEEK.length)} aria-label="Next weekday">{softDayChanges ? <SoftText ref={dayText} labels={DAY_LABELS} initial={initialDay.current} /> : DAY_LABELS[view.day]}</button>;
  const face = <div className="weekday-stage" ref={host} style={{ height: DESIGN_HEIGHT * fit, '--font-size': `${FONT_SIZE}px` } as CSSProperties}>
        <div className="weekday-natural" style={{ width: DESIGN_WIDTH, height: DESIGN_HEIGHT,
          ...(renderComposition ? { top: '50%', transformOrigin: 'center', transform: `translate(-50%, -50%) scale(${fit})` }
            : { transform: `translateX(-50%) scale(${fit})` }) }}>
          <FaceShow cue={cue} />
          <svg viewBox={`0 0 ${DESIGN_WIDTH} ${DESIGN_HEIGHT}`} aria-hidden="true">
            <defs><path ref={shape} id="weekday-contour" /></defs>
            <g transform={`translate(${DESIGN_WIDTH / 2} ${DESIGN_HEIGHT / 2}) scale(${SCALE})`}>
              <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><use href="#weekday-contour" /><use href="#weekday-contour" transform="rotate(180)" /></g>
              <g ref={eyes} fill="currentColor">{[0, 1].map(index => <g key={index}><rect x="-8.5" y="-14" width="17" height="28" rx="8.5" /></g>)}</g>
            </g>
          </svg>
          <button className="weekday-hit" aria-label={`Replay ${WEEK[view.day].name.toLowerCase()} faces`} onClick={() => restart.current(view.day)} />
        </div>
      </div>;
  return <section id="weekdays-panel" role="tabpanel" aria-labelledby="weekdays-tab" className="weekday-panel" hidden={!active}>
    <div className="weekday-composition" data-ready={ready}>
      {renderComposition ? renderComposition({ day: view.day, dayControl,
        face: <div className="weekday-face-slot" ref={faceSlot}>{face}</div> }) : <>
        <div className="weekday-code" aria-label={`If today is ${WEEK[view.day].name.toLowerCase()}`}>
          <div className="code-condition"><span className="code-keyword">if</span> (today ===</div>
          <div className="code-day">{dayControl}<span>) {'{'}</span></div>
        </div>
        {face}
        <div className="code-end" aria-hidden="true">{'}'}</div>
      </>}
    </div>
    {!capture && <footer className="weekday-controls">
      <nav className="weekday-selector" aria-label="Weekdays">{WEEK.map((day, index) => <button key={day.name} aria-label={day.name} aria-pressed={view.day === index} onClick={() => restart.current(index)}>{day.short}</button>)}</nav>
      <div className="weekday-playback"><button className="weekday-auto" aria-pressed={auto} onClick={() => setAuto(value => !value)}>Auto <span aria-hidden="true">{auto ? '●' : '○'}</span></button>
        <button onClick={() => restart.current(view.day)} aria-label="Replay weekday">↻</button>
        <button onClick={onPause} aria-label={paused ? 'Play animation' : 'Pause animation'} aria-pressed={paused}>{paused ? '▷' : 'Ⅱ'}</button></div>
    </footer>}
    {reviewing && <div className="review-transport"><label>Time <input aria-label="Weekday review time" type="range" min="0" max="18000" step="1" value={seek} onChange={event => onSeek(Number(event.target.value))} /></label><output>{seek} ms</output>
      <input className="weekday-frame-input" aria-label="Exact weekday time" type="number" min="0" max="18000" value={seek} onChange={event => onSeek(Math.max(0, Math.min(18000, Number(event.target.value))))} /></div>}
  </section>;
}
