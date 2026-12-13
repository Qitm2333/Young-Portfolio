export const clipFps = 30;
export const clipFrames = 6 * clipFps;
export type ClipTiming = readonly { openFrame: number; gatherFrame: number }[];
export const distanceTiming: ClipTiming = [{ openFrame: 18, gatherFrame: 132 }];
export const lookingUpTiming: ClipTiming = [
  { openFrame: 9, gatherFrame: 31 },
  { openFrame: 60, gatherFrame: 135 },
];
export const isOpenFrame = (frame: number, timing: ClipTiming) =>
  timing.some(({ openFrame, gatherFrame }) => frame >= openFrame && frame < gatherFrame);
