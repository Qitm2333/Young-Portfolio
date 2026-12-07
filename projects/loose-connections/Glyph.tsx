import React from 'react';
import type { Piece } from './score';
import { glyphPaths } from './glyphs';

/** Solid vector forms; print texture belongs exclusively to the background. */
export function Glyph({ piece, color }: { piece: Piece; color: string }) {
  return <g transform={`scale(${piece.size})`} fill={color}>
    {glyphPaths(piece).map((path, i) => <path key={i} d={path.d} transform={path.transform} />)}
  </g>;
}
