export const clipFps = 30;
export const clipFrames = 6 * clipFps;
export type ClipTiming = readonly { openFrame: number; gatherFrame: number }[];
export const distanceTiming: ClipTiming = [{ openFrame: 18, gatherFrame: 132 }];
export const lookingUpTiming: ClipTiming = [
  { openFrame: 9, gatherFrame: 31 },
  { openFrame: 60, gatherFrame: 135 },
];
const becomingTiming: ClipTiming = [{ openFrame: 9, gatherFrame: 135 }];
export function clipTiming(variation: string): ClipTiming {
  switch (variation) {
    case 'depth': return distanceTiming;
    case 'below': return lookingUpTiming;
    case 'grow': return becomingTiming;
    default: return [];
  }
}

export function willowFocus(center: number, amplitude: number, seconds: number) {
  const phase = 2 * Math.PI * seconds * clipFps / clipFrames;
  return center - amplitude * Math.sin(phase);
}

export const isOpenFrame = (frame: number, timing: ClipTiming) =>
  timing.some(({ openFrame, gatherFrame }) => frame >= openFrame && frame < gatherFrame);
