export type MotionVariant = 'baseline' | 'shared-pull' | 'shared-orbit' | 'late-pull' | 'velocity-spring';

export interface MotionSettings {
  openingDuration: number;
  closingDuration: number;
  spread: number;
  openingOvershoot: number;
  openingDamping: number;
  springOscillation: boolean;
  tailShortening: number;
  variant?: MotionVariant;
}

export const MAX_OPENING_OVERSHOOT = 50;
export const MIN_OPENING_DAMPING = 70;
export const MAX_OPENING_DAMPING = 100;
export const DEFAULT_SETTINGS: MotionSettings = { openingDuration: 1000, closingDuration: 1200, spread: 122, openingOvershoot: 3.34, openingDamping: 80, springOscillation: false, tailShortening: .25, variant: 'shared-pull' };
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
  const lowerShoulderIndex = points.length - 1;
  curve({ x: -69, y: 40 }, { x: -69 + rounding, y: 40 + rounding * 40 / 69 }, 16);
  line({ x: -10, y: 74.203 }, 32);
  cubic({ x: -6, y: 76.522 }, { x: -4, y: 80 }, { x: 0, y: 80 }, 12);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const length = lengths[lengths.length - 1];
  return { points, lengths, length, lowerShoulder: lengths[lowerShoulderIndex] / length };
}
const REST_CONTOUR = restContour();
const OPEN_CONTOUR = restContour(18);
// The leading tip reaches the far shoulder on its second pass through the left half.
const SHOULDER_ORBIT = .5 + (OPEN_CONTOUR.lowerShoulder + SHOULDER_TRIM) / 2;
const openingOrbitAt = (p: number) => 1 - (1 - p) ** 4;
const SHOULDER_TURN = 1 - (1 - SHOULDER_ORBIT) ** .25;
const SPRING_FREQUENCY = 12;

function springPeakTime(damping: number) {
  return damping >= 1 ? 1 / SPRING_FREQUENCY
    : Math.acos(damping) / (SPRING_FREQUENCY * Math.sqrt(1 - damping ** 2));
}

function springLaunch(settings: MotionSettings) {
  const seconds = settings.openingDuration / 1000;
  const nominalFlight = springPeakTime(DEFAULT_SETTINGS.openingDamping / 100);
  const entry = Math.max(seconds * .25, seconds * SHOULDER_TURN - nominalFlight);
  // The throw's horizontal share grows relative to the fixed half-width of the hexagon.
  const slope = .32 + .5 * settings.spread / (settings.spread + 69);
  const damping = Math.min(MAX_OPENING_DAMPING, Math.max(MIN_OPENING_DAMPING, settings.openingDamping)) / 100;
  return { seconds, entry, slope, velocity: settings.spread * slope / entry, damping };
}

function springPeak(velocity: number, damping: number, time: number) {
  return velocity / SPRING_FREQUENCY * Math.exp(-damping * SPRING_FREQUENCY * time);
}

export function calculatedOvershoot(settings: MotionSettings) {
  const { velocity, damping } = springLaunch(settings);
  return springPeak(velocity, damping, springPeakTime(damping)) / settings.spread * 100;
}

function springReturn(afterPeak: number, remaining: number, peak: number, damping: number) {
  const releaseDamping = mix(.25, .45, clamp((damping * 100 - MIN_OPENING_DAMPING) / (MAX_OPENING_DAMPING - MIN_OPENING_DAMPING)));
  const drag = releaseDamping * SPRING_FREQUENCY;
  const frequency = SPRING_FREQUENCY * Math.sqrt(1 - releaseDamping ** 2);
  // Carry a full bounce into short openings. The quadratic warp preserves
  // the spring's acceleration at the first peak.
  const beat = remaining * .78;
  const catchup = Math.max(0, 2 * Math.PI / frequency - beat);
  const time = afterPeak + catchup * (afterPeak / beat) ** 2;
  return peak * Math.exp(-drag * time) * (Math.cos(frequency * time) + drag / frequency * Math.sin(frequency * time));
}

