import { compositionScale, pieceHeight, type Format, type Strand } from '../score';
import type { HangingLayout } from '../hanging-space';

// Keep the outer eight slots (including their words) in their original order.
export const outerPins = 8;
const drops = [468, 654, 526, 598, 432, 540, 622, 465, 672, 514];

export function addDistanceFringe(strands: Strand[], sources: number[], format: Format): HangingLayout {
  const scales = strands.map(strand => compositionScale(format, strand));
  const gaps: number[][] = strands.map(() => []);
  drops.forEach((drop, i) => {
    const source = strands[i % outerPins];
    const groups = drop > 560 ? 5 : 4;
    const pieces: Strand['pieces'] = [], spacing: number[] = [];
    let ink = 0;
    for (let j = 0; j < groups; j++) {
      const motif = strands[(i + j * 3) % outerPins].pieces;
      const count = (i + j) % 3 === 0 ? 3 : 2;
      for (let k = 0; k < count; k++) {
        const piece = motif[(j + k) % motif.length];
        const mark = {...piece, size: k === 0 ? .98 : k === 1 ? .59 : .4};
        pieces.push(mark);
        spacing.push(k === 0 ? 0 : 12);
        ink += pieceHeight(mark) + (k === 0 ? 0 : 12);
      }
    }
    const scale = .38;
    // Reserve the tail and distribute the remaining cord between clusters.
    const gap = (drop / scale - ink - 68) / groups;
    gaps.push(spacing.map(d => d || gap));
    scales.push(scale);
    strands.push({phase: source.phase + i * .73, pieces});
    sources.push(sources[i % outerPins]);
  });
  return { scales, gaps };
}
