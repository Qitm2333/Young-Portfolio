export type Motion = 'breeze' | 'wave' | 'breathe';
export type Shape = 'arch' | 'bean' | 'clover' | 'flower' | 'disc' | 'triangle' | 'spark' | 'star' | 'snowflake';
export type Strand = { pieces: Piece[]; phase: number };
export type Piece = { shape: Shape; color: number; size: number; flip?: boolean };
export type Format = 'portrait' | 'landscape';
export type FlowComposition = 'drift' | 'gather' | 'crop';
export type Composition = FlowComposition | 'touch';
export const FORMATS = {
  portrait: { width: 1080, height: 1440 },
  landscape: { width: 1440, height: 1080 },
} as const;
export const PALETTES = [
  {
    id: 'coral', name: ['珊瑚花园', 'Coral garden'], paper: '#fffefa', ink: '#434b43',
    colors: ['#ee8c83', '#f5dc43', '#74bca5', '#54b8d6', '#f1b77e'],
    compositionColors: ['#74bca5', '#ee8c83', '#54b8d6', '#f5dc43', '#f1b77e'],
    wash: ['#f29496', '#d5edd9', '#fffefa'], dots: ['#db5378', '#85bfa4'],
  },
  {
    id: 'blue', name: ['蓝色胶印', 'Blue print'], paper: '#f7f6ee', ink: '#303b36',
    colors: ['#cc3427', '#4ba8d6', '#ec8c29', '#19553f', '#444540'],
    compositionColors: ['#4ba8d6', '#19553f', '#cc3427', '#eda049', '#b8d5df'],
    wash: ['#58a8cf', '#d5e7e5', '#f7f6ee'], dots: ['#2d88bb', '#68acc5'],
  },
  {
    id: 'porcelain', name: ['柔瓷花园', 'Porcelain garden'], paper: '#fcf4f1', ink: '#52665f',
    colors: ['#ee8c83', '#f5dc43', '#74bca5', '#54b8d6', '#f1b77e'],
    compositionColors: ['#74bca5', '#ee8c83', '#54b8d6', '#f5dc43', '#f1b77e'],
    wash: ['#c3dfed', '#dcebd9', '#fcf4f1'], dots: ['#b8c9d4', '#c1d3bf'],
    shades: [
      ['#f9cdc7', '#f3aba1', '#ee8c83', '#d97d85'],
      ['#fff0a0', '#f7e66c', '#f5dc43', '#dfc84b'],
      ['#d2e9d6', '#a6d6bd', '#74bca5', '#60a48f'],
      ['#d6eff5', '#9fd7e7', '#54b8d6', '#4b9fbd'],
      ['#ffe8ce', '#f8cfa5', '#f1b77e', '#dda272'],
    ],
  },
  {
    id: 'bloom', name: ['粉彩纸绘', 'Pastel on paper'], paper: '#fffefa', ink: '#5f888b',
    colors: ['#e9a3ac', '#d9d35b', '#9bc878', '#559fbb', '#f2a15c'],
    compositionColors: ['#559fbb', '#9bc878', '#f2a15c', '#e9a3ac', '#d9d35b'],
    wash: ['#fffefa', '#fffefa', '#fffefa'], dots: ['#e7ede5', '#e7ede5'],
    shades: [
      ['#ce738e', '#e9a3ac', '#f8d9da', '#fff7f4'],
      ['#b7bd3e', '#e1d85b', '#f3edb4', '#fffef0'],
      ['#74ac48', '#a4cc76', '#d8e8be', '#f8fbef'],
      ['#16769e', '#65adc1', '#c9e7e4', '#f6fbf7'],
      ['#ef893a', '#f6b76f', '#fbe0b4', '#fff9ee'],
    ],
  },
] as const;
export type Palette = typeof PALETTES[number];
export function geometryPaint(palette: Palette | undefined, color: string) {
  if (palette?.id !== 'porcelain' && palette?.id !== 'bloom') return color;
  const index = (palette.colors as readonly string[]).indexOf(color);
  return index < 0 ? color : `url(#lc-${palette.id}-${index})`;
}
export const COMPOSITIONS: Composition[] = ['drift', 'gather', 'crop', 'touch'];
// The same silhouettes and color roles recur in every composition.
export const FORMS: Piece[] = [
  { shape: 'arch', color: 1, size: 1 },
  { shape: 'disc', color: 4, size: 1 },
  { shape: 'bean', color: 3, size: 1 },
  { shape: 'clover', color: 0, size: 1 },
  { shape: 'star', color: 2, size: 1 },
  { shape: 'flower', color: 0, size: 1 },
  { shape: 'star', color: 1, size: 1 },
  { shape: 'arch', color: 2, size: 1, flip: true },
  { shape: 'disc', color: 3, size: 1 },
  { shape: 'bean', color: 4, size: 1 },
  { shape: 'snowflake', color: 2, size: 1 },
  { shape: 'clover', color: 0, size: 1 },
];
export type Pose = { x: number; y: number; size: number; angle: number };
const pose = (x: number, y: number, size: number, angle = 0): Pose => ({ x, y, size, angle });
function flowLayout(): Pose[] {
  return Array.from({ length: 42 }, (_, i) => {
    const t = i / 41, side = Math.sin(i * 2.399), hero = i % 7 === 3;
    const x = .84 - t * .66 + Math.sin(t * Math.PI * 3) * .085 + side * (hero ? .025 : .085);
    const y = -.045 + t * 1.1 + Math.cos(i * 2.1) * .035;
    const size = hero ? .27 + Math.sin(i) * .035 : i % 3 === 0 ? .045 + (i % 4) * .008 : .105 + (Math.sin(i * 1.4) + 1) * .035;
    return pose(x, y, size, -35 + Math.sin(i * 1.8) * 52);
  });
}
function orbitLayout(): Pose[] {
  return Array.from({ length: 34 }, (_, i) => {
    const angle = i / 34 * Math.PI * 2 - Math.PI / 2;
    const radius = 1 + Math.sin(i * 2.2) * .075;
    const hero = i % 8 === 3;
    return pose(.52 + Math.cos(angle) * .43 * radius, .53 + Math.sin(angle) * .41 * radius,
      hero ? .28 : i % 3 === 0 ? .055 : .12 + Math.sin(i * 1.2) * .025, angle * 180 / Math.PI + 70 + Math.sin(i * 1.4) * 28);
  });
}
const LAYOUTS: Record<FlowComposition, Pose[]> = {
  drift: flowLayout(),
  gather: orbitLayout(),
  crop: [
    pose(1.01, .37, 1.14, 38), pose(.32, .51, .43), pose(.03, .79, .88, -30),
    pose(.66, .85, .48, 18), pose(.45, .35, .43, -10), pose(.82, .71, .14, 12),
    pose(.11, .19, .14, -14), pose(.42, 1.02, .59, -12), pose(.65, .62, .075),
    pose(.40, .09, .17, -28), pose(.88, .92, .10), pose(.12, .43, .075, 24),
  ],
};
export function compositionColor(palette: Palette, composition: FlowComposition, index: number) {
  if (composition === 'crop') return palette.compositionColors[[0, 4, 1, 2, 3, 2, 0, 1, 2, 4, 3, 0][index % 12]];
  // Color travels in local families: blue, red and green passages, with warm punctuation.
  const passages = [
    [0, 0, 3, 0, 4, 0, 2, 0, 0, 1, 0, 3, 0, 2],
    [2, 2, 0, 2, 4, 2, 3, 0, 2, 2, 1, 2, 0, 2],
    [1, 1, 0, 1, 3, 1, 2, 1, 0, 1, 4, 1, 3, 1],
  ];
  const length = composition === 'drift' ? 14 : 12;
  return palette.compositionColors[passages[Math.min(2, Math.floor(index / length))][index % length]];
}
export const formCount = (composition: FlowComposition) => LAYOUTS[composition].length;
const THREADS: Record<FlowComposition, [number, number][]> = {
  drift: [[.80, -.12], [.80, .13], [.64, .32], [.54, .54], [.48, .73], [.25, .94], [.10, 1.12]],
  gather: [[.52, .12], [.89, .28], [.95, .61], [.63, .93], [.16, .81], [.07, .44], [.29, .15], [.52, .12]],
  crop: [[-.12, .48], [.19, .25], [.53, .20], [.80, .45], [.53, .70], [.30, .91], [.86, 1.11]],
};
export type Interaction = { x: number; y: number; dx: number; dy: number; strength: number };
export const restingInteraction = (): Interaction => ({ x: 0, y: 0, dx: 0, dy: 0, strength: 0 });
export function centerY(piece: Piece) { return piece.shape === 'arch' ? 26 : piece.shape === 'bean' ? 24 : 38; }

