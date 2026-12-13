import React from 'react';
import {glyphPaths} from '../glyphs';
import {centerY, PALETTES, type Piece} from '../score';
import type {Point} from '../strands/phrase-layout';

const {colors}=PALETTES[0];
export function glyph(piece: Piece, p: Point, scale: number, angle: number) {
  return <g fill={colors[piece.color]} transform={`translate(${p.x} ${p.y}) rotate(${angle}) scale(${scale}) translate(0 ${-centerY(piece)})`}>
    {glyphPaths(piece).map((part,i) => <path key={i} {...part} />)}
  </g>;
}
