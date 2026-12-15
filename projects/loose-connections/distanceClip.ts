export const clipFps = 60;
export const clipFrames = 6 * clipFps;
export type ClipTiming = readonly { openFrame: number; gatherFrame: number }[];
function interval(open: number, gather: number) {
  return {openFrame: Math.round(open * clipFps), gatherFrame: Math.round(gather * clipFps)};
}
export const distanceTiming: ClipTiming = [interval(.6, 4.4)];
export const lookingUpTiming: ClipTiming = [interval(.3, 4.5)];
const becomingTiming: ClipTiming = [interval(.3, 4.5)];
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