export function formsForSeed(seed: number, count = FORMS.length): Piece[] {
  const forms = Array.from({ length: count }, (_, i) => FORMS[i % FORMS.length]);
  if (seed === 0) return forms;
  let state = seed >>> 0;
  for (let i = forms.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(state / 4294967296 * (i + 1));
    [forms[i], forms[j]] = [forms[j], forms[i]];
  }
  return forms;
}
export function frameAt(composition: FlowComposition, format: Format, time: number, amount: number, motion: Motion, interaction = restingInteraction()) {
  const { width, height } = FORMATS[format], unit = Math.min(width, height), energy = amount / 100;
  const influence = (x: number, y: number) => Math.exp(-((x - interaction.x) ** 2 + (y - interaction.y) ** 2) / (unit * .55) ** 2) * interaction.strength;
  const poses = LAYOUTS[composition].map((base, i) => {
    const phase = i * 1.71;
    const wave = motion === 'wave' ? Math.sin(time * .75 - i * .55) : Math.sin(time * .43 + phase);
    const breath = motion === 'breathe' ? Math.sin(time * .65) : Math.sin(time * .49 + phase);
    const drift = composition === 'crop' ? 1 : .4;
    let x = base.x * width + Math.cos(time * .39 + phase) * unit * .025 * energy * drift;
    let y = base.y * height + wave * unit * .038 * energy * drift;
    const pull = influence(x, y);
    x += interaction.dx * pull * .6;
    y += interaction.dy * pull * .6;
    return {
      x, y, size: base.size * unit / 80 * (1 + breath * .065 * energy),
      angle: base.angle + wave * (i < 8 ? 10 : 22) * energy + interaction.dx * pull * .07,
    };
  });
  const points = THREADS[composition].map(([u, v], i) => {
    const x = u * width, y = v * height, pull = influence(x, y);
    return { x: x + Math.sin(time * .4 + i) * 18 * energy + interaction.dx * pull,
      y: y + Math.cos(time * .55 - i * .8) * 28 * energy + interaction.dy * pull };
  });
  return { poses, points, thread: smoothPath(points), crossing: smoothPath(points.slice(2, 5)) };
}
export function smoothPath(points: { x: number; y: number }[]) {
  let path = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
    path += `C${(b.x + (c.x - a.x) / 6).toFixed(2)} ${(b.y + (c.y - a.y) / 6).toFixed(2)} ${(c.x - (d.x - b.x) / 6).toFixed(2)} ${(c.y - (d.y - b.y) / 6).toFixed(2)} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`;
  }
  return path;
}

