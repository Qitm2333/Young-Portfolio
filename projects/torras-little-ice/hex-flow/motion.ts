export type MotionVariant = 'baseline' | 'shared-pull' | 'shared-orbit' | 'late-pull' | 'velocity-spring' | 'velocity-spring-2';

export interface MotionSettings {
  openingDuration: number;
  closingDuration: number;
  spread: number;
  openingOvershoot: number;
  springDamping: number;
  springOscillation: boolean;
  tailShortening: number;
  returnSpeedLimit: number;
  returnSpeedGain: number;
  returnContactPercent: number;
  returnSpringFrequency: number;
  returnDampingMultiplier: number;
  variant?: MotionVariant;
}

export const MAX_OPENING_OVERSHOOT = 50;
export const MIN_OPENING_DURATION = 300;
export const MIN_SPRING_DAMPING = 25;
export const MAX_SPRING_DAMPING = 100;
export const DEFAULT_SETTINGS: MotionSettings = { openingDuration: 800, closingDuration: 800, spread: 400, openingOvershoot: 3.34, springDamping: 65, springOscillation: true, tailShortening: .2, returnSpeedLimit: 430, returnSpeedGain: .38, returnContactPercent: 56, returnSpringFrequency: 13, returnDampingMultiplier: 1, variant: 'velocity-spring' };
export const OPEN_FRAME = .5;
const SAMPLES = 120;
const SHOULDER_TRIM = .64 / 3;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const wrap = (v: number) => ((v % 1) + 1) % 1;

export function returnContactSpeed(spread: number, duration: number) {
  const contact = .56 * Math.max(1, duration) / 1000;
  // The return path is a cubic Hermite segment: it starts at rest and reaches
  // the closed pose with an inward tangent equal to its mean travel speed.
  return Math.max(0, spread) / contact;
}

