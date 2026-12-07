import React from 'react';
import { geometryPaint, type Piece, type Palette } from './score';
import { glyphPaths } from './glyphs';

/** Original contours, with color shading or dry pigment for selected palettes. */
export function Glyph({ piece, color, palette }: { piece: Piece; color: string; palette?: Palette }) {
  return <g transform={`scale(${piece.size})`} fill={geometryPaint(palette, color)}>
    {glyphPaths(piece).map((path, i) => <path key={i} d={path.d} transform={path.transform} />)}
  </g>;
}
