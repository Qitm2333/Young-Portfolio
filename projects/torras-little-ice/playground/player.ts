import { calculatedOvershoot, createMotionSampler, DEFAULT_SETTINGS, LINKED_CLOSE_DURATION } from '../hex-flow/motion';
import type { GiftFrame } from './GiftScene';

export type Phase = 'rest' | 'aligning' | 'opening' | 'open' | 'closing';
export type Layout = { width: number; height: number; scale: number };
export type Visual = Layout & { phase: Phase; content: number; reveal: number; alignment: number; cube: number; stretch: number; openness: number };
export const DEFAULT_CONTROLS = { padding: 32, fontSize: 36 };
export type Controls = typeof DEFAULT_CONTROLS;
const ALIGN_TIME = 350;
const CUBE_BLEND = 130;
type FaceAccent = { start: number; peak: number };
const FACE_MOTION_RESERVE = 24;
const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const ease = (x: number) => { const p = clamp(x); return p * p * (3 - 2 * p); };
const probe = createMotionSampler(DEFAULT_SETTINGS);
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;
const edgeGuard = 14;
const outerRadius = 69;
const settledGap = (spread: number, scale: number) => 2 * (innerOffset + innerSlope * spread - 2) * scale;
const maxSpreadAt = (width: number, scale: number) => {
  const travel = Math.max(1, (width / 2 - edgeGuard) / scale - outerRadius);
  return travel / (1 + calculatedOvershoot({ ...DEFAULT_SETTINGS, spread: travel }) / 100);
};

export function contentLimit(width: number, padding: number) {
  if (!width) return 1;
  const scale = shapeScale(width);
  const maxSpread = maxSpreadAt(width, scale);
  return Math.max(36, settledGap(maxSpread, scale) - 2 * padding);
}

const shapeScale = (width: number) => width <= 470 ? .30 : .35;