type Point = { x: number; y: number };
const pointText = (p: Point) => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`;
const lerp = (a: Point, b: Point, p: number): Point => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) });
const capRadius = 17;
const capAngle = Math.atan(40 / 69);
const capCenterY = -80 + capRadius / Math.cos(capAngle);
const topCap = Array.from({ length: 13 }, (_, i): Point => {
  const angle = capAngle * (i / 12);
  return { x: -capRadius * Math.sin(angle), y: capCenterY - capRadius * Math.cos(angle) };
});
const bottomCap = topCap.map(({ x, y }) => ({ x, y: -y })).reverse();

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
  // The caps meet the diagonals tangentially, and meet the rotated half at their centers.
  const points = [...topCap];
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
  line({ x: -69 + rounding, y: -40 - rounding * 40 / 69 }, 32);
  curve({ x: -69, y: -40 }, { x: -69, y: -40 + rounding * 1.155 }, 16);
  line({ x: -69, y: 40 - rounding * 1.155 }, 28);
  const lowerShoulderIndex = points.length - 1;
  curve({ x: -69, y: 40 }, { x: -69 + rounding, y: 40 + rounding * 40 / 69 }, 16);
  line(bottomCap[0], 32);
  points.push(...bottomCap.slice(1));
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const length = lengths[lengths.length - 1];
  return { points, lengths, length, lowerShoulder: lengths[lowerShoulderIndex] / length };
}
const REST_CONTOUR = restContour();
export const REST_HEX_EXTENTS = Object.freeze({
  halfWidth: Math.max(...REST_CONTOUR.points.map(point => Math.abs(point.x))),
  halfHeight: Math.max(...REST_CONTOUR.points.map(point => Math.abs(point.y))),
});
const OPEN_CONTOUR = restContour(18);
// The leading tip reaches the far shoulder on its second pass through the left half.
const SHOULDER_ORBIT = .5 + (OPEN_CONTOUR.lowerShoulder + SHOULDER_TRIM) / 2;
const openingOrbitAt = (p: number) => 1 - (1 - p) ** 4;
const SHOULDER_TURN = 1 - (1 - SHOULDER_ORBIT) ** .25;
const SPRING_FREQUENCY = 12;
const SHOULDER_REFERENCE_DAMPING = .8;
const dampingRatio = (settings: MotionSettings) => Math.min(MAX_SPRING_DAMPING, Math.max(MIN_SPRING_DAMPING, settings.springDamping)) / 100;
const isVelocitySpring = (settings: MotionSettings) => settings.variant === 'velocity-spring' || settings.variant === 'velocity-spring-2';

function returnMotionParameters(settings: MotionSettings) {
  const legacy = settings.variant === 'velocity-spring-2';
  const contactRatio = legacy ? Math.min(90, Math.max(25, settings.returnContactPercent)) / 100 : .56;
  const contact = contactRatio * Math.max(1, settings.closingDuration) / 1000;
  const speed = legacy
    ? Math.max(1, settings.returnSpeedLimit) * Math.tanh(Math.max(0, settings.returnSpeedGain) * Math.max(0, settings.spread) / (contact * Math.max(1, settings.returnSpeedLimit)))
    : Math.max(0, settings.spread) / contact;
  const damping = legacy
    ? Math.min(1, Math.max(.25, dampingRatio(settings) * Math.min(2.5, Math.max(.25, settings.returnDampingMultiplier))))
    : dampingRatio(settings);
  const frequency = legacy ? Math.min(32, Math.max(4, settings.returnSpringFrequency)) : 13;
  return { contact, speed, damping, frequency };
}

export function returnSpeedForSettings(settings: MotionSettings) {
  return returnMotionParameters(settings).speed;
}

function springPeakTime(damping: number, frequency = SPRING_FREQUENCY) {
  return damping >= 1 ? 1 / frequency
    : Math.acos(damping) / (frequency * Math.sqrt(1 - damping ** 2));
}

function springLaunch(settings: MotionSettings) {
  const seconds = settings.openingDuration / 1000;
  const nominalFlight = springPeakTime(SHOULDER_REFERENCE_DAMPING);
  const entry = Math.max(seconds * .25, seconds * SHOULDER_TURN - nominalFlight);
  // The throw's horizontal share grows relative to the fixed half-width of the hexagon.
  const slope = .32 + .5 * settings.spread / (settings.spread + 69);
  return { seconds, entry, slope, velocity: settings.spread * slope / entry, damping: dampingRatio(settings) };
}

function springPeak(velocity: number, damping: number, time: number) {
  return velocity / SPRING_FREQUENCY * Math.exp(-damping * SPRING_FREQUENCY * time);
}

export function calculatedOvershoot(settings: MotionSettings) {
  const { velocity, damping } = springLaunch(settings);
  return springPeak(velocity, damping, springPeakTime(damping)) / settings.spread * 100;
}

function createDampedSpring(velocity: number, damping: number, allowsCrossing: boolean, naturalFrequency = SPRING_FREQUENCY) {
  const drag = damping * naturalFrequency;
  const frequency = naturalFrequency * Math.sqrt(1 - damping ** 2);
  const firstCrossing = !allowsCrossing && frequency > 0 ? Math.PI / frequency : Infinity;
  const travelAt = (t: number) => frequency === 0 ? t : Math.sin(frequency * t) / frequency;
  const smooth = (p: number) => p ** 2 * (3 - 2 * p);

  // Use spring energy to bound the remaining movement, even at a zero crossing.
  // Only taper once that bound is below a fraction of a rendered pixel.
  const restTolerance = .15;
  const settleTime = .1;
  const amplitudeBound = (t: number) => {
    const travel = travelAt(t);
    const speed = Math.cos(frequency * t) - drag * travel;
    return Math.abs(velocity) * Math.exp(-drag * t) * Math.hypot(travel, speed / naturalFrequency);
  };
  let low = 0, high = 1;
  while (amplitudeBound(high) > restTolerance) high *= 2;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (amplitudeBound(mid) > restTolerance) low = mid;
    else high = mid;
  }
  const end = Math.min(firstCrossing, high + settleTime);
  const offsetAt = (t: number) => {
    if (t <= 0 || t >= end) return 0;
    return velocity * travelAt(t) * Math.exp(-drag * t)
      * smooth(clamp((firstCrossing - t) / .08))
      * smooth(clamp((high + settleTime - t) / settleTime));
  };
  return { end, offsetAt };
}

function createOpeningSpring(settings: MotionSettings) {
  if (!isVelocitySpring(settings)) return null;
  const { entry, slope, velocity, damping } = springLaunch(settings);
  const spring = createDampedSpring(velocity, damping, settings.springOscillation);
  const offsetAt = (elapsed: number) => spring.offsetAt(elapsed / 1000 - entry);
  return {
    duration: (entry + spring.end) * 1000,
    peakTime: (entry + springPeakTime(damping)) * 1000,
    offsetAt,
    at(elapsed: number) {
      const clock = elapsed / 1000;
      if (clock <= entry) {
        const p = clock / entry;
        const openness = p + (1 - slope) * p * (1 - p);
        return { strain: openness, openness };
      }
      // Width can oscillate after the shoulders have finished opening.
      return { strain: 1 + offsetAt(elapsed) / settings.spread, openness: 1 };
    },
  };
}

function createReturnSpring(settings: MotionSettings) {
  if (!isVelocitySpring(settings)) return null;
  const { contact, speed, damping, frequency } = returnMotionParameters(settings);
  const spring = createDampedSpring(-speed, damping, settings.springOscillation, frequency);
  const springVelocityAt = (time: number) => {
    const step = .0005;
    const t = Math.max(0, time);
    if (t < step) return (spring.offsetAt(t + step) - spring.offsetAt(t)) / step;
    return (spring.offsetAt(t + step) - spring.offsetAt(t - step)) / (2 * step);
  };
  const springAccelerationAt = (time: number) => {
    const step = .0005;
    const t = Math.max(0, time);
    if (t < step) return (spring.offsetAt(t + 2 * step) - 2 * spring.offsetAt(t + step) + spring.offsetAt(t)) / step ** 2;
    return (spring.offsetAt(t + step) - 2 * spring.offsetAt(t) + spring.offsetAt(t - step)) / step ** 2;
  };
  return {
    contactTime: contact * 1000,
    turnaroundTime: (contact + springPeakTime(damping, frequency)) * 1000,
    velocityAt(elapsed: number) {
      const clock = Math.max(0, elapsed / 1000);
      if (clock <= contact) {
        const u = clock / contact;
        return settings.spread * 6 * u * (u - 1) / contact + speed * (2 * u - 3 * u ** 2);
      }
      return springVelocityAt(clock - contact);
    },
    accelerationAt(elapsed: number) {
      const clock = Math.max(0, elapsed / 1000);
      if (clock <= contact) {
        const u = clock / contact;
        return settings.spread * (-6 + 12 * u) / contact ** 2 + speed * (2 - 6 * u) / contact;
      }
      return springAccelerationAt(clock - contact);
    },
    duration: (contact + spring.end) * 1000,
    at(elapsed: number) {
      const clock = elapsed / 1000;
      if (clock <= contact) {
        const u = clock / contact;
        const left = 1 - u;
        const openness = left ** 2 * (1 + 2 * u);
        // One cubic approach has a single speed peak and carries a nonzero
        // inward velocity across contact, where the spring takes over.
        return { extension: settings.spread * openness + speed * contact * u ** 2 * left, openness };
      }
      return { extension: spring.offsetAt(clock - contact), openness: 0 };
    },
  };
}

type OpeningSpring = ReturnType<typeof createOpeningSpring>;
type ReturnSpring = ReturnType<typeof createReturnSpring>;
const playbackDuration = (mainDuration: number, spring: { duration: number } | null) => Math.max(mainDuration, spring?.duration ?? 0);

/** Move the side edges horizontally while the shoulders soften.
 * The skeleton remains 160 units high.
 * Material coordinates follow arc length, including the rounded corners.
 */
type ContourBlend = { at: (u: number) => Point; amount: number };
type MotionOffsets = { extensionOffset: number; extensionScale?: number; orbitOffset: number; orbitScale?: number; contour?: ContourBlend };

function sidePoint(u: number, extension: number, contour: typeof REST_CONTOUR, blend?: ContourBlend): Point {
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
  const point = blend ? lerp(rest, blend.at(u), blend.amount) : rest;
  return { x: point.x - extension * influence, y: point.y };
}

function routePoint(phase: number, extension: number, contour: typeof REST_CONTOUR, blend?: ContourBlend): Point {
  const p = wrap(phase);
  const point = sidePoint((p % .5) * 2, extension, contour, blend);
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
  return renderMotion(time, settings, createOpeningSpring(settings), createReturnSpring(settings));
}

export function createMotionSampler(settings: MotionSettings) {
  const opening = createOpeningSpring(settings);
  const returning = createReturnSpring(settings);
  const openDuration = playbackDuration(settings.openingDuration, opening);
  const closeDuration = playbackDuration(settings.closingDuration, returning);
  return {
    openDuration, closeDuration, closingContact: returning?.contactTime ?? closeDuration,
    closingTurnaround: returning?.turnaroundTime ?? closeDuration,
    closingSpeed: Math.abs(returning?.velocityAt(returning.contactTime) ?? 0),
    closingVelocityAt: (elapsed: number) => returning?.velocityAt(elapsed) ?? 0,
    closingAccelerationAt: (elapsed: number) => returning?.accelerationAt(elapsed) ?? 0,
    openingPeak: opening?.peakTime ?? openDuration,
    frame(direction: 'open' | 'close', elapsed: number, spread = settings.spread, linkedReturn = false, continuousOrbit = false,
      offsets?: MotionOffsets) {
      const openingLeg = direction === 'open';
      const linking = !openingLeg && linkedReturn;
      const p = clamp(elapsed / (openingLeg ? openDuration : linking ? LINKED_CLOSE_DURATION : closeDuration));
      return renderMotion(openingLeg ? OPEN_FRAME * p : mix(OPEN_FRAME, 1, p), { ...settings, spread }, opening, returning, 0, true, linking, continuousOrbit, offsets);
    },
  };
}

export const LINKED_CLOSE_DURATION = 420;

function renderMotion(time: number, settings: MotionSettings, openingSpring: OpeningSpring, returnSpring: ReturnSpring, closingOffset = 0, measureGap = false, linkedReturn = false, continuousOrbit = false,
  offsets?: MotionOffsets) {
  const t = clamp(time);
  const closing = t > OPEN_FRAME || (t === OPEN_FRAME && closingOffset !== 0);
  const segment = closing ? (t - OPEN_FRAME) / (1 - OPEN_FRAME) : t / OPEN_FRAME;
  const mainDuration = closing ? settings.closingDuration : settings.openingDuration;
  const activeSpring = closing ? returnSpring : openingSpring;
  const elapsed = segment * playbackDuration(mainDuration, activeSpring);
  const p = activeSpring && !linkedReturn ? clamp(elapsed / mainDuration) : segment;
  // In a sequence the next opening supplies the rebound. Keep closing travel
  // and tip rotation coupled right up to a single, fully closed contour.
  const gesture = linkedReturn ? p ** 2.15 : shapeEase(p);
  // Opening starts at full force and spends the remaining time settling.
  // Orbit leads the pull through a stronger ease-out, with no startup delay.
  const openingPull = 1 - (1 - p) ** 3;
  const openingOrbit = openingOrbitAt(p);
  const variant = settings.variant ?? 'shared-pull';
  const sharedStrain = variant !== 'baseline';
  const baseOpenness = closing ? 1 - gesture : openingPull;
  const spring = closing ? null : openingSpring?.at(elapsed);
  const impact = closing && !linkedReturn ? returnSpring?.at(elapsed) : null;
  const strain = closing ? 1 - (linkedReturn ? gesture : tensionResponse(gesture, .45))
    : spring?.strain ?? (sharedStrain ? elasticOpening(p, variant === 'shared-orbit' ? 4 : 3, strengthForOvershoot(settings.openingOvershoot), variant)
      : baseOpenness);
  const openness = impact?.openness ?? spring?.openness ?? (sharedStrain ? clamp(strain) : baseOpenness);
  const extension = (impact?.extension ?? settings.spread * (sharedStrain ? strain : baseOpenness)) * (offsets?.extensionScale ?? 1)
    + closingOffset * (impact?.openness ?? 1 - gesture) + (offsets?.extensionOffset ?? 0);
  const contour = openness === 0 ? REST_CONTOUR : openness === 1 ? OPEN_CONTOUR : restContour(mix(8, 18, openness));
  // Grow back continuously with the inward impulse, without a hold or a second
  // reconnection stage. The squared travel keeps early growth restrained.
  const returningTrim = sharedStrain ? 1 - (1 - openness) ** 2 : 1 - gesture ** 2;
  const tailTrim = SHOULDER_TRIM * (closing ? returningTrim : openness ** 1.15);
  const frontTrim = SHOULDER_TRIM * (closing ? returningTrim : 1 - (1 - openness) ** 1.25);
  // Opening gains one full turn and leads the horizontal pull continuously.
  // Returning makes one full turn too, carrying the tail another half-turn
  // into the join rather than stopping its circulation before the line closes.
  // Carry the tips through contact in the same direction as the next opening.
  const linkedOrbit = gesture - 1.5 * p ** 4 * (1 - p);
  const closeOrbit = continuousOrbit && !linkedReturn ? 2 * segment ** 2 - segment ** 3 : gesture;
  const orbit = (closing ? 1 + (linkedReturn ? linkedOrbit : closeOrbit) : openingOrbit) * (offsets?.orbitScale ?? 1) + (offsets?.orbitOffset ?? 0);
  const end = orbit + .5 - frontTrim * .5;
  const originalStart = orbit + tailTrim * .5;
  // A retains its original contour-relative tail proportions.
  const widthFactor = clamp((settings.spread - 70) / 330);
  const tailReduction = closing ? .3 * widthFactor : .45 * widthFactor;
  // D/E compensate for actual horizontal stretch instead of releasing the tail
  // when openness reaches one. Keep the leading tip and its momentum unchanged;
  // shorten only the interval behind it, then release as the turn completes.
  const orbitTravel = closing ? orbit - 1 : orbit;
  const tailEnvelope = Math.sin(Math.PI * orbitTravel) ** 2;
  const stretchRatio = Math.max(0, extension) / 69;
  const originalTailRatio = 1 - tailReduction * Math.sin(Math.PI * openness);
  const tailRatio = sharedStrain
    ? Math.min(originalTailRatio, 1 / (1 + clamp(settings.tailShortening) * stretchRatio * tailEnvelope))
    : originalTailRatio;
  const start = end - (end - originalStart) * tailRatio;
  const points = Array.from({ length: SAMPLES + 1 }, (_, i) => routePoint(mix(start, end, i / SAMPLES), extension, contour, offsets?.contour));
  return {
    path: tracePath(points),
    extension,
    openness,
    innerEdge: measureGap ? points.reduce((min, point) => Math.min(min, Math.abs(point.x)), Infinity) : 0,
    phaseNow: orbit,
    phase: t === 0 || t === 1 ? 'idle' : closing ? p === 1 ? 'return-settling' : 'return'
      : t === OPEN_FRAME ? 'open' : p === 1 ? 'settling' : 'split',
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
  let spring = createOpeningSpring(config);
  let returning = createReturnSpring(config);
  let openingLength = playbackDuration(config.openingDuration, spring);
  let closingLength = playbackDuration(config.closingDuration, returning);
  let interrupted: { spring: NonNullable<OpeningSpring>; elapsed: number } | null = null;
  let mode: 'idle' | 'opening' | 'open' | 'closing' | 'preview' = 'idle';
  let progress = 0;
  let elapsed = 0;
  let previousTime: number | null = null;
  let visible = true;
  let frame = 0;
  let phase = '';
  let destroyed = false;

  const render = () => {
    const carriedOffset = interrupted && mode === 'closing'
      ? interrupted.spring.offsetAt(interrupted.elapsed + elapsed) : 0;
    const state = renderMotion(progress, config, spring, returning, carriedOffset);
    contour.setAttribute('d', state.path);
    const nextPhase = mode === 'preview' ? 'preview' : mode === 'open' ? 'open'
      : mode === 'closing' && progress === OPEN_FRAME && interrupted ? 'return' : state.phase;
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
      const p = clamp(elapsed / openingLength);
      progress = OPEN_FRAME * p;
      if (p === 1) mode = 'open';
    } else if (mode === 'closing') {
      elapsed += delta;
      const p = clamp(elapsed / closingLength);
      progress = mix(OPEN_FRAME, 1, p);
      if (p === 1) {
        mode = 'idle'; interrupted = null;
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
      if (mode === 'closing') { mode = 'idle'; progress = 1; interrupted = null; }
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
      const settling = mode === 'opening' && elapsed >= config.openingDuration;
      if ((mode === 'opening' && !settling) || mode === 'closing') return;
      interrupted = settling && spring && !media.matches ? { spring, elapsed } : null;
      if (settling || mode === 'open' || (mode === 'preview' && progress >= OPEN_FRAME && progress < 1)) {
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
      mode = 'preview'; progress = clamp(value); interrupted = null;
      cancelAnimationFrame(frame); frame = 0; previousTime = null; render();
    },
    update(value) {
      if (mode === 'opening' || mode === 'closing') {
        const key = mode === 'opening' ? 'openingDuration' : 'closingDuration';
        if (config[key] !== value[key]) {
          elapsed = elapsed >= config[key] ? value[key] + (elapsed - config[key]) : elapsed * value[key] / config[key];
        }
      }
      config = value;
      spring = createOpeningSpring(config);
      returning = createReturnSpring(config);
      openingLength = playbackDuration(config.openingDuration, spring);
      closingLength = playbackDuration(config.closingDuration, returning);
      if (mode === 'opening') progress = clamp(elapsed / openingLength) * OPEN_FRAME;
      if (mode === 'closing') progress = mix(OPEN_FRAME, 1, clamp(elapsed / closingLength));
      render();
    },
    destroy() { destroyed = true; cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); media.removeEventListener('change', reducedMotion); },
  };
}
