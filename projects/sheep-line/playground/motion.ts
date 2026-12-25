// A point keeps its identity across the whole loop. The two handles share a tangent.
export type Knot = { x: number; y: number; dx: number; dy: number };
export type Ease = 'flow' | 'ease' | 'linear';
export type Key = { frame: number; name?: 'curl' | 'bend' | 'wave' | 'stretch'; points: Knot[]; ease: Ease };
export const FRAMES = 240;
export const FPS = 60;
export const wrap = (frame: number) => ((frame % FRAMES) + FRAMES) % FRAMES;
export const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(x, high));

function pose(frame: number, name: Key['name'], points: number[][]): Key {
  return { frame, name, ease: 'flow', points: points.map(([x, y, dx, dy]) => ({ x, y, dx, dy })) };
}

export const initialKeys = [
  pose(0, 'curl', [
    [127, 557, 20, 64], [242, 641, 95, 0], [557, 425, 57, -101], [527, 237, -77, 0],
    [410, 447, 24, 110], [674, 676, 106, 0], [875, 503, 14, -79],
  ]),
  pose(60, 'bend', [
    [136, 531, 26, 60], [239, 610, 72, 0], [441, 397, 56, -107], [578, 261, 79, 0],
    [693, 459, 14, 76], [786, 623, 50, 0], [877, 565, 18, -38],
  ]),
  pose(120, 'wave', [
    [108, 535, 44, -1], [262, 364, 59, 0], [405, 627, 55, 0], [536, 341, 57, 0],
    [661, 600, 52, 0], [790, 433, 42, 0], [898, 520, 38, 0],
  ]),
  pose(180, 'stretch', [
    [80, 487, 38, 16], [188, 516, 54, 0], [348, 494, 63, -14], [498, 476, 46, 0],
    [605, 489, 37, 8], [772, 517, 63, 0], [920, 484, 38, -17],
  ]),
];

export function segment(keys: Key[], frame: number) {
  // Frame zero stays pinned. The right edge is its next occurrence.
  const time = wrap(frame);
  let index = keys.length - 1;
  while (index > 0 && keys[index].frame > time) index--;
  const start = keys[index];
  const end = keys[(index + 1) % keys.length];
  const span = end.frame > start.frame ? end.frame - start.frame : FRAMES - start.frame;
  return { index, start, end, span, t: (time - start.frame) / span };
}

// Continue through each key when both sides move in the same direction.
// At a reversal, stop just that coordinate instead of overshooting its extrema.
function velocity(a: number, b: number) {
  return a * b > 0 ? 2 * a * b / (a + b) : 0;
}

export function sample(keys: Key[], frame: number): Knot[] {
  const { index, start, end, t, span } = segment(keys, frame);
  if (!t) return start.points;
  const before = keys[(index + keys.length - 1) % keys.length];
  const after = keys[(index + 2) % keys.length];
  const prevSpan = wrap(start.frame - before.frame);
  const nextSpan = wrap(after.frame - end.frame);
  return start.points.map((point, i) => {
    function value(axis: keyof Knot) {
      const a = point[axis], b = end.points[i][axis];
      if (start.ease === 'linear') return a + (b - a) * t;
      const smooth = a + (b - a) * t * t * (3 - 2 * t);
      if (start.ease === 'ease') return smooth;
      const slope = (b - a) / span;
      const v0 = before.ease === 'flow' ? velocity((a - before.points[i][axis]) / prevSpan, slope) : 0;
      const v1 = end.ease === 'flow' ? velocity(slope, (after.points[i][axis] - b) / nextSpan) : 0;
      return smooth + span * t * (1 - t) * ((1 - t) * v0 - t * v1);
    }
    return { x: value('x'), y: value('y'), dx: value('dx'), dy: value('dy') };
  });
}

export function path(points: Knot[]) {
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    d += ` C${a.x + a.dx} ${a.y + a.dy} ${b.x - b.dx} ${b.y - b.dy} ${b.x} ${b.y}`;
  }
  return d;
}

export function setPose(keys: Key[], frame: number, points: Knot[]) {
  const { index, start } = segment(keys, frame);
  const next = keys.slice();
  if (start.frame === frame) next[index] = { ...start, points };
  else next.splice(index + 1, 0, { frame, points, ease: start.ease });
  return next;
}
