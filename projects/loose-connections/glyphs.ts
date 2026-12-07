import type { Piece } from './score';

export type GlyphPath = { d: string; transform?: string };
const segment = (x1: number, y1: number, x2: number, y2: number, width: number) => {
  const angle = Math.atan2(y2 - y1, x2 - x1), x = Math.sin(angle) * width / 2, y = Math.cos(angle) * width / 2;
  return `M${x1 + x} ${y1 - y}L${x2 + x} ${y2 - y}L${x2 - x} ${y2 + y}L${x1 - x} ${y1 + y}Z`;
};

/** Shared filled contours: the print edition and extruded cards have the same silhouette. */
export function glyphPaths(piece: Piece): GlyphPath[] {
  switch (piece.shape) {
    case 'arch': return [{ d: 'M-43 48 A43 43 0 0 1 43 48 Q43 52 39 52 H26 Q22 52 22 48 A22 22 0 0 0-22 48 Q-22 52-26 52 H-39 Q-43 52-43 48Z', transform: piece.flip ? 'rotate(180 0 25)' : undefined }];
    case 'bean': return [{ d: 'M0 7 C-16-3-39 2-39 24 C-39 45-16 49 0 39 C16 49 39 45 39 24 C39 2 16-3 0 7Z' }];
    case 'clover': return [{ d: 'M0 8 C-21-13-52 17-29 38 C-52 59-21 89 0 68 C21 89 52 59 29 38 C52 17 21-13 0 8Z', transform: 'translate(0 -2) scale(.91)' }];
    case 'disc': return [{ d: 'M-36 38 A36 36 0 1 0 36 38 A36 36 0 1 0-36 38Z' }];
    case 'triangle': return [{ d: 'M-9 8 Q0-7 9 8 L36 54 Q44 69 26 69 H-26 Q-44 69-36 54Z' }];
    case 'star': return [{ d: 'M-9 0 6 23 34 12 21 39 40 60 11 56 1 78-9 53-36 60-23 37-40 21-13 24Z' }];
    case 'flower': return Array.from({ length: 6 }, (_, i) => ({ d: 'M0 0 C-7-10-16-35-4-38 C12-42 11-17 0 0Z', transform: `translate(0 38) rotate(${i * 60})` }));
    case 'spark': return [0, 45, 90, 135].map(a => ({ d: 'M-29-3.5 H29 A3.5 3.5 0 0 1 29 3.5 H-29 A3.5 3.5 0 0 1-29-3.5Z', transform: `translate(0 38) rotate(${a})` }));
    case 'snowflake': return [0, 60, 120].flatMap(a => [
      [-37, 0, 37, 0], [-29, -13, -16, 0], [-16, 0, -29, 13], [29, -13, 16, 0], [16, 0, 29, 13],
    ].map(points => ({ d: segment(points[0], points[1], points[2], points[3], 6.2), transform: `translate(0 38) rotate(${a})` })));
  }
}
