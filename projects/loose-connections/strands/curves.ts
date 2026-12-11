import type { Format } from '../score';
import { pathLengths, type Point } from './phrase-layout';

export function phraseCurve(format: Format, width: number, height: number) {
  const anchors = format === 'portrait'
    ? [[-.08, .76], [.18, .63], [.28, .40], [.46, .35], [.65, .53], [.86, .44], [1.08, .23]]
    : [[-.08, .73], [.16, .57], [.29, .32], [.47, .36], [.65, .62], [.87, .49], [1.08, .24]];
  const points: Point[] = [];
  for (let i = 0; i < anchors.length - 1; i++) for (let j = 0; j < 60; j++) {
    const t = j / 60, t2 = t * t, t3 = t2 * t;
    const p = anchors[Math.max(0, i - 1)], a = anchors[i], b = anchors[i + 1], q = anchors[Math.min(anchors.length - 1, i + 2)];
    const c = (k: number) => .5 * (2 * a[k] + (-p[k] + b[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t2 + (-p[k] + 3 * a[k] - 3 * b[k] + q[k]) * t3);
    points.push({ x: c(0) * width, y: c(1) * height });
  }
  points.push({ x: anchors.at(-1)![0] * width, y: anchors.at(-1)![1] * height });
  return points;
}

export type StrandPort = Point & { dx: number; dy: number };
const f = (x: number) => x.toFixed(2);
/** Smooth the guide without introducing an independent word-angle clamp. Ports
 * use the same chord as the rigid word, and the padding remains actual cord. */
export function joinedCord(segment: Point[], start?: StrandPort, end?: StrandPort) {
  let points = [...segment];
  if (start) while (points.length > 2 && (points[0].x - start.x) * start.dx + (points[0].y - start.y) * start.dy <= 0) points.shift();
  if (end) while (points.length > 2 && (end.x - points.at(-1)!.x) * end.dx + (end.y - points.at(-1)!.y) * end.dy <= 0) points.pop();
  if (!points.length) return '';
  let result = `M${f(start?.x ?? points[0].x)} ${f(start?.y ?? points[0].y)}`;
  if (start) {
    const p = points[0], q = points[1] ?? p, distance = Math.hypot(p.x - start.x, p.y - start.y), h = distance / 3;
    const m = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    result += ` C${f(start.x + start.dx * h)} ${f(start.y + start.dy * h)} ${f(p.x - (q.x - p.x) / m * h)} ${f(p.y - (q.y - p.y) / m * h)} ${f(p.x)} ${f(p.y)}`;
  }
  for (let i = 1; i < points.length; i++) result += ` L${f(points[i].x)} ${f(points[i].y)}`;
  if (end) {
    const p = points.at(-1)!, q = points.at(-2) ?? p, h = Math.hypot(p.x - end.x, p.y - end.y) / 3;
    const m = Math.hypot(p.x - q.x, p.y - q.y) || 1;
    result += ` C${f(p.x + (p.x - q.x) / m * h)} ${f(p.y + (p.y - q.y) / m * h)} ${f(end.x - end.dx * h)} ${f(end.y - end.dy * h)} ${f(end.x)} ${f(end.y)}`;
  }
  return result;
}

export function curveLengths(points: Point[]) { return pathLengths(points); }
