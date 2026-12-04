type Point = { x: number; y: number };
type Curve = [Point, Point, Point];
export type FaceEnvelope = { x: number; y: number };

// Bounds include the action, not just the resting line of type. Keep these in
// natural text pixels; the scene applies its one responsive fit afterwards.
export function faceEnvelope(width: number, height: number, motion: string): FaceEnvelope {
  const x = width / 2, y = height / 2;
  const rotated = (angle: number, dx = 0, dy = 0) => {
    const a = angle * Math.PI / 180;
    return { x: x + y * Math.sin(a) + dx + 1, y: y + x * Math.sin(a) + dy + 1 };
  };
  switch (motion) {
    case 'sway': return rotated(5, 7);
    case 'wave': return { x: x + y * Math.sin(4 * Math.PI / 180) + 1, y: y + 10 + height * .07 };
    case 'bounce': return { x: x * 1.06 + 1, y: y * 1.07 + 13 };
    case 'breathe': return { x: x + y * 1.5 * Math.sin(.023) + 1, y: y * 1.2 + x * .023 + 3 };
    case 'dash': return { x: x + y * Math.tan(8 * Math.PI / 180) + 7, y: y + 7 };
    default: return { x: x + 1, y: y + 1 };
  }
}

export function measureFaceContent(show: HTMLElement, includeNext = false, layout = false) {
  const sources = show.querySelectorAll<HTMLElement>(layout ? '[data-fit-layout]' : includeNext ? '[data-fit-source], [data-fit-next]' : '[data-fit-source]');
  let width = 0;
  for (const source of sources) {
    const envelope = faceEnvelope(source.offsetWidth, source.offsetHeight, source.dataset.motion ?? '');
    // Two eye dots and their inset are part of the content, not user padding.
    width = Math.max(width, source.offsetWidth + 40, envelope.x * 2 + 24);
  }
  return width;
}

const at = (a: number, b: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
function roots(a: number, b: number, c: number, value = 0) {
  const A = a - 2 * b + c, B = 2 * (b - a), C = a - value;
  if (Math.abs(A) < 1e-9) return Math.abs(B) < 1e-9 ? [] : [-C / B];
  const d = B * B - 4 * A * C;
  return d < 0 ? [] : [(-B - Math.sqrt(d)) / (2 * A), (-B + Math.sqrt(d)) / (2 * A)];
}

/** Read the exact quadratic contour used by the SVG, including its moving tips. */
export function faceContour(path: string): Curve[] {
  const curves: Curve[] = [];
  let previous: Point = { x: 0, y: 0 };
  for (const command of path.matchAll(/([MQL])([^MQL]*)/g)) {
    const n = command[2].trim().split(/[\s,]+/).map(Number);
    const end = { x: n.at(-2)!, y: n.at(-1)! };
    if (command[1] !== 'M') curves.push([previous, command[1] === 'Q' ? { x: n[0], y: n[1] }
      : { x: (previous.x + end.x) / 2, y: (previous.y + end.y) / 2 }, end]);
    previous = end;
  }
  return curves;
}

/** Nearest contour in a horizontal band, including its 180° counterpart. */
function bandRoom(curves: Curve[], low: number, high: number, strokeRadius: number) {
  let room = Infinity;
  for (const [a, b, c] of curves) {
    if (Math.min(a.y, b.y, c.y) > high || Math.max(a.y, b.y, c.y) < low) continue;
    const denominator = a.x - 2 * b.x + c.x;
    const candidates = [0, 1, ...(Math.abs(denominator) < 1e-9 ? [] : [(a.x - b.x) / denominator]),
      ...roots(a.y, b.y, c.y, low), ...roots(a.y, b.y, c.y, high), ...roots(a.x, b.x, c.x)];
    for (const t of candidates) {
      if (t < 0 || t > 1) continue;
      const y = at(a.y, b.y, c.y, t);
      if (y >= low - 1e-6 && y <= high + 1e-6) room = Math.min(room, Math.abs(at(a.x, b.x, c.x, t)));
    }
  }
  return Math.max(0, room - strokeRadius);
}

// The glyphs keep their natural size. Only their visible window follows the
// contour: a rotating tip can occlude a glyph, but can never resize the face.
// Each vertex reserves both adjacent bands, so interpolation stays inside the
// safe area even between rows and at zero user padding.
export function faceClipContour(path: string, envelope: FaceEnvelope, shapeScale: number, sceneFit: number,
  eyeX: number, eyeSize: number, extension: number, strokeWidth: number): Point[] {
  if (envelope.x <= 0 || shapeScale <= 0 || sceneFit <= 0) return [];
  const curves = faceContour(path);
  const unit = sceneFit / shapeScale;
  const guard = strokeWidth / 2 + unit;
  const eyeRoom = Math.max(0, eyeX - 8.5 * eyeSize - unit);
  const height = envelope.y + 2;
  const steps = 32, step = height * 2 / steps;
  const right: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = -height + i * step;
    const low = (y - step) * unit - guard, high = (y + step) * unit + guard;
    const gate = Math.max(0, Math.min(1, (eyeX - 19) / 20));
    const room = extension <= 0 ? 0 : Math.min(eyeRoom * gate * gate * (3 - 2 * gate), eyeRoom,
      bandRoom(curves, low, high, guard), bandRoom(curves, -high, -low, guard));
    right.push({ x: Math.min(envelope.x + 2, room / unit), y });
  }
  return [...right, ...right.slice().reverse().map(({ x, y }) => ({ x: -x, y }))];
}

export function paintFaceClip(root: HTMLElement, path: string, shapeScale: number, sceneFit: number,
  eyeX: number, eyeSize: number, extension: number, strokeWidth: number) {
  const show = root.querySelector?.<HTMLElement>('.face-show');
  const source = show?.querySelector<HTMLElement>('[data-fit-source]');
  if (!show || !source) return;
  const envelope = faceEnvelope(source.offsetWidth, source.offsetHeight, source.dataset.motion ?? '');
  const points = faceClipContour(path, envelope, shapeScale, sceneFit, eyeX, eyeSize, extension, strokeWidth);
  const cx = show.offsetWidth / 2, cy = show.offsetHeight / 2;
  show.style.clipPath = points.length ? `polygon(${points.map(({ x, y }) => `${cx + x}px ${cy + y}px`).join(',')})` : 'inset(50%)';
}
