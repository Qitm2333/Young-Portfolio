// Time is the cubic's x coordinate, not its path parameter.
export type Timing = [number, number, number, number];
export function isTiming(input: unknown): input is Timing {
  return Array.isArray(input) && input.length === 4 && input.every(n => Number.isFinite(n) && n >= 0 && n <= 1);
}
function cubic(t: number, a: number, b: number) {
  return t * (3 * (1 - t) * ((1 - t) * a + t * b) + t * t);
}
export function timingAt(x: number, [x1, y1, x2, y2]: Timing) {
  if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) {
    const t = (lo + hi) / 2;
    if (cubic(t, x1, x2) < x) lo = t; else hi = t;
  }
  return cubic((lo + hi) / 2, y1, y2);
}
// Seeds for the first manual edit. Until then, render the exact preset,
// including non-cubic return curves, with no conversion just from viewing it.
export const seeds: Record<string, Timing> = {
  smooth: [1/3, 0, 2/3, 1], linear: [1/3, 1/3, 2/3, 2/3],
  lead: [.4, 0, .39, 1], follow: [.61, 0, .6, 1], spring: [.29, 0, .62, 1],
  settle: [.3, .72, .63, 1], fall: [.36, 0, .75, .24], hold: [.95, 0, 1, 0],
};
