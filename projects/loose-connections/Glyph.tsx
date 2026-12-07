import React from 'react';
import type { Piece } from './score';
import { glyphPaths } from './glyphs';

/** Unlettered contours shared with the three-dimensional paper edition. */
export function Glyph({ piece, color }: { piece: Piece; color: string }) {
  return <g transform={`scale(${piece.size})`} fill={color} filter="url(#lc-print-ink)">
    {glyphPaths(piece).map((path, i) => <path key={i} d={path.d} transform={path.transform} />)}
  </g>;
}
