// Shape corrections live in each part's unrotated space. An anchor carries
// both handles with it; a handle can then be adjusted independently.
export const parts = {
  brow: { zh: '左眉', en: 'Brow', count: 2 },
  main: { zh: '右眉与鼻梁', en: 'Bridge', count: 3 },
  tip: { zh: '鼻尖', en: 'Tip', count: 5 },
  'eye-left': { zh: '左眼', en: 'Left eye', count: 4 },
  'eye-right': { zh: '右眼', en: 'Right eye', count: 4 },
};
export type Part = keyof typeof parts;
export type XY = [number, number];
export type Node = { at: XY; incoming?: XY; outgoing?: XY };
export type Shape = Partial<Record<Part, Node[]>>;
export type Drawing = { id: Part; nodes: Node[]; d: string; stroke?: number; transform: string };
export const partIDs = Object.keys(parts) as Part[];
export function isShape(value: unknown): value is Shape {
  const pair = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(n => Number.isFinite(n) && Math.abs(n) <= 536);
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(([id, nodes]) =>
    Object.hasOwn(parts, id) && Array.isArray(nodes) && nodes.length === parts[id as Part].count && nodes.every(p =>
      p && pair(p.at) && (p.incoming === undefined || pair(p.incoming)) && (p.outgoing === undefined || pair(p.outgoing))));
}
const add = ([x, y]: XY, [dx, dy]: XY = [0, 0]): XY => [x + dx, y + dy];
export function drawPart(id: Part, base: Node[], transform: string, shape?: Shape, stroke?: number): Drawing {
  // Keep the tip attached when the bridge's last anchor moves.
  const root = id === 'tip' ? shape?.main?.[2].at : undefined;
  const nodes = base.map((point, i) => {
    const delta = shape?.[id]?.[i];
    const offset = add(delta?.at ?? [0, 0], root);
    return { at: add(point.at, offset),
      incoming: point.incoming && add(add(point.incoming, offset), delta?.incoming),
      outgoing: point.outgoing && add(add(point.outgoing, offset), delta?.outgoing) };
  });
  let d = `M${nodes[0].at.join(' ')}`;
  for (let i = 1; i < nodes.length + Number(id.startsWith('eye')); i++) {
    const a = nodes[i - 1], b = nodes[i % nodes.length];
    const segment = a.outgoing && b.incoming ? `C${a.outgoing.join(' ')} ${b.incoming.join(' ')} `
      : a.outgoing ? `Q${a.outgoing.join(' ')} ` : 'L';
    d += ` ${segment}${b.at.join(' ')}`;
  }
  if (!stroke) d += ' Z';
  return { id, nodes, d, stroke, transform };
}

export function reshape(shape: Shape, path: Drawing, index: number, field: keyof Node, delta: XY, linked: boolean): Shape {
  const shift = (pair: XY = [0, 0], by = delta) => add(pair, by).map(v => Math.max(-536, Math.min(536, v))) as XY;
  const offsets = path.nodes.map((p, i) => {
    const old: Node = shape[path.id]?.[i] ?? { at: [0, 0] };
    if (index !== -1 && i !== index) return old;
    const next = { ...old, [field]: shift(old[field]) };
    if (linked && field !== 'at' && p.incoming && p.outgoing) {
      const opposite = field === 'incoming' ? 'outgoing' : 'incoming';
      const [x, y] = add(p[field]!, delta), [cx, cy] = p.at, [ox, oy] = p[opposite]!;
      const length = Math.hypot(x - cx, y - cy);
      if (length) {
        const scale = Math.hypot(ox - cx, oy - cy) / length;
        next[opposite] = shift(old[opposite], [cx + (cx - x) * scale - ox, cy + (cy - y) * scale - oy]);
      }
    }
    return next;
  });
  return { ...shape, [path.id]: offsets };
}
