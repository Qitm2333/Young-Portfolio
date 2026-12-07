export type Motion = 'breeze' | 'wave' | 'breathe';
export type Shape = 'arch' | 'bean' | 'clover' | 'flower' | 'disc' | 'triangle' | 'spark' | 'star' | 'snowflake';
export type Piece = { shape: Shape; color: number; size: number; flip?: boolean };
export type Strand = { pieces: Piece[]; phase: number };
export const PALETTES = [
  // Blue, vermilion, forest green and charcoal follow the supplied print reference.
  // Keep the paper almost neutral: grain provides texture without a yellow wash.
  { name: ['胶印', 'Print'], paper: '#f4f4ef', ink: '#292d2b', colors: ['#cb2c1d', '#59a5d4', '#2d82b7', '#174d3c', '#53514b'] },
  { name: ['花园', 'Garden'], paper: '#e9e8d8', ink: '#2c382f', colors: ['#c65d4b', '#a9ad4a', '#426c54', '#9295b2', '#c7ac7f'] },
  { name: ['夜游', 'After hours'], paper: '#283032', ink: '#ece8de', colors: ['#dc7959', '#d5bc5f', '#699ab5', '#aaa2b5', '#c8bb99'] },
] as const;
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
export function waveY(x: number, width: number, time: number, amount: number, motion: Motion) {
  const u = x / width;
  if (motion === 'breathe') return 128 + Math.cos(u * Math.PI * 2) * amount * (.65 + .35 * Math.sin(time * .7));
  if (motion === 'wave') return 128 + Math.sin(u * Math.PI * 2 - time * .8 + .8) * amount;
  return 128 + Math.cos(u * Math.PI * 2 + .3 + time * .24) * amount * .82 + Math.sin(u * 9 - time * .55) * amount * .12;
}
export function pieceHeight(piece: Piece) { return (piece.shape === 'bean' ? 48 : piece.shape === 'arch' ? 54 : 76) * piece.size; }
