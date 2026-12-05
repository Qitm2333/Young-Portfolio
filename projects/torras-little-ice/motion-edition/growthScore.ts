import { createMotionSampler, DEFAULT_SETTINGS } from '../hex-flow/motion';
import type { FaceEntry } from '../playground/Faces';

export const GROWTH_STEP = 1400;
export const GROWTH_STEP_MIN = 300;
export const GROWTH_STEP_MAX = 4000;
export const growthStep = (value: number) => Number.isFinite(value)
  ? Math.max(GROWTH_STEP_MIN, Math.min(GROWTH_STEP_MAX, value)) : GROWTH_STEP;
export const GROWTH_PITCH = 238;
export const GROWTH_SCALE = .6;
export const GROWTH_RIPPLE_DELAY = 64;
export const GROWTH_FACES = [
  { id: 'hello', text: '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧', motion: 'wave' },
  { id: 'delight', text: '٩(ˊᗜˋ*)و', motion: 'bounce' },
  { id: 'lounging', text: '_(:з」∠)_', motion: 'breathe' },
  { id: 'hug', text: '(づ｡◕‿‿◕｡)づ', motion: 'sway' },
  { id: 'bear', text: 'ʕ •ᴥ•ʔ', motion: 'blink' },
  { id: 'dance', text: '〜(￣▽￣〜)', motion: 'sway' },
  { id: 'table-flip', text: '(╯°□°）╯︵ ┻━┻', motion: 'wave' },
  { id: 'wink', text: '(｡•̀ᴗ-)✧', motion: 'blink' },
  { id: 'tidy', text: '┬─┬ノ( º _ ºノ)', motion: 'wave' },
  { id: 'cheer', text: 'ヽ(•‿•)ノ', motion: 'bounce' },
  { id: 'sleepy', text: '( ˘ω˘ )', motion: 'breathe' },
  { id: 'running', text: 'ε=ε=┌( >_<)┘', motion: 'dash' },
  { id: 'content', text: '(*˘︶˘*).｡.:*♡', motion: 'breathe' },
  { id: 'ready', text: '୧( •̀ᴗ•́ )୨', motion: 'bounce' },
  { id: 'walking', text: 'ᕕ( ᐛ )ᕗ', motion: 'dash' },
  { id: 'kiss', text: '(っ˘з(˘⌣˘ )', motion: 'sway' },
] satisfies FaceEntry[];
export const growthFaceIndex = (index: number) => ((index * 7) % GROWTH_FACES.length + GROWTH_FACES.length) % GROWTH_FACES.length;

function riseResponse(milliseconds: number, distance: number) {
  if (milliseconds <= 0) return 0;
  if (milliseconds >= 1000) return 1;
  const seconds = milliseconds / 1000;
  const damping = .68 + distance * .025, frequency = 13.7 - distance * .25;
  const decay = damping * frequency, oscillation = frequency * Math.sqrt(1 - damping * damping);
  const residual = Math.exp(-decay * seconds) * (Math.cos(oscillation * seconds) + decay / oscillation * Math.sin(oscillation * seconds));
  // Fade only the subpixel remainder into a true hold, without a cutoff jump.
  const p = Math.max(0, Math.min(1, (milliseconds - 800) / 200));
  const keep = 1 - p * p * p * (10 + p * (-15 + p * 6));
  return 1 - residual * keep;
}

/** Each birth gives the page one upward impulse. Older faces receive it later
 * and with more damping, so momentum travels up the stack instead of moving
 * the whole composition on one rigid camera curve. */
export function growthCamera(time: number, row?: number, interval = GROWTH_STEP) {
  const step = growthStep(interval);
  const t = Math.max(0, time), generation = Math.floor(t / step);
  const sourceRow = row ?? generation;
  // Short intervals can overlap several ripples. Keep every unfinished impulse
  // instead of snapping older ones to their target on the next birth.
  const settled = Math.max(0, Math.floor((t - 1000 - 6 * GROWTH_RIPPLE_DELAY) / step));
  let travel = settled * GROWTH_PITCH;
  for (let beat = settled + 1; beat <= generation; beat++) {
    const distance = Math.min(6, Math.max(0, beat - sourceRow));
    travel += GROWTH_PITCH * riseResponse(t - beat * step - distance * GROWTH_RIPPLE_DELAY, distance);
  }
  return travel;
}
export function growthWindow(time: number, height: number, interval = GROWTH_STEP) {
  // A spring may cross the target more than once. Mount rows by generation,
  // not by camera position, so its rebound cannot churn the visible window.
  const step = growthStep(interval);
  const center = Math.floor(Math.max(0, time) / step);
  const reach = Math.ceil(height / GROWTH_PITCH / 2) + 2;
  const overlapping = Math.max(0, Math.ceil((1000 + 6 * GROWTH_RIPPLE_DELAY) / step) - 1);
  return { start: Math.max(0, center - reach - overlapping), end: center + reach + 2 };
}
export function growthBirth(index: number, time: number, interval = GROWTH_STEP) {
  const age = time - index * growthStep(interval);
  return { visible: age >= 0, y: index * GROWTH_PITCH };
}

const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;

export function createGrowthMotion(width: number, interval = GROWTH_STEP) {
  const step = growthStep(interval);
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2',
    spread: Math.max(1, ((width / 2 + 28) / GROWTH_SCALE - offset) / slope),
    openingDuration: 620, returnSpeedLimit: 430 });
  const cache = new Map<number, ReturnType<typeof sampler.frame>>();
  const pose = (elapsed: number) => {
    const tick = Math.round(Math.max(0, Math.min(sampler.openDuration, elapsed)) * .12);
    if (!cache.has(tick)) cache.set(tick, sampler.frame('open', Math.min(sampler.openDuration, tick / .12)));
    return cache.get(tick)!;
  };
  return { openDuration: sampler.openDuration, openingPeak: sampler.openingPeak, rest: pose(0), open: pose(sampler.openDuration),
    at(index: number, time: number) {
      const openingAge = time - index * step;
      return { openingAge, pose: pose(openingAge) };
    } };
}
