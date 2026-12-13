import { FORMATS, type Format, type Strand } from '../score';
import type { HangingLayout } from '../hanging-space';

/** Long, sparse strands: small silhouettes separated by visible flexible cord. */
export function willowComposition(format: Format, source: Strand[], layered = false) {
  const { width, height } = FORMATS[format];
  const counts = [18, 23, 20, 25, 17, 22, 19, 24, 21];
  const foreground = counts.length;
  if (layered) counts.push(25, 21, 27, 22, 26, 23);
  const sources = counts.map((_, i) => i % source.length);
  const strands = counts.map((count, i): Strand => {
    const pieces = source[sources[i]].pieces;
    return { phase: i * 1.71, pieces: Array.from({ length: count }, (_, j) => {
      const piece = pieces[(j * 3 + Math.floor(j / pieces.length) + i) % pieces.length];
      const taper = 1 - j / count * .28;
      return { ...piece, size: (.38 + (Math.sin(i * 2.3 + j * 1.7) + 1) * .115) * taper,
        flip: (i + j) % 3 === 0 ? !piece.flip : piece.flip };
    }) };
  });
  const layout: HangingLayout = {
    scales: strands.map((_, i) => (format === 'portrait' ? 1.02 : .84) * (1 + Math.sin(i * 1.9) * .06)),
    gaps: strands.map((strand, i) => strand.pieces.map((_, j) => j ? 21 + (Math.sin(i * .9 + j * 1.37) + 1) * 10 : 60 + i * 7)),
  };
  const mounts = strands.map((_, i) => {
    if (i >= foreground) {
      const j = i - foreground;
      return {
        x: width * [-.255, -.085, .075, .255, .455, .65][j],
        y: height * (.68 + Math.sin(i * 1.3) * .05),
        z: [-540, -260, -770, -385, -665, -480][j],
        yaw: Math.sin(i * 1.9) * .22,
      };
    }
    const t = i / (foreground - 1);
    return {
      x: width * (-.12 + t * .76),
      y: height * (.59 + Math.sin(i * 1.3) * .035),
      z: Math.sin(i * 1.7) * Math.min(width, height) * (layered ? .135 : .075),
      yaw: Math.sin(i * 1.9) * .18,
    };
  });
  return { strands, sources, layout, mounts };
}
