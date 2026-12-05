import { createMotionSampler, DEFAULT_SETTINGS } from '../hex-flow/motion';

export type KineticStudy = 'closer' | 'relay';
export const KINETIC_SCALE = .43;
export const KINETIC_PITCH = 86;
export const KINETIC_PERIOD = { closer: 10200, relay: 11200 };
const mod = (n: number, d: number) => ((n % d) + d) % d;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const p = clamp(n); return p * p * p * (10 + p * (-15 + p * 6)); };

// A single directed arrival: gain speed early, then shed it without reversing.
// The field never rebounds as one elastic sheet. Only the M-2 marks spring.
function arrive(milliseconds: number, duration: number) {
  const p = clamp(milliseconds / duration);
  return 1 - (1 - p) ** 5 * (1 + 5 * p);
}

const BEFORE = ['a little room for', 'somewhere along the way', 'nothing needs to happen at once',
  'a small change of plans', 'leave the afternoon open', 'take the long way around',
  'while the world keeps turning', 'a thought, a pause, a daydream', 'begin again, differently'];
const AFTER = ['whatever comes next', 'no particular plan', 'more than meets the eye',
  'see where the day takes us', 'a little less hurry', 'for something good to grow',
  'follow the feeling', 'one thing leads to another', 'stay for another minute'];
const CONTENT = {
  closer: ['all at once', '🌱', 'a small surprise', 'room to play', '〜(￣▽￣〜)', 'hello, again',
    'out of the blue', '☕', 'oh, there you are', 'and a little more', '(*˘︶˘*)'],
  relay: ['here we go', 'then another', 'off we go', 'a little detour', '〜(￣▽￣〜)', 'out of line',
    'and back again', '🌱', 'find a rhythm', 'let it happen', '(*˘︶˘*)'],
};
const XS = [-160, 240, -90, 150, -230, 60, -110, 210, -180, 110, -20];

export function createKineticRows(study: KineticStudy, height: number) {
  const half = Math.ceil(height / KINETIC_PITCH / 2) + 3;
  return Array.from({ length: half * 2 + 1 }, (_, i) => {
    const row = i - half, slot = mod(row + 5, CONTENT[study].length);
    const content = CONTENT[study][slot];
    const before = BEFORE[mod(row, BEFORE.length)], after = AFTER[mod(row + 3, AFTER.length)];
    return { row, x: row === 0 ? 0 : XS[slot], y: row * KINETIC_PITCH, content,
      hero: row === 0 || row === -5 || row === 4, focus: row === 0 || mod(row, 4) === 1,
      italic: mod(row, 3) === 0, symbol: row === 0 || mod(row, 5) !== 2,
      emoji: /\p{Extended_Pictographic}/u.test(content), before, after,
      lead: `${AFTER[mod(row + 4, AFTER.length)]}; ${BEFORE[mod(row + 6, BEFORE.length)]}; `,
      tail: `; ${BEFORE[mod(row + 3, BEFORE.length)]}; ${AFTER[mod(row + 7, AFTER.length)]}` };
  });
}
export type KineticRow = ReturnType<typeof createKineticRows>[number];
export type StripPose = {
  x: number; y: number; z: number; rx: number; ry: number; rz: number;
  scale: number; reveal: number; visible: boolean; phase: 'seed' | 'enter' | 'hold' | 'exit';
};

export function kineticTiming(study: KineticStudy, row: number, height: number) {
  const half = Math.ceil(height / KINETIC_PITCH / 2) + 3;
  const entry = row === 0 ? 240 : study === 'closer' ? 360 + Math.abs(row) * 46 + mod(row, 2) * 70 : 340 + (row + half) * 54;
  const exit = row === 0 ? (study === 'closer' ? 8100 : 9300)
    : study === 'closer' ? 6650 + Math.abs(row) * 56 : 6900 + (row + half) * 62;
  return { entry, exit };
}

/** The camera stays put. Each printed strip has its own large entrance and
 * departure in material space; a little perspective only accompanies it. */
