/** Small vector animation model. All times are 60 fps frames, including fractional samples. */
export const PREVIEW_FPS = 60;
export type VectorPoint = { x: number; y: number; inX: number; inY: number; outX: number; outY: number; width: number };
export type Pose = { points: VectorPoint[]; opacity: number; thickness: number; x: number; y: number; rotation: number; flatEnd: number };
export type VectorKey = { frame: number; pose: Pose; ease: 'flow' | 'ease' | 'linear' | 'hold' | 'turn'; turn?: { angle: number; x: number; y: number; range?: [number, number] } };
export type VectorTrack = { id: string; name: { zh: string; en: string }; kind: 'stroke' | 'fill'; keys: VectorKey[] };
export type Clip = { id: string; name: { zh: string; en: string }; duration: number; tracks: VectorTrack[] };
export const bounded = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const cycle = (time: number, duration: number) => (time % duration + duration) % duration;

function harmonic(a: number, b: number) { return a * b > 0 ? 2 * a * b / (a + b) : 0; }

export function sampleTrack(track: VectorTrack, frame: number): Pose {
  const keys = track.keys;
  let index = 0;
  while (index + 1 < keys.length && keys[index + 1].frame <= frame) index++;
  const a = keys[index], b = keys[index + 1];
  if (!b || frame <= a.frame || a.ease === 'hold') return a.pose;
  const span = b.frame - a.frame, t = bounded((frame - a.frame) / span, 0, 1);
  const before = keys[index - 1], after = keys[index + 2];
  if (a.ease === 'turn' && a.turn) {
    // Interpolate the shape in a rotating coordinate system. A near half-turn must
    // travel around its pivot instead of collapsing through the straight chord.
    const u = t * t * (3 - 2 * t), angle = a.turn.angle * Math.PI / 180;
    const rotate = (x: number, y: number, r: number) => ({ x: x * Math.cos(r) - y * Math.sin(r), y: x * Math.sin(r) + y * Math.cos(r) });
    const value = (x: number, y: number) => x + (y - x) * u;
    const px = a.turn.x, py = a.turn.y;
    const points = a.pose.points.map((p, i) => {
      const q = b.pose.points[i];
      const localAngle = !a.turn.range || (i >= a.turn.range[0] && i <= a.turn.range[1]) ? angle : 0;
      const target = rotate(q.x - px, q.y - py, -localAngle);
      const location = rotate(value(p.x - px, target.x), value(p.y - py, target.y), localAngle * u);
      const result = { x: location.x + px, y: location.y + py, width: value(p.width, q.width) } as VectorPoint;
      for (const handle of ['in', 'out'] as const) {
        const h = rotate(q[`${handle}X`], q[`${handle}Y`], -localAngle);
        const v = rotate(value(p[`${handle}X`], h.x), value(p[`${handle}Y`], h.y), localAngle * u);
        result[`${handle}X`] = v.x; result[`${handle}Y`] = v.y;
      }
      return result;
    });
    return { points, opacity: value(a.pose.opacity, b.pose.opacity), thickness: value(a.pose.thickness, b.pose.thickness),
      x: value(a.pose.x, b.pose.x), y: value(a.pose.y, b.pose.y), rotation: value(a.pose.rotation, b.pose.rotation), flatEnd: value(a.pose.flatEnd, b.pose.flatEnd) };
  }
  function mix(x: number, y: number, prev?: number, next?: number, temporal = true) {
    if (!temporal || a.ease === 'linear') return x + (y - x) * t;
    if (a.ease === 'ease') return x + (y - x) * t * t * (3 - 2 * t);
    const slope = (y - x) / span;
    const v0 = before && before.ease === 'flow' ? harmonic((x - prev!) / (a.frame - before.frame), slope) : 0;
    const v1 = after && b.ease === 'flow' ? harmonic(slope, (next! - y) / (after.frame - b.frame)) : 0;
    return x + (y - x) * t * t * (3 - 2 * t) + span * t * (1 - t) * ((1 - t) * v0 - t * v1);
  }
  const points = a.pose.points.map((p, i) => Object.fromEntries(Object.keys(p).map(axis => [axis,
    mix(p[axis], b.pose.points[i][axis], before?.pose.points[i][axis], after?.pose.points[i][axis]),
  ])) as VectorPoint);
  const result = { points } as Pose;
  for (const property of ['opacity', 'thickness', 'x', 'y', 'rotation', 'flatEnd'] as const) {
    result[property] = mix(a.pose[property], b.pose[property], before?.pose[property], after?.pose[property]);
  }
  result.opacity = bounded(result.opacity, 0, 1);
  return result;
}

