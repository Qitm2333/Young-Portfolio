import { DEFAULT_SETTINGS, REST_HEX_EXTENTS, returnContactSpeed } from '../hex-flow/motion';

export const CUBE_OPEN_SPIN_DURATION = 360;
export const CUBE_MAIN_RETURN_DURATION = 600;
export const CUBE_SPIN_DAMPING = 85;
export const CUBE_IDLE_SPEED = .55;
export const CUBE_RETURN_MOMENTUM = .45;
export const CUBE_REFERENCE_SCALE = .35;
export type CubeSpeedCurve = 'trajectory' | 'linear-fit' | 'linear-points' | 'smooth';

const contactSpeedAnchors = [
  { duration: 300, speed: 1200 },
  { duration: 400, speed: 1000 },
  { duration: 500, speed: 800 },
  { duration: 600, speed: 500 },
  { duration: 800, speed: 400 },
];

const secants = contactSpeedAnchors.slice(0, -1).map((point, index) =>
  (contactSpeedAnchors[index + 1].speed - point.speed) / (contactSpeedAnchors[index + 1].duration - point.duration));
const intervals = contactSpeedAnchors.slice(0, -1).map((point, index) =>
  contactSpeedAnchors[index + 1].duration - point.duration);

function endpointTangent(h0: number, h1: number, m0: number, m1: number) {
  const tangent = ((2 * h0 + h1) * m0 - h0 * m1) / (h0 + h1);
  if (Math.sign(tangent) !== Math.sign(m0)) return 0;
  if (Math.sign(m0) !== Math.sign(m1) && Math.abs(tangent) > Math.abs(3 * m0)) return 3 * m0;
  return tangent;
}

const tangents = Array.from({ length: contactSpeedAnchors.length }, (_, index) => {
  if (index === 0) return endpointTangent(intervals[0], intervals[1], secants[0], secants[1]);
  if (index === secants.length) return endpointTangent(intervals[index - 1], intervals[index - 2], secants[index - 1], secants[index - 2]);
  const before = secants[index - 1], after = secants[index];
  if (before === 0 || after === 0 || Math.sign(before) !== Math.sign(after)) return 0;
  const beforeWidth = intervals[index - 1], afterWidth = intervals[index];
  const beforeWeight = 2 * afterWidth + beforeWidth, afterWeight = afterWidth + 2 * beforeWidth;
  return (beforeWeight + afterWeight) / (beforeWeight / before + afterWeight / after);
});

function smoothPointCurve(duration: number) {
  const last = contactSpeedAnchors.length - 1;
  if (duration <= contactSpeedAnchors[0].duration) return contactSpeedAnchors[0].speed;
  if (duration >= contactSpeedAnchors[last].duration) return contactSpeedAnchors[last].speed;
  const index = contactSpeedAnchors.findIndex((point, i) => i < last && duration <= contactSpeedAnchors[i + 1].duration);
  const left = contactSpeedAnchors[index], right = contactSpeedAnchors[index + 1];
  const width = right.duration - left.duration, t = (duration - left.duration) / width;
  const h00 = 2 * t ** 3 - 3 * t ** 2 + 1, h10 = t ** 3 - 2 * t ** 2 + t;
  const h01 = -2 * t ** 3 + 3 * t ** 2, h11 = t ** 3 - t ** 2;
  return h00 * left.speed + h10 * width * tangents[index] + h01 * right.speed + h11 * width * tangents[index + 1];
}

function measuredLinearCurve(duration: number) {
  const last = contactSpeedAnchors.length - 1;
  if (duration <= contactSpeedAnchors[0].duration) return contactSpeedAnchors[0].speed;
  if (duration >= contactSpeedAnchors[last].duration) {
    const slope = secants[last - 1];
    return Math.max(250, contactSpeedAnchors[last].speed + slope * (duration - contactSpeedAnchors[last].duration));
  }
  const index = contactSpeedAnchors.findIndex((point, i) => i < last && duration <= contactSpeedAnchors[i + 1].duration);
  const left = contactSpeedAnchors[index], right = contactSpeedAnchors[index + 1];
  const progress = (duration - left.duration) / (right.duration - left.duration);
  return left.speed + (right.speed - left.speed) * progress;
}

