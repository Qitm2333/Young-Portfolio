export type CurveStudy = 'arc' | 'wave' | 'eddy';
type Point = { x: number; y: number };
export type Curve = { points: Point[]; lengths: number[]; length: number; path: string };
export type CurveLane = { id: number; curve: Curve; anchor: number; symbol: boolean; focus: boolean; italic: boolean };
const pointText = (p: Point) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

function makeCurve(evaluate: (t: number) => Point, steps: number): Curve {
  const points = Array.from({ length: steps + 1 }, (_, i) => evaluate(i / steps));
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return { points, lengths, length: lengths.at(-1)!, path: points.map((p, i) => `${i ? 'L' : 'M'}${pointText(p)}`).join('') };
}

/** Distance is measured along the baseline, so opening never squeezes glyphs. */
export function curveAt(curve: Curve, distance: number) {
  let low = 0, high = curve.lengths.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >>> 1;
    if (curve.lengths[mid] < distance) low = mid; else high = mid;
  }
  const a = curve.points[low], b = curve.points[high];
  const length = curve.lengths[high] - curve.lengths[low];
  const t = (distance - curve.lengths[low]) / length;
  // Interpolated unit tangents avoid a faceted normal when a mark drifts.
  const tangent = (index: number) => {
    const before = curve.points[Math.max(0, index - 1)], after = curve.points[Math.min(curve.points.length - 1, index + 1)];
    const norm = Math.hypot(after.x - before.x, after.y - before.y);
    return { x: (after.x - before.x) / norm, y: (after.y - before.y) / norm };
  };
  const ta = tangent(low), tb = tangent(high);
  const tx = ta.x + (tb.x - ta.x) * t, ty = ta.y + (tb.y - ta.y) * t;
  const norm = Math.hypot(tx, ty);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx: tx / norm, ty: ty / norm };
}

export function onCurve(curve: Curve, distance: number, normal = 0) {
  const p = curveAt(curve, distance);
  return { x: p.x - p.ty * normal, y: p.y + p.tx * normal };
}

export function pathCoordinates(path: string) {
  return (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** The original M/Q/L contour is bent through the same material coordinates
 * as the type. Its rounded corners and circulating tips remain intact. */
export function bendContour(curve: Curve, anchor: number, coordinates: number[], scale: number) {
  let path = '';
  for (const sign of [1, -1]) {
    for (let i = 0; i < coordinates.length; i += 2) {
      const p = onCurve(curve, anchor + coordinates[i] * scale * sign, coordinates[i + 1] * scale * sign);
      path += `${i === 0 ? 'M' : i === coordinates.length - 2 ? 'L' : (i / 2) % 2 ? 'Q' : ' '}${pointText(p)}`;
    }
  }
  return path;
}

/** Reveal a fixed-size text run only inside the physical opening. */
export function curvedWindow(curve: Curve, anchor: number, halfWidth: number, halfHeight = 39) {
  const points: Point[] = [];
  const steps = Math.max(2, Math.ceil(halfWidth / 8));
  for (const side of [-1, 1]) for (let i = 0; i <= steps; i++) {
    const s = side < 0 ? -halfWidth + 2 * halfWidth * i / steps : halfWidth - 2 * halfWidth * i / steps;
    points.push(onCurve(curve, anchor + s, side * halfHeight));
  }
  return points.map((p, i) => `${i ? 'L' : 'M'}${pointText(p)}`).join('') + 'Z';
}

const arcStart = -Math.PI * .69, arcEnd = -.015;
export const arcSweep = arcEnd - arcStart;
const ANCHORS = [.28, .72, .43, .84, .20, .59, .38, .78, .51];
export const arcCenter = (width: number, height: number) => ({ x: -width * .42, y: height + 790 });
export function createCurveField(study: CurveStudy, width: number, height: number): CurveLane[] {
  const curves: Curve[] = [];
  if (study === 'wave') {
    for (let row = -3; row <= Math.ceil(height / 88) + 3; row++) {
      curves.push(makeCurve(t => {
        const x = -1200 + t * (width + 2400);
        const phase = (x - width * .18) / 510 + row * .13;
        return { x, y: row * 88 + 88 * Math.sin(phase) - x * .085 };
      }, 500));
    }
  } else {
    const { x: cx, y: cy } = study === 'arc' ? arcCenter(width, height) : { x: -260, y: height * .43 };
    const start = study === 'arc' ? arcStart : -Math.PI * .56;
    const end = study === 'arc' ? arcEnd : Math.PI * .56;
    const maximum = Math.max(...[[0, 0], [width, 0], [0, height], [width, height]].map(([x, y]) => Math.hypot(x - cx, y - cy))) + 130;
    for (let radius = study === 'arc' ? 790 : 350; radius <= maximum; radius += 88) {
      curves.push(makeCurve(t => {
        const angle = start + (end - start) * t;
        return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
      }, Math.ceil(radius * (end - start) / 7)));
    }
  }
  const lanes: CurveLane[] = [];
  for (const curve of curves) {
    const visible = curve.points.map((p, i) => ({ ...p, s: curve.lengths[i] }))
      .filter(p => p.x > 35 && p.x < width - 35 && p.y > 28 && p.y < height - 28);
    const inFrame = curve.points.some(p => p.x > -100 && p.x < width + 100 && p.y > -100 && p.y < height + 100);
    if (!inFrame) continue;
    const id = lanes.length;
    const from = visible[0]?.s ?? curve.length * .45;
    const to = visible.at(-1)?.s ?? curve.length * .55;
    lanes.push({ id, curve, anchor: from + (to - from) * ANCHORS[id % ANCHORS.length],
      symbol: visible.length > 24 && id % 3 !== 1, focus: id % 5 === 2, italic: id % 3 === 0 });
  }
  return lanes;
}

export function curvedGestureTime(time: number, lane: number, duration: number) {
  const period = Math.max(10500 + lane % 4 * 670, duration + 1600);
  const phase = (time + lane * 1417 + 430) % period;
  return phase < duration ? phase : -1;
}

/** Long, continuous travel instead of resetting angular acceleration at cues. */
export function curvedDrift(time: number, lane: number) {
  const phase = lane * .83;
  return 145 * (Math.sin(time / 4300 + phase) - Math.sin(phase));
}