export function kineticStrip(study: KineticStudy, row: KineticRow, time: number, width: number, height: number): StripPose {
  const t = mod(time, KINETIC_PERIOD[study]);
  const timing = kineticTiming(study, row.row, height);
  const core = row.row === 0;
  const direction = mod(row.row, 2) === 0 ? 1 : -1;
  const seed: StripPose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: .68, reveal: 0, visible: core, phase: 'seed' };
  if (t < timing.entry) return seed;
  const q = arrive(t - timing.entry, study === 'closer' ? 760 : 920);
  const orient = arrive(t - timing.entry, study === 'closer' ? 640 : 820);
  const settle = 1 - q;
  const sway = smooth((t - timing.entry - 1300) / 600);
  const tilt = study === 'closer' ? -9 : -12;
  const radians = tilt * Math.PI / 180;
  const baseX = row.x * Math.cos(radians) - row.y * Math.sin(radians) + sway * 10 * Math.sin(t / 1800 + row.row * .46);
  const baseY = row.x * Math.sin(radians) + row.y * Math.cos(radians);
  // Rotate anchors and baselines together. Tilting each strip around its own
  // uneven anchor would squeeze neighbouring lines into one another.
  const angle = tilt + sway * .18 * Math.sin(t / 2100 + row.row * .25);
  const entryX = core ? 0 : direction * (width * 1.45 + Math.abs(row.row) * 45);
  const entryY = study === 'closer' ? 0 : -height * .85;
  const pose: StripPose = {
    x: core ? baseX * q : baseX + entryX * settle,
    y: core ? baseY * q : study === 'closer' ? baseY * q : baseY + (entryY - baseY) * settle,
    z: study === 'relay' && !core ? -2400 * settle : 0,
    rx: study === 'relay' && !core ? 108 * settle : 0,
    ry: study === 'relay' && !core ? direction * 48 * settle : 0,
    rz: core ? angle * orient : angle + direction * (study === 'closer' ? 92 : 125) * (1 - orient),
    scale: core ? .68 + .32 * q : study === 'closer' ? Math.max(.002, q) : 1,
    reveal: core ? clamp(q) : clamp(q * 1.3), visible: true,
    phase: t < timing.entry + 1550 ? 'enter' : 'hold',
  };
  if (t < timing.exit) return pose;
  const duration = core ? 1250 : study === 'closer' ? 1350 : 1200;
  const p = clamp((t - timing.exit) / duration);
  if (core) {
    const exit = smooth(p);
    return { ...seed, x: baseX * (1 - exit), y: baseY * (1 - exit), rz: angle * (1 - exit), scale: 1 - .32 * exit, reveal: 1 - exit,
      phase: p < 1 ? 'exit' : 'seed' };
  }
  // Accelerate out of the frame, rather than braking to a stop at its edge.
  const pull = p * p * p;
  return { ...pose,
    x: baseX + direction * (width * 2.5 + 2200) * pull,
    y: study === 'closer' ? baseY * (1 - smooth(p)) - height * .5 * pull : baseY + height * .9 * pull,
    z: study === 'relay' ? Math.min(width, height) * .55 * pull : 0,
    rx: study === 'relay' ? -105 * smooth(p) : 0,
    ry: study === 'relay' ? direction * 42 * smooth(p) : 0,
    rz: angle + direction * (study === 'closer' ? 135 : 155) * smooth(p),
    scale: study === 'closer' ? Math.max(.08, 1 - .92 * smooth(p)) : 1 + .3 * pull,
    reveal: 1, visible: p < 1, phase: 'exit' };
}

const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;

export function createKineticMotion(width: number) {
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2',
    spread: Math.max(1, ((width / 2 + 18) / KINETIC_SCALE - offset) / slope),
    openingDuration: 720, closingDuration: 680, returnSpeedLimit: 430 });
  const rest = sampler.frame('open', 0);
  const cache = new Map<number, typeof rest>();
  const sample = (direction: 'open' | 'close', elapsed: number) => {
    const duration = direction === 'open' ? sampler.openDuration : sampler.closeDuration;
    // Only material-space geometry is cached. Fly-in transforms remain fully
    // continuous, even at high refresh rates and when seeking backwards.
    const tick = Math.round(Math.max(0, Math.min(duration, elapsed)) * .12);
    const key = tick + (direction === 'close' ? 10000 : 0);
    if (!cache.has(key)) cache.set(key, sampler.frame(direction, Math.min(duration, tick / .12)));
    return cache.get(key)!;
  };
  return { rest, openDuration: sampler.openDuration, closeDuration: sampler.closeDuration,
    pose(study: KineticStudy, row: KineticRow, time: number, height: number) {
      const t = mod(time, KINETIC_PERIOD[study]);
      const { entry, exit } = kineticTiming(study, row.row, height);
      const start = entry + (row.row === 0 ? 110 : 180);
      const closingAt = row.row === 0 ? exit - sampler.closeDuration - 120 : exit - 230;
      if (!row.symbol || t < start || t >= closingAt + sampler.closeDuration) return rest;
      if (t >= closingAt) return sample('close', t - closingAt);
      return sample('open', Math.min(sampler.openDuration, t - start));
    },
    open: sample('open', sampler.openDuration),
  };
}
