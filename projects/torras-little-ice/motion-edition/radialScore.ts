import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';

export const RADIAL_SCALE = .74;
export const RADIAL_ROOM = 520;
export const RADIAL_COPY_GAP = 32;
export const RADIAL_BEAT = 5000;
export const RADIAL_PERIOD = RADIAL_BEAT * 30;
export const RADIAL_AXES = [0, 60, 120] as const;
export type RadialStudy = 'spin' | 'piston';
const ENTRY = 180;
const PISTON_CYCLE = 660;
const PISTON_COUNT = 3;
const PISTON_DEPTH = .34;

const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;
const spread = ((RADIAL_ROOM / 2 + 18) / RADIAL_SCALE - offset) / slope;
const settings = { ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' as const,
  spread, openingDuration: 660, closingDuration: 620, returnSpeedLimit: 430 };
const sampler = createMotionSampler(settings);
const pistonPeak = sampler.frame('open', sampler.openingPeak).extension;
const pistonReturn = createMotionSampler({ ...settings, spread: pistonPeak });
const PISTON_START = ENTRY + sampler.openingPeak;
const PISTON_CLOSE = PISTON_START + PISTON_CYCLE * PISTON_COUNT;
const timing = (study: RadialStudy) => study === 'piston'
  ? { closeAt: PISTON_CLOSE, beatDuration: 4000, drift: 4, loopBeats: 30 }
  : { closeAt: 3040, beatDuration: RADIAL_BEAT, drift: 8, loopBeats: 30 };
// Share A's angular impulse instead of shrinking B's momentum to fit a 60°
// beat. B keeps its gentle open drift and completes 96° per beat; thirty beats
// bring both its six captions and its orientation back to the loop origin.
const SPIN_IMPULSE = 120 - 8 * RADIAL_BEAT / 1000;
const OPENING_IMPULSE = 12;
const OPENING_ATTACK = 80;
const OPENING_RELEASE = 1200;
const SPIN_RELEASE = 1100;
const SPIN_DRAG = SPIN_RELEASE / 400;
const spinFloor = Math.exp(-SPIN_DRAG);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
// Integral of quintic smoothstep: the angular speed, rather than the angle,
// ramps up through the actual closing contact. From that instant, a drag
// response carries the same velocity into the seed and continuously reduces it.
const smoothTravel = (n: number) => { const p = clamp(n); return p ** 4 * (2.5 + p * (-3 + p)); };
const coastTravel = (n: number) => {
  const p = clamp(n);
  // Remove the tiny terminal tangent from the exponential so both speed and
  // acceleration meet the underlying drift cleanly at the end of the coast.
  return ((1 - Math.exp(-SPIN_DRAG * p)) / SPIN_DRAG
    - spinFloor * ((1 + SPIN_DRAG) * p - SPIN_DRAG * p ** 2 / 2))
    / (1 - spinFloor * (1 + SPIN_DRAG));
};
const spinTravel = (elapsed: number) => {
  if (elapsed <= 0) return 0;
  const contact = sampler.closingContact;
  const attack = contact * smoothTravel(elapsed / contact);
  const release = SPIN_RELEASE * coastTravel((elapsed - contact) / SPIN_RELEASE);
  return (attack + release) / (contact / 2 + SPIN_RELEASE * coastTravel(1));
};
const openingTravel = (elapsed: number) => {
  if (elapsed <= 0) return 0;
  const attack = OPENING_ATTACK * smoothTravel(elapsed / OPENING_ATTACK);
  const release = OPENING_RELEASE * coastTravel((elapsed - OPENING_ATTACK) / OPENING_RELEASE);
  return (attack + release) / (OPENING_ATTACK / 2 + OPENING_RELEASE * coastTravel(1));
};

export function radialTime(time: number, study: RadialStudy = 'spin') {
  const { closeAt, drift, beatDuration, loopBeats } = timing(study);
  const openingImpulse = study === 'spin' ? OPENING_IMPULSE : 0;
  const turn = SPIN_IMPULSE + openingImpulse + drift * beatDuration / 1000;
  const t = Math.max(0, time) % (beatDuration * loopBeats);
  const beat = Math.floor(t / beatDuration), age = t - beat * beatDuration;
  // Opening gets a short push, then settles onto the existing 8°/s drift.
  // Closing keeps its accepted contact speed and damping independently.
  const impulse = SPIN_IMPULSE * spinTravel(age - closeAt)
    + openingImpulse * openingTravel(age - ENTRY);
  return { beat: beat % 6, age, rotation: -(turn * beat + drift * age / 1000 + impulse) };
}

export function createRadialScore(axis: number, study: RadialStudy = 'spin') {
  const returning = study === 'piston' ? pistonReturn : sampler;
  const rest = sampler.frame('open', 0);
  const cache = new Map<number, typeof rest>();
  const sample = (direction: 'open' | 'close', age: number) => {
    const motion = direction === 'open' ? sampler : returning;
    const duration = direction === 'open' ? motion.openDuration : motion.closeDuration;
    const tick = Math.round(Math.max(0, Math.min(duration, age)) * .12);
    const key = tick + (direction === 'close' ? 10000 : 0);
    if (!cache.has(key)) cache.set(key, motion.frame(direction, Math.min(duration, tick / .12)));
    return cache.get(key)!;
  };
  const piston = (age: number) => {
    const tick = Math.round((age - PISTON_START) * .12), key = -tick - 1;
    if (!cache.has(key)) {
      const elapsed = Math.max(0, tick / .12);
      const extension = pistonPeak - spread * PISTON_DEPTH
        * (1 - Math.cos(2 * Math.PI * elapsed / PISTON_CYCLE)) / 2;
      const openingAge = Math.min(sampler.openDuration, sampler.openingPeak + elapsed);
      const base = sampler.frame('open', openingAge);
      // At the first outermost point, continue the inward stroke immediately.
      // Let the original tip circulation finish while extension follows the
      // piston, rather than snapping to the fully settled bracket path.
      cache.set(key, sampler.frame('open', openingAge, spread, false, false,
        { extensionOffset: extension - base.extension, orbitOffset: 0 }));
    }
    return cache.get(key)!;
  };
  const entry = study === 'piston' ? ENTRY : ENTRY + axis * 55;
  const { closeAt, beatDuration } = timing(study);
  return { rest, open: study === 'piston' ? returning.frame('open', returning.openDuration) : sample('open', sampler.openDuration),
    entry, closeAt, beatDuration, pistonStart: PISTON_START, contact: closeAt + returning.closingContact,
    visible(time: number) {
      const { age } = radialTime(time, study);
      return axis === 0 || (age >= entry && age < closeAt + returning.closingContact);
    },
    at(time: number) {
      const { age } = radialTime(time, study);
      if (age < entry || age >= closeAt + returning.closeDuration) return rest;
      if (study === 'piston' && age >= PISTON_START && age < closeAt) return piston(age);
      return age < closeAt ? sample('open', age - entry) : sample('close', age - closeAt);
    },
    shoulder(extension: number) { return (REST_HEX_EXTENTS.halfWidth + extension) * RADIAL_SCALE + RADIAL_COPY_GAP; },
  };
}