export function createPlayer(stage: HTMLElement, path: SVGPathElement, contour: SVGGElement, options: {
  cube: boolean; face?: boolean; initiallyOpen: boolean; controls: Controls;
  onPhase: (phase: Phase) => void; onVisual: (visual: Visual) => void;
  onFaceTime?: (age: number, canAdvance: boolean) => void;
  paintGift?: (frame: GiftFrame) => void;
}) {
  let phase: Phase = options.initiallyOpen ? 'open' : 'rest';
  let contentWidth = 0, controls = options.controls;
  let layout: Layout = { width: 640, height: 400, scale: .35 };
  let goal = 150, width = 150, velocity = 0, closingWidth = 150;
  let sampler = createMotionSampler({ ...DEFAULT_SETTINGS, spread: width });
  let elapsed = 0, frame = 0, last = 0, paused = false, disposed = false;
  let giftAge = 0, holdAge = 0;
  let faceAccent: FaceAccent | undefined;
  let linkedReturn = false;
  let pending: 'open' | 'close' | null = null;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const setPhase = (next: Phase) => {
    phase = next;
    stage.dataset.phase = next;
    options.onPhase(next);
  };
  const chooseWidth = () => {
    const { width: canvasWidth, scale } = layout;
    const max = maxSpreadAt(canvasWidth, scale);
    const desiredGap = Math.min(contentWidth, contentLimit(canvasWidth, controls.padding)) + 2 * controls.padding;
    const spread = (desiredGap / (2 * scale) - innerOffset + 2) / innerSlope;
    return clamp(spread, 1, Math.max(1, max));
  };
  const closeEnd = () => linkedReturn ? LINKED_CLOSE_DURATION : sampler.closeDuration + (options.cube ? CUBE_BLEND : 0);
  const faceActionAt = (time: number) => {
    if (!faceAccent) return time;
    const peakTime = sampler.openingPeak;
    if (time >= peakTime) return faceAccent.peak + time - peakTime;
    const t = time / peakTime;
    // Start the expression on the opening impulse and put its accent at max span.
    const rise = t + .22 * Math.sin(Math.PI * t) * t * (1 - t);
    return faceAccent.start + (faceAccent.peak - faceAccent.start) * rise;
  };
  const render = () => {
    const returning = phase === 'closing';
    const rest = phase === 'rest' || phase === 'aligning';
    const leg = returning ? 'close' : 'open';
    const clock = rest ? 0 : phase === 'open' ? sampler.openDuration : elapsed;
    const pose = sampler.frame(leg, clock, returning ? closingWidth : width, returning && linkedReturn);
    const aperture = rest ? 0 : Math.max(0, (pose.innerEdge - 2) * 2 * layout.scale);
    const content = Math.max(0, settledGap(goal, layout.scale) - 2 * controls.padding);
    const alignment = phase === 'aligning' ? ease(elapsed / ALIGN_TIME) : rest ? 0 : 1;
    // Let the actual cube silhouette stretch into the long rounded cuboid first.
    // The SVG contour then takes over, before the interior pieces finish appearing.
    const cube = options.cube ? 1 : rest ? 1 : returning ? ease((elapsed - sampler.closeDuration) / CUBE_BLEND)
      : phase === 'opening' ? 1 - ease((elapsed - 330) / 210) : 0;
    const stretch = rest ? 0 : pose.extension;
    const eyeProgress = rest ? 0 : ease(Math.max(0, pose.extension) / Math.max(12, Math.min(goal * .55, 120)));
    const eyeTarget = innerOffset + innerSlope * Math.max(0, pose.extension) - (controls.padding + 5) / layout.scale;
    const eyeX = 19 + Math.max(0, eyeTarget - 19) * eyeProgress;
    const eyeSize = 1 - .25 * eyeProgress;
    const faceWidth = Math.max(1, contentWidth - FACE_MOTION_RESERVE);
    const eyeRoom = Math.max(0, (eyeX - 8.5 * eyeSize) * layout.scale - 8) * 2;
    const reveal = rest ? 0 : returning ? 1 - ease(elapsed / 155) : phase === 'open' ? 1
    : options.cube ? ease((elapsed - 205) / 360) : options.face
        ? ease((elapsed - 22) / (sampler.openingPeak * .32)) * ease((eyeRoom / faceWidth - .012) / .40)
        : ease((elapsed - 280) / 240);
    path.setAttribute('d', pose.path);
    contour.setAttribute('transform', `translate(${layout.width / 2} ${layout.height / 2}) scale(${layout.scale})`);
    stage.style.setProperty('--aperture', `${aperture}px`);
    stage.style.setProperty('--content-width', `${content}px`);
    stage.style.setProperty('--content-limit', `${contentLimit(layout.width, controls.padding)}px`);
    stage.style.setProperty('--shape-scale', String(layout.scale));
    stage.style.setProperty('--cube-alignment', String(alignment));
    stage.style.setProperty('--reveal', String(reveal));
    stage.style.setProperty('--eye-x', `${eyeX}px`);
    stage.style.setProperty('--eye-size', String(eyeSize));
    if (options.face) {
      stage.style.setProperty('--eye-roundness', String(1 - (1 - 17 / 28) * eyeProgress));
      stage.style.setProperty('--face-pack', String(returning ? 1 - .24 * ease(elapsed / 155) : 1));
    }
    stage.style.setProperty('--contour-ink', String(options.cube ? 0 : phase === 'aligning' || phase === 'rest' ? 1 - cube : returning ? 1 - cube : ease((elapsed + 28) / 135)));
    stage.style.setProperty('--cube-ink', options.cube ? String(cube) : '0');
    options.onVisual({ ...layout, phase, content, reveal, alignment, cube, stretch, openness: pose.openness });
    options.paintGift?.({ ...layout, phase, content, elapsed, age: giftAge, extension: pose.extension, reduced: media.matches });
  };
  function request() {
    if (disposed || paused || document.hidden || frame) return;
    if (phase === 'aligning' || phase === 'opening' || phase === 'closing' || Math.abs(width - goal) > .015 || Math.abs(velocity) > .08
      || (phase === 'open' && (options.onFaceTime || (options.paintGift && !media.matches)))) frame = requestAnimationFrame(tick);
  }
  function activate(next: 'open' | 'close', linked = false, accent?: FaceAccent) {
    if (next === 'open') {
      if (phase === 'closing') { pending = 'open'; return; }
      if (phase === 'open' || phase === 'opening') { pending = null; return; }
      pending = null;
      giftAge = 0;
      holdAge = 0;
      faceAccent = accent;
      width = goal; velocity = 0;
      sampler = createMotionSampler({ ...DEFAULT_SETTINGS, spread: width });
      setPhase(media.matches ? 'open' : 'opening');
    } else {
      pending = null;
      if (phase === 'opening') { pending = 'close'; return; }
      if (phase !== 'open') return;
      linkedReturn = linked;
      closingWidth = width;
      sampler = createMotionSampler({ ...DEFAULT_SETTINGS, spread: closingWidth });
      setPhase(media.matches ? 'rest' : 'closing');
    }
    elapsed = 0;
    last = next === 'open' && linked ? performance.now() : 0;
    render();
    request();
  }
  function tick(now: number) {
    frame = 0;
    const wasOpen = phase === 'open';
    const ms = last ? Math.min(40, Math.max(0, now - last)) : 0;
    last = now;
    if (phase !== 'closing' && !media.matches) {
      // Exact critically damped update: keep velocity when a new keystroke moves the goal.
      const dt = ms / 1000, rate = 22, delta = width - goal;
      const impulse = velocity + rate * delta, decay = Math.exp(-rate * dt);
      width = goal + (delta + impulse * dt) * decay;
      velocity = (velocity - rate * impulse * dt) * decay;
      if (Math.abs(width - goal) < .015 && Math.abs(velocity) < .08) { width = goal; velocity = 0; }
    }
    elapsed += ms;
    if (options.paintGift && phase !== 'rest') giftAge += ms;
    if (phase === 'aligning' && elapsed >= ALIGN_TIME) {
      activate('open'); return;
    } else if (phase === 'opening' && elapsed >= sampler.openDuration) {
      setPhase('open');
      if (pending === 'close') { activate('close'); return; }
    } else if (phase === 'closing' && elapsed >= closeEnd()) {
      setPhase('rest');
      width = goal; velocity = 0;
      if (pending === 'open') { activate('open'); return; }
    }
    render();
    if (options.onFaceTime) {
      if (phase === 'opening') {
        holdAge = faceActionAt(elapsed);
        options.onFaceTime(holdAge, false);
      } else if (phase === 'open') {
        holdAge = wasOpen ? holdAge + ms : faceActionAt(elapsed);
        options.onFaceTime(holdAge, true);
      }
    }
    request();
    if (!frame) last = 0;
  }
  const retarget = () => {
    goal = chooseWidth();
    if (phase === 'rest' || phase === 'aligning' || media.matches) { width = goal; velocity = 0; }
    render();
    request();
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    layout = { width: w, height: h, scale: shapeScale(w) };
    retarget();
  };
  const visibility = () => { cancelAnimationFrame(frame); frame = 0; last = 0; request(); };
  const preference = () => {
    if (media.matches) {
      if (phase === 'aligning') activate('open');
      if (phase === 'opening') setPhase('open');
      if (phase === 'closing') setPhase('rest');
      pending = null;
      width = goal; velocity = 0;
      render();
    }
    visibility();
  };
  const observer = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => { paused = !entry.isIntersecting; visibility(); });
  observer.observe(stage);
  intersection.observe(stage);
  document.addEventListener('visibilitychange', visibility);
  media.addEventListener('change', preference);
  // Size the initial held pose before the first paint.
  setPhase(phase);
  resize();
  width = goal; velocity = 0;
  sampler = createMotionSampler({ ...DEFAULT_SETTINGS, spread: width });
  render();
  return {
    open(linked = false, accent?: FaceAccent) { activate('open', linked, accent); }, close(linkToNext = false) { activate('close', linkToNext); },
    align() { if (phase === 'rest') { elapsed = 0; last = 0; setPhase('aligning'); render(); request(); } },
    update(next: Controls, measuredWidth: number) { controls = next; contentWidth = measuredWidth; retarget(); },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect(); intersection.disconnect();
      document.removeEventListener('visibilitychange', visibility); media.removeEventListener('change', preference);
    },
    get phase() { return phase; },
  };
}
