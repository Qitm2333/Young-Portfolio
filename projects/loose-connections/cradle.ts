import type { Shape } from './score';

export const CRADLES = [
  { id: 'original', zh: '交织', en: 'Interlace' },
  { id: 'tension', zh: '对拉', en: 'Counterpull' },
  { id: 'rosette', zh: '花窗', en: 'Rosette' },
  { id: 'braid', zh: '绞带', en: 'Braid' },
] as const;
export type CradleId = typeof CRADLES[number]['id'];
export function initialCradle(name: string | null): CradleId {
  return CRADLES.find(item => item.id === name)?.id ?? 'original';
}

type Pin = { x: number; y: number; shape: Shape; size: number; color: number; angle: number };
type Layout = { pins: Pin[]; edges: [number, number][] };
const tau = 2 * Math.PI;

export function weave(id: Exclude<CradleId, 'original'>, width: number, height: number, phase: number, energy: number, seed: number): Layout {
  const pins: Pin[] = [], edges: Layout['edges'] = [];
  const t = phase + seed * .53;
  const wave = (offset: number) => energy * Math.sin(t + offset);
  const pin = (u: number, v: number, shape: Shape, size: number, color: number, angle = 0) => {
    pins.push({ x: width * u, y: height * v, shape, size, color: (color + seed) % 4, angle });
  };
  if (id === 'tension') {
    // Two large counterweights and a travelling pair of knots.
    const swing = wave(0), lift = wave(1.4);
    pin(.26 + .055 * swing, .73 - .05 * lift, 'clover', 398, 1, -16 + swing * 20);
    pin(.78 - .035 * swing, .21 + .045 * lift, 'disc', 266, 2);
    pin(.14 + .05 * lift, .24 - .08 * swing, 'spark', 146, 3, 18 * lift);
    pin(.81 + .045 * lift, .795 + .05 * swing, 'bean', 186, 0, 46 + lift * 17);
    pin(.43 + .14 * swing, .35 + .075 * lift, 'disc', 48, 0);
    pin(.62 - .08 * swing, .59 - .115 * lift, 'star', 90, 3, -8 + swing * 36);
    edges.push([0,1],[0,4],[0,5],[1,4],[1,5],[2,4],[2,0],[3,5],[3,1],[4,5]);
  } else if (id === 'rosette') {
    // Counter-rotating groups open and close the central negative space.
    const count = 16;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const a = tau * i / count + .13 * wave(0) * side + .18 * wave(2);
      const radius = .35 + .04 * side + .035 * wave(a * 3);
      const shape = (['clover','disc','star','disc','arch','disc','flower','disc'] as const)[i % 8];
      pin(.5 + radius * Math.cos(a), .5 + radius * Math.sin(a), shape, i % 2 ? 46 : 132,
        [1,2,3,0,2,1,0,3][i % 8], a * 360 / tau + 90);
      edges.push([i, (i + 5) % count]);
    }
  } else {
    // Lay the braid along the longer axis, with the two rails moving out of phase.
    const vertical = height > width;
    const motifs = ['disc','clover','arch','spark','bean','star','flower','disc'] as const;
    for (let i = 0; i < 8; i++) {
      const along = .105 + .79 * i / 7;
      const center = .5 + .145 * wave(i * .98);
      const gap = .195 + .125 * wave(i * .88 + 1.5);
      for (const side of [-1,1]) {
        const index = side === 1 ? 7 - i : i;
        const x = center + gap * side, y = along + .03 * side * wave(i * .91);
        pin(vertical ? x : y, vertical ? y : x, motifs[index], [50,140,122,82,125,97,135,54][index],
          [2,1,0,3,2,1,3,0][index], (vertical ? 0 : -90) + side * (26 + 36 * wave(i)));
      }
      const j = 2 * i;
      if (i) edges.push([j-2,j+1],[j-1,j]);
      edges.push([j,j+1]);
    }
  }
  return { pins, edges };
}