const p = (shape: Shape, color: number, size: number, flip = false): Piece => ({ shape, color, size, flip });
export const ORIGINAL: Strand[] = [
  { phase: .3, pieces: [p('arch', 1, 1.05), p('disc', 4, .56), p('clover', 0, .72), p('star', 2, .43), p('bean', 2, .94)] },
  { phase: 1.4, pieces: [p('bean', 3, .85), p('clover', 0, .32), p('snowflake', 3, .74), p('star', 0, .48), p('arch', 1, 1.08)] },
  { phase: 2.1, pieces: [p('arch', 0, 1.08), p('disc', 4, .83), p('clover', 0, .44), p('bean', 2, .78)] },
  { phase: 3.7, pieces: [p('bean', 2, .78), p('arch', 1, 1.13), p('clover', 0, .33), p('flower', 1, .9), p('star', 3, .44)] },
  { phase: 4.5, pieces: [p('star', 2, .6), p('clover', 0, .25), p('bean', 3, .7), p('clover', 4, .72), p('arch', 0, 1.02, true)] },
];
export function randomStrand(seed: number, index: number): Strand {
  let state = (seed ^ Math.imul(index + 1, 2654435761)) >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const shapes: Shape[] = ['arch', 'bean', 'clover', 'flower', 'disc', 'triangle', 'spark', 'star', 'snowflake'];
  return { phase: random() * Math.PI * 2, pieces: Array.from({ length: 4 + Math.floor(random() * 2) }, (_, j) => p(
    shapes[Math.floor(random() * shapes.length)], Math.floor(random() * 5),
    j === 0 ? .8 + random() * .28 : .35 + random() * .6,
    random() > .75,
  )) };
}
/** The resting composition is independent of time, motion mode and wind strength. */
export function hangingBaseY(x: number, width: number, height: number, rise: number) {
  const u = x / width;
  const baseline = height * (height > width ? .4 : .24);
  const variation = rise * Math.min(width, height) / 1000;
  return baseline + (Math.cos(u * Math.PI * 2 + .3) * .82 + Math.sin(u * 9) * .12) * variation;
}