function springOpening(progress: number, settings: MotionSettings) {
  const { seconds, entry, slope, velocity, damping } = springLaunch(settings);
  const clock = progress * seconds;
  if (clock <= entry) {
    const p = clock / entry;
    return p + (1 - slope) * p * (1 - p);
  }

  // Start at the target with the derivative of the outgoing stroke. Evaluate
  // the damped spring in seconds so scrubbing and playback give the same pose.
  const t = clock - entry;
  const peakTime = springPeakTime(damping);
  const remaining = seconds - entry - peakTime;
  const frequency = SPRING_FREQUENCY * Math.sqrt(1 - damping ** 2);
  let offset: number;
  if (settings.springOscillation && t > peakTime) {
    offset = springReturn(t - peakTime, remaining, springPeak(velocity, damping, peakTime), damping);
  } else {
    const travel = frequency === 0 ? t : Math.sin(frequency * t) / frequency;
    const beforeCrossing = frequency === 0 ? 1 : clamp((Math.PI / frequency - t) / .08);
    offset = velocity * travel * Math.exp(-damping * SPRING_FREQUENCY * t) * beforeCrossing ** 2 * (3 - 2 * beforeCrossing);
  }
  // Only fade the residual near the end of the allotted playback time.
  const settleWindow = Math.min(.16, seconds * .25, settings.springOscillation ? remaining * .18 : seconds);
  const settle = clamp((seconds - clock) / settleWindow);
  return 1 + offset / settings.spread * settle ** 2 * (3 - 2 * settle);
}

/** Move the side edges horizontally while the shoulders soften.
 * The full skeleton stays 160 units high; only the visible stroke is shortened.
 * Material coordinates follow arc length, including the rounded corners.
 */
function sidePoint(u: number, extension: number, contour: typeof REST_CONTOUR): Point {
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

function routePoint(phase: number, extension: number, contour: typeof REST_CONTOUR): Point {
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

// Invert the curve's peak so the control specifies extra travel in percent.
function strengthForOvershoot(percent: number) {
  const target = Math.max(0, Math.min(MAX_OPENING_OVERSHOOT, percent)) / 100;
  if (target === 0) return 0;
  const peak = (strength: number) => 4 * strength ** 3 / (27 * (strength + 1) ** 2);
  let low = 0, high = 2;
  while (peak(high) < target) high *= 2;
  for (let i = 0; i < 24; i++) {
    const strength = (low + high) / 2;
    if (peak(strength) < target) low = strength;
    else high = strength;
  }
  return (low + high) / 2;
}

function elasticOpening(progress: number, power: number, strength: number, variant: MotionVariant) {
  const peakTravel = 1 - 2 * strength / (3 * (strength + 1));
  const peakTime = 1 - (1 - peakTravel) ** (1 / power);
  const travel = (p: number) => 1 - (1 - p) ** power;
  const pullTime = variant === 'late-pull' && strength > 0 ? progress * (1 - .52 * (1 - progress) ** 2) : progress;
  if (pullTime <= peakTime) return tensionResponse(travel(pullTime), strength);
  // Match the acceleration at the turn with a small early ramp. Shorten the
  // rebound for tiny overshoots so that ramp cannot overpower the central pull.
  const maxRampWeight = .45;
  const turnRate = power / (1 - peakTime);
  const duration = Math.min(.3, Math.sqrt(20 * maxRampWeight / 6) / turnRate);
  const release = clamp((pullTime - peakTime) / duration);
  if (release >= 1) return 1;

  // Both curves cover the same distance. Their slopes (speed) start and end
  // at zero; the second concentrates that speed around the middle.
  const rampWeight = 6 * (turnRate * duration) ** 2 / 20;
  const ramp = 1 - (1 - release) ** 4 * (1 + 4 * release);
  const u = Math.min(release, 1 - release);
  const halfPull = u ** 5 * (126 + u * (-420 + u * (540 + u * (-315 + 70 * u))));
  const pull = release <= .5 ? halfPull : 1 - halfPull;
  const distance = mix(pull, ramp, rampWeight);
  return mix(tensionResponse(peakTravel, strength), 1, distance);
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
  const openingOrbit = openingOrbitAt(p);
  const variant = settings.variant ?? 'shared-pull';
  const sharedStrain = variant !== 'baseline';
  const baseOpenness = closing ? 1 - gesture : openingPull;
  const strain = closing ? 1 - tensionResponse(gesture, .45)
    : variant === 'velocity-spring' ? springOpening(p, settings)
    : sharedStrain ? elasticOpening(p, variant === 'shared-orbit' ? 4 : 3, strengthForOvershoot(settings.openingOvershoot), variant)
    : baseOpenness;
  const openness = sharedStrain ? clamp(strain) : baseOpenness;
  const extension = settings.spread * (sharedStrain ? strain : baseOpenness);
  const contour = openness === 0 ? REST_CONTOUR : openness === 1 ? OPEN_CONTOUR : restContour(mix(8, 18, openness));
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
  const orbitTravel = closing ? gesture : orbit;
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