function compact(n: number) { return Math.round(n * 1000) / 1000; }
export function centerPath(points: VectorPoint[], closed = false) {
  let d = `M${compact(points[0].x)} ${compact(points[0].y)}`;
  for (let i = 1; i < points.length + Number(closed); i++) {
    const a = points[i - 1], b = points[i % points.length];
    d += `C${compact(a.x + a.outX)} ${compact(a.y + a.outY)} ${compact(b.x + b.inX)} ${compact(b.y + b.inY)} ${compact(b.x)} ${compact(b.y)}`;
  }
  return d + (closed ? 'Z' : '');
}

/** Offset the editable center curve to preserve the source's subtle stroke weight variation. */
export function strokeOutline(pose: Pose) {
  const samples: { x: number; y: number; nx: number; ny: number; r: number }[] = [];
  const points = pose.points;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const steps = 24;
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
      const t = j / steps, u = 1 - t;
      const x = u ** 3 * a.x + 3 * u * u * t * (a.x + a.outX) + 3 * u * t * t * (b.x + b.inX) + t ** 3 * b.x;
      const y = u ** 3 * a.y + 3 * u * u * t * (a.y + a.outY) + 3 * u * t * t * (b.y + b.inY) + t ** 3 * b.y;
      let dx = 3 * u * u * a.outX + 6 * u * t * (b.x + b.inX - a.x - a.outX) - 3 * t * t * b.inX;
      let dy = 3 * u * u * a.outY + 6 * u * t * (b.y + b.inY - a.y - a.outY) - 3 * t * t * b.inY;
      if (Math.hypot(dx, dy) < 1e-5) { dx = b.x - a.x; dy = b.y - a.y; }
      const length = Math.hypot(dx, dy) || 1;
      samples.push({ x, y, nx: -dy / length, ny: dx / length, r: Math.max(.05, (a.width + (b.width - a.width) * t) * pose.thickness / 2) });
    }
  }
  const xy = (x: number, y: number) => `${compact(x)} ${compact(y)}`;
  const offset = (p: typeof samples[number], side: number) => xy(p.x + p.nx * p.r * side, p.y + p.ny * p.r * side);
  const first = samples[0], last = samples[samples.length - 1];
  let d = `M${offset(first, 1)}`;
  for (let i = 1; i < samples.length; i++) d += `L${offset(samples[i], 1)}`;
  const control = last.r * (1 - bounded(pose.flatEnd, 0, 1)) * 1.34;
  d += `C${xy(last.x + last.nx * last.r + last.ny * control, last.y + last.ny * last.r - last.nx * control)} ${xy(last.x - last.nx * last.r + last.ny * control, last.y - last.ny * last.r - last.nx * control)} ${offset(last, -1)}`;
  for (let i = samples.length - 2; i >= 0; i--) d += `L${offset(samples[i], -1)}`;
  d += `A${first.r} ${first.r} 0 0 0 ${offset(first, 1)}Z`;
  // Discs at every interior anchor round corners without a threshold that could
  // switch on mid-animation. Matching winding keeps overlaps filled.
  for (const p of points.slice(1, -1)) {
    const r = p.width * pose.thickness / 2;
    d += `M${xy(p.x + r, p.y)}A${r} ${r} 0 1 0 ${xy(p.x - r, p.y)}A${r} ${r} 0 1 0 ${xy(p.x + r, p.y)}Z`;
  }
  return d;
}

export function shapePath(track: VectorTrack, pose: Pose) {
  return track.kind === 'fill' ? centerPath(pose.points, true) : strokeOutline(pose);
}
export function transform(pose: Pose) { return `translate(${pose.x} ${pose.y}) rotate(${pose.rotation} 134 134)`; }

export function writePose(track: VectorTrack, frame: number, pose: Pose): VectorTrack {
  const keys = track.keys.slice();
  const found = keys.findIndex(key => key.frame === frame);
  if (found >= 0) keys[found] = { ...keys[found], pose };
  else { keys.push({ frame, pose, ease: 'flow' }); keys.sort((a, b) => a.frame - b.frame); }
  return { ...track, keys };
}

export function makeLoop(source: Clip, start: number, end: number, blend: number): Clip {
  const duration = end - start + blend;
  return { id: 'coil-loop', name: { zh: '卷线循环', en: 'Coil loop' }, duration, tracks: source.tracks.map(track => {
    const first = sampleTrack(track, start);
    return { ...track, keys: [
      { frame: 0, pose: first, ease: 'flow' as const },
      ...track.keys.filter(key => key.frame > start && key.frame < end).map(key => ({ ...key, frame: key.frame - start })),
      { frame: end - start, pose: sampleTrack(track, end), ease: 'flow' as const },
      { frame: duration, pose: first, ease: 'flow' as const },
    ] };
  }) };
}