/** Wind adds a small moving displacement without changing the resting curve. */
export function waveY(x: number, width: number, height: number, time: number, rise: number, wind: number, motion: Motion) {
  const u = x / width, strength = wind / 100 * Math.min(width, height) * .014;
  const displacement = motion === 'breathe' ? Math.sin(time * .7) * Math.cos(u * Math.PI * 2) :
    motion === 'wave' ? (Math.sin(u * Math.PI * 2 - time * .8 + .8) - Math.sin(u * Math.PI * 2 + .8)) * .5 :
      (Math.sin(u * 9 - time * .55) - Math.sin(u * 9)) * .35 + Math.sin(time * .24) * .3;
  return hangingBaseY(x, width, height, rise) + displacement * strength;
}

export function hangingSway(time: number, x: number, width: number, phase: number, strandIndex: number, joint: number, wind: number, motion: Motion) {
  const sway = motion === 'breathe' ? Math.sin(time * .7 + phase) * 1.7 :
    motion === 'wave' ? Math.cos(time * .8 - x / width * Math.PI * 2 - joint * .25) * 5 :
      Math.sin(time * 1.1 + phase - joint * .4) * 3 + Math.sin(time * .43 + strandIndex) * 2;
  return sway * wind / 62;
}

export function pieceHeight(piece: Piece) { return (piece.shape === 'bean' ? 48 : piece.shape === 'arch' ? 54 : 76) * piece.size; }

export function hangingX(width: number, index: number, count: number) {
  return width * (count === 1 ? .5 : .18 + index / (count - 1) * .64);
}

export function compositionScale(format: Format, strand: Strand) {
  const { width, height } = FORMATS[format];
  const extent = 104 + strand.pieces.reduce((sum, piece) => sum + pieceHeight(piece), 0) + (strand.pieces.length - 1) * 14;
  if (format === 'portrait') return Math.min(1.45, height * .44 / extent) * .82;
  return Math.min(1.62, (height * .7 - Math.min(width, height) * .1 - 85) / extent) * .82;
}
