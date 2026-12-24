export type SheepStudy = 'line' | 'herd' | 'type' | 'knot';
export type SheepFormat = 'landscape' | 'portrait';
export type Point = { x: number; y: number };

export const FORMATS: Record<SheepFormat, { width: number; height: number }> = {
  landscape: { width: 1440, height: 1080 },
  portrait: { width: 1080, height: 1440 },
};

export const STUDIES: Array<{ id: SheepStudy; number: string; zh: string; en: string; caption: { zh: string; en: string } }> = [
  { id: 'line', number: '01', zh: '一根线', en: 'One line', caption: { zh: '让一根线先自己走起来。', en: 'Let one line find its own way first.' } },
  { id: 'herd', number: '02', zh: '羊群', en: 'A small herd', caption: { zh: '符号沿着同一条线错开、靠近，又分开。', en: 'Symbols gather, drift and separate along one line.' } },
  { id: 'type', number: '03', zh: '文字混排', en: 'Mixed type', caption: { zh: '中文、英文和羊形符号共享一条路径。', en: 'Chinese, Latin type and sheep marks share one path.' } },
  { id: 'knot', number: '04', zh: '打一个结', en: 'Tie a knot', caption: { zh: '线回到自己身上，留下一个可以继续走的结。', en: 'The line meets itself, then keeps moving.' } },
];

export function clamp(n: number, min: number, max: number) { return Math.max(min, Math.min(max, n)); }
export function ease(t: number) { return t * t * (3 - 2 * t); }

export function linePoint(study: SheepStudy, u: number, time: number, width: number, height: number): Point {
  const pad = Math.min(width, height) * .13;
  const usableW = width - pad * 2;
  const usableH = height - pad * 2;
  const wave = Math.sin(time * .8 + u * Math.PI * 2.2) * Math.min(width, height) * .025;
  if (study === 'knot') {
    const a = u * Math.PI * 2;
    const r = Math.min(width, height) * (.18 + .055 * Math.sin(a * 2 + time));
    return { x: width / 2 + Math.cos(a + Math.sin(time * .4) * .12) * r * 1.42 + Math.sin(a * 3 + time) * 8,
      y: height / 2 + Math.sin(a) * r + Math.cos(a * 2 - time) * 10 };
  }
  const x = pad + usableW * u;
  const base = height * (study === 'herd' ? .54 : .5);
  const amp = usableH * (study === 'herd' ? .23 : .17);
  const y = base + Math.sin(u * Math.PI * (study === 'herd' ? 2.3 : 1.8) + time * .75) * amp + wave;
  return { x, y };
}

export function linePath(study: SheepStudy, time: number, width: number, height: number, steps = 48): string {
  const points = Array.from({ length: steps + 1 }, (_, i) => linePoint(study, i / steps, time, width, height));
  return points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

export function tangentAngle(study: SheepStudy, u: number, time: number, width: number, height: number): number {
  const a = linePoint(study, clamp(u - .006, 0, 1), time, width, height);
  const b = linePoint(study, clamp(u + .006, 0, 1), time, width, height);
  return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
}

export function sheepPositions(study: SheepStudy, time: number): number[] {
  if (study === 'line') return [.18 + Math.sin(time * .35) * .02];
  if (study === 'herd') return [.2, .4 + Math.sin(time * .5) * .025, .61, .82 + Math.sin(time * .4) * .02];
  if (study === 'type') return [.12, .34, .57, .8];
  return [.22, .5, .78];
}
