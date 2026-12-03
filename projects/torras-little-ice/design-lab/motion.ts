import { createMotionSampler, DEFAULT_SETTINGS } from '../hex-flow/motion';

export const LOOP_MS = 7200;
export const INK = '#20221f';
export const PAPER = '#f3f1e9';
export const RED = '#f04b2e';
export const ACID = '#d9f35e';
export const mod = (n: number, d: number) => ((n % d) + d) % d;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (v: number) => { const p = clamp(v); return p * p * (3 - 2 * p); };

const samplers = new Map<number, ReturnType<typeof createMotionSampler>>();
function samplerFor(spread: number) {
  if (!samplers.has(spread)) samplers.set(spread, createMotionSampler({ ...DEFAULT_SETTINGS,
    variant: 'velocity-spring-2', openingDuration: 1000, closingDuration: 950,
    springDamping: 78, spread, tailShortening: .3,
  }));
  return samplers.get(spread)!;
}

/** Keep the approved contour and spring in one coordinate system. Poster motion
 * only sequences these samples; it never stretches the resulting SVG path. */
export function shapeFrame(time: number, spread: number, offset = 0) {
  const at = mod(time + offset, LOOP_MS);
  const sampler = samplerFor(spread);
  if (at < 520) return sampler.frame('open', 0);
  if (at < 2300) return sampler.frame('open', at - 520);
  if (at < 4780) return sampler.frame('open', sampler.openDuration);
  if (at < 6600) return sampler.frame('close', at - 4780);
  return sampler.frame('open', 0);
}

export function openFrame(spread: number) {
  const sampler = samplerFor(spread);
  return sampler.frame('open', sampler.openDuration);
}
