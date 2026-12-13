export const clipFps = 30;
export const clipFrames = 6 * clipFps;
export const openFrame = 18;
export const gatherFrame = 132;
export const isOpenFrame = (frame: number) => frame >= openFrame && frame < gatherFrame;