function fittedLinearCurve(duration: number) {
  const count = contactSpeedAnchors.length;
  const meanX = contactSpeedAnchors.reduce((sum, point) => sum + point.duration, 0) / count;
  const meanY = contactSpeedAnchors.reduce((sum, point) => sum + point.speed, 0) / count;
  const covariance = contactSpeedAnchors.reduce((sum, point) => sum + (point.duration - meanX) * (point.speed - meanY), 0);
  const variance = contactSpeedAnchors.reduce((sum, point) => sum + (point.duration - meanX) ** 2, 0);
  const slope = covariance / variance;
  return Math.max(250, Math.min(1200, meanY + slope * (duration - meanX)));
}

function targetContactSpeed(duration: number, curve: CubeSpeedCurve) {
  if (curve === 'linear-fit') return fittedLinearCurve(duration);
  if (curve === 'smooth') return smoothPointCurve(duration);
  return measuredLinearCurve(duration);
}

/** Fit the tested values at the default 400-unit spread while preserving the
 * motion sampler's width scaling. Three curve options let the values be judged
 * by feel: least-squares line, exact linear segments, and monotone cubic.
 */
export function calibratedContactSpeed(actualSpeed: number, duration: number, curve: CubeSpeedCurve) {
  if (curve === 'trajectory') return actualSpeed;
  const referenceSpeed = returnContactSpeed(DEFAULT_SETTINGS.spread, duration) * CUBE_REFERENCE_SCALE;
  return actualSpeed * targetContactSpeed(duration, curve) / referenceSpeed;
}

/** Convert the actual inward contact velocity to an angular impulse.
 * Material circulating around a deforming path is not a rigid-body spin:
 * its playback includes spring settling and must not set the cube's speed.
 * The effective lever is in model units, so resizing preserves the transfer.
 */
export function returnAngularSpeed(inwardSpeedPx: number, scale: number) {
  const leverPx = REST_HEX_EXTENTS.halfWidth * .5 * scale;
  return Math.hypot(CUBE_IDLE_SPEED, inwardSpeedPx / leverPx * CUBE_RETURN_MOMENTUM);
}

/** Release excess rotation with a gradual onset of drag. Both angle and speed
 * remain continuous; the duration emerges from the impulse and damping.
 */
export function createCubeCoast(initialSpeed: number, damping: number) {
  const drag = 7 * Math.max(.25, Math.min(2, damping));
  const excess = Math.max(0, initialSpeed - CUBE_IDLE_SPEED);
  return {
    angleAt(seconds: number) {
      const t = Math.max(0, seconds), u = drag * t;
      return CUBE_IDLE_SPEED * t + excess / drag * (2 - (2 + u) * Math.exp(-u));
    },
    speedAt(seconds: number) {
      const u = drag * Math.max(0, seconds);
      return CUBE_IDLE_SPEED + excess * (1 + u) * Math.exp(-u);
    },
  };
}

export function openingSpin(start: number, entrySpeed: number, exitSpeed: number, period: number) {
  const seconds = CUBE_OPEN_SPIN_DURATION / 1000;
  // Leave enough angular travel to accelerate continuously, taking the next
  // matching silhouette ahead. A slow idle normally needs 90–180 degrees.
  const minimumTravel = Math.max(Math.PI / 2, entrySpeed * seconds * 1.05);
  const target = Math.ceil((start + minimumTravel) / period) * period;
  const travel = target - start;
  const remainder = travel - entrySpeed * seconds;
  const power = (exitSpeed - entrySpeed) * seconds / remainder;
  return {
    target,
    angleAt(progress: number) {
      const p = Math.max(0, Math.min(1, progress));
      return start + entrySpeed * seconds * p + remainder * p ** power;
    },
    speedAt(progress: number) {
      const p = Math.max(0, Math.min(1, progress));
      return entrySpeed + remainder / seconds * power * p ** (power - 1);
    },
  };
}
