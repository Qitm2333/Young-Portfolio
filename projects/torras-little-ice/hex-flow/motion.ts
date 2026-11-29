export type MotionVariant = 'baseline' | 'shared-pull' | 'shared-orbit';

export interface MotionSettings {
  openingDuration: number;
  closingDuration: number;
  spread: number;
  tailShortening: number;
  variant?: MotionVariant;
}

export const DEFAULT_SETTINGS: MotionSettings = { openingDuration: 1000, closingDuration: 1200, spread: 122, tailShortening: .25, variant: 'shared-pull' };
export const OPEN_FRAME = .5;
const SAMPLES = 120;
const SHOULDER_TRIM = .64 / 3;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const wrap = (v: number) => ((v % 1) + 1) % 1;
type Point = { x: number; y: number };
const pointText = (p: Point) => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`;
const lerp = (a: Point, b: Point, p: number): Point => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) });

function tracePath(points: Point[]) {
  if (!points.length) return '';
  let path = `M${pointText(points[0])}`;
  for (let i = 1; i < points.length - 1; i++) path += `Q${pointText(points[i])} ${pointText(lerp(points[i], points[i + 1], .5))}`;
  return path + `L${pointText(points[points.length - 1])}`;
}

/** Build real rounded corners before deformation. Dense midpoint smoothing alone
 * rounds a sharp polygon by less than a pixel and still reads like a rigid frame.
 * The reference has a continuous curved ribbon, so each join has a true tangent.
 */
function restContour(rounding = 8) {
  const points: Point[] = [{ x: 0, y: -80 }];
  const line = (end: Point, steps: number) => {
    const start = points[points.length - 1];
    for (let i = 1; i <= steps; i++) points.push(lerp(start, end, i / steps));
  };
  const curve = (control: Point, end: Point, steps: number) => {
    const start = points[points.length - 1];
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      points.push(lerp(lerp(start, control, p), lerp(control, end, p), p));
    }
  };
  const cubic = (first: Point, second: Point, end: Point, steps: number) => {
    const start = points[points.length - 1];
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      const a = lerp(start, first, p), b = lerp(first, second, p), c = lerp(second, end, p);
      points.push(lerp(lerp(a, b, p), lerp(b, c, p), p));
    }
  };
  cubic({ x: -4, y: -80 }, { x: -6, y: -76.522 }, { x: -10, y: -74.203 }, 12);
  line({ x: -69 + rounding, y: -40 - rounding * 40 / 69 }, 32);
  curve({ x: -69, y: -40 }, { x: -69, y: -40 + rounding * 1.155 }, 16);
  line({ x: -69, y: 40 - rounding * 1.155 }, 28);
  curve({ x: -69, y: 40 }, { x: -69 + rounding, y: 40 + rounding * 40 / 69 }, 16);
  line({ x: -10, y: 74.203 }, 32);
  cubic({ x: -6, y: 76.522 }, { x: -4, y: 80 }, { x: 0, y: 80 }, 12);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return { points, lengths, length: lengths[lengths.length - 1] };
}
const REST_CONTOUR = restContour();

/** Move the side edges horizontally while the shoulders soften.
 * The full skeleton stays 160 units high; only the visible stroke is shortened.
 * Material coordinates follow arc length, including the rounded corners.
 */
function sidePoint(u: number, extension: number, contour = REST_CONTOUR): Point {
  const { points, lengths, length } = contour;
  const at = clamp(u) * length;
  let low = 0, high = lengths.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (lengths[middle] < at) low = middle;
    else high = middle;
  }
  const rest = lerp(points[low], points[high], (at - lengths[low]) / (lengths[high] - lengths[low]));
  // A continuous horizontal displacement field, with zero slope at the side.
  // It flattens and lengthens the shoulders instead of translating a rigid bracket.
  const influence = 1 - (1 + rest.x / 69) ** 3;
  return { x: rest.x - extension * influence, y: rest.y };
}

function routePoint(phase: number, extension: number, contour = REST_CONTOUR): Point {
  const p = wrap(phase);
  const point = sidePoint((p % .5) * 2, extension, contour);
  return p < .5 ? point : { x: -point.x, y: -point.y };
}

function shapeEase(value: number) {
  const p = clamp(value);
  // A continuous impulse: quick travel, long soft arrival, no overshoot.
  return 1 - (1 - p) ** 6 * (1 + 6 * p + 21 * p * p);
}

/** A continuous pull and release driven by the chosen travel curve.
 * Elastic variants share this response with shoulder rounding and trimming.
 */
function tensionResponse(travel: number, strength: number) {
  if (travel <= 0 || travel >= 1) return clamp(travel);
  const remaining = travel - 1;
  return 1 + remaining ** 2 * ((strength + 1) * remaining + strength);
}

/** A moving interval on one closed contour. Every point stays on that
 * contour, so the line can circulate without point-to-point morphs twisting it.
 * The opposite interval is rendered by the fixed 180-degree SVG duplicate.
 */
export function motionAt(time: number, settings: MotionSettings) {
  const t = clamp(time);
  const closing = t > OPEN_FRAME;
  const p = closing ? (t - OPEN_FRAME) / (1 - OPEN_FRAME) : t / OPEN_FRAME;
  const gesture = shapeEase(p);
  // Opening starts at full force and spends the remaining time settling.
  // Orbit leads the pull through a stronger ease-out, with no startup delay.
  const openingPull = 1 - (1 - p) ** 3;
  const openingOrbit = 1 - (1 - p) ** 4;
  const variant = settings.variant ?? 'shared-pull';
  const sharedStrain = variant !== 'baseline';
  const baseOpenness = closing ? 1 - gesture : openingPull;
  const travel = closing ? gesture : variant === 'shared-pull' ? openingPull : openingOrbit;
  const response = tensionResponse(travel, closing ? .45 : .6);
  const strain = closing ? 1 - response : response;
  const openness = sharedStrain ? clamp(strain) : baseOpenness;
  const extension = settings.spread * (sharedStrain ? strain : baseOpenness);
  const contour = openness === 0 ? REST_CONTOUR : restContour(mix(8, 18, openness));
  // Grow back continuously with the inward impulse, without a hold or a second
  // reconnection stage. The squared travel keeps early growth restrained.
  const returningTrim = sharedStrain ? 1 - (1 - openness) ** 2 : 1 - gesture ** 2;
  const tailTrim = SHOULDER_TRIM * (closing ? returningTrim : openness ** 1.15);
  const frontTrim = SHOULDER_TRIM * (closing ? returningTrim : 1 - (1 - openness) ** 1.25);
  // Opening gains one full turn and leads the horizontal pull continuously.
  // Returning makes one full turn too, carrying the tail another half-turn
  // into the join rather than stopping its circulation before the line closes.
  const orbit = closing ? 1 + gesture : openingOrbit;
  const end = orbit + .5 - frontTrim * .5;
  const originalStart = orbit + tailTrim * .5;
  // A retains its original contour-relative tail proportions.
  const widthFactor = clamp((settings.spread - 70) / 330);
  const tailReduction = closing ? .3 * widthFactor : .45 * widthFactor;
  // D/E compensate for actual horizontal stretch instead of releasing the tail
  // when openness reaches one. Keep the leading tip and its momentum unchanged;
  // shorten only the interval behind it, then release as the turn completes.
  const orbitTravel = closing ? gesture : openingOrbit;
  const tailEnvelope = Math.sin(Math.PI * orbitTravel) ** 2;
  const stretchRatio = Math.max(0, extension) / 69;
  const originalTailRatio = 1 - tailReduction * Math.sin(Math.PI * openness);
  const tailRatio = sharedStrain
    ? Math.min(originalTailRatio, 1 / (1 + clamp(settings.tailShortening) * stretchRatio * tailEnvelope))
    : originalTailRatio;
  const start = end - (end - originalStart) * tailRatio;
  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => routePoint(mix(start, end, i / SAMPLES), extension, contour));
  return {
    path: tracePath(points),
    phaseNow: orbit,
    phase: t === 0 || t === 1 ? 'idle' : t === OPEN_FRAME ? 'open' : closing ? 'return' : 'split',
  };
}

export interface MotionController {
  play(): void;
  seek(progress: number): void;
  update(settings: MotionSettings): void;
  destroy(): void;
}

export function mountMotion(root: HTMLElement, settings: MotionSettings, onPhase: (phase: string) => void, onProgress: (progress: number) => void): MotionController {
  const contour = root.querySelector<SVGPathElement>('[data-contour]')!;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let config = settings;
  let mode: 'idle' | 'opening' | 'open' | 'closing' | 'preview' = 'idle';
  let progress = 0;
  let elapsed = 0;
  let previousTime: number | null = null;
  let visible = true;
  let frame = 0;
  let phase = '';
  let destroyed = false;

  const render = () => {
    const state = motionAt(progress, config);
    contour.setAttribute('d', state.path);
    const nextPhase = mode === 'preview' ? 'preview' : mode === 'open' ? 'open' : state.phase;
    if (nextPhase !== phase) { phase = nextPhase; root.dataset.phase = phase; onPhase(phase); }
    root.setAttribute('aria-pressed', String(mode === 'open' || mode === 'opening'));
    onProgress(progress);
  };
  const tick = (now: number) => {
    frame = 0;
    const delta = previousTime === null ? 0 : Math.max(0, now - previousTime);
    previousTime = now;
    if (mode === 'opening') {
      elapsed += delta;
      const p = clamp(elapsed / config.openingDuration);
      progress = OPEN_FRAME * p;
      if (p === 1) mode = 'open';
    } else if (mode === 'closing') {
      elapsed += delta;
      const p = clamp(elapsed / config.closingDuration);
      progress = mix(OPEN_FRAME, 1, p);
      if (p === 1) {
        mode = 'idle';
      }
    }
    render(); schedule();
  };
  const schedule = () => {
    if (!destroyed && !frame && visible && !document.hidden && !media.matches && (mode === 'opening' || mode === 'closing')) frame = requestAnimationFrame(tick);
  };
  const visibility = () => {
    cancelAnimationFrame(frame); frame = 0; previousTime = null; schedule();
  };
  const reducedMotion = () => {
    if (media.matches) {
      if (mode === 'opening') { mode = 'open'; progress = OPEN_FRAME; }
      if (mode === 'closing') { mode = 'idle'; progress = 1; }
      render();
    }
    visibility();
  };
  const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; visibility(); });
  observer.observe(root);
  document.addEventListener('visibilitychange', visibility);
  media.addEventListener('change', reducedMotion);
  render(); schedule();
  return {
    play() {
      if (mode === 'opening' || mode === 'closing') return;
      if (mode === 'open' || (mode === 'preview' && progress >= OPEN_FRAME && progress < 1)) {
        mode = 'closing'; progress = OPEN_FRAME;
        if (media.matches) { mode = 'idle'; progress = 1; }
      } else {
        mode = 'opening'; progress = 0;
        if (media.matches) { mode = 'open'; progress = OPEN_FRAME; }
      }
      elapsed = 0; render();
      cancelAnimationFrame(frame); frame = 0; previousTime = performance.now(); schedule();
    },
    seek(value) {
      mode = 'preview'; progress = clamp(value);
      cancelAnimationFrame(frame); frame = 0; previousTime = null; render();
    },
    update(value) {
      const key = mode === 'closing' ? 'closingDuration' : 'openingDuration';
      elapsed = elapsed / config[key] * value[key];
      config = value; render();
    },
    destroy() { destroyed = true; cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); media.removeEventListener('change', reducedMotion); },
  };
}
