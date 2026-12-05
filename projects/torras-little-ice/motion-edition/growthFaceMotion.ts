import type { FaceEntry, faceActionTiming } from '../playground/Faces';

type Timing = ReturnType<typeof faceActionTiming>;
const pauses: Record<FaceEntry['motion'], number> = {
  sway: 960, wave: 850, blink: 1100, bounce: 780, breathe: 1350, dash: 680,
};

/** Use Face's original action, starting on the opening impulse and meeting
 * its accent at the actual bracket peak. Later repeats include a quiet hold;
 * the action's final and initial transforms are both identity at each wrap. */
export function growthFaceClock(age: number, openingPeak: number, timing: Timing, motion: FaceEntry['motion']) {
  const t = Math.max(0, age), p = Math.min(1, t / openingPeak);
  const action = t >= openingPeak ? timing.peak + t - openingPeak
    : timing.start + (timing.peak - timing.start) * (p + .22 * Math.sin(Math.PI * p) * p * (1 - p));
  const end = timing.start + timing.duration + timing.travel;
  const cycle = end + pauses[motion];
  return Math.min(end, action % cycle);
}
