import React from 'react';
import { characterSlot, type HandCharacterCast, type HandCharacterPlacement } from '../../src/data/handwrittenCharacters';
import { HandDrawnMotion } from './HandDrawnMotion';

const outlines = [
  'M4 5 68 3 131 5 204 4 294 6 296 55 294 104 297 151 295 195 222 197 160 195 91 197 5 195 7 146 4 98 6 48Z',
  'M5 4 76 6 149 3 219 5 295 4 293 51 297 103 295 151 296 196 227 194 153 197 77 195 4 196 6 147 3 98 5 48Z',
  'M3 6 74 4 146 5 217 3 296 5 294 51 296 100 293 147 296 194 224 197 151 195 78 196 5 194 4 148 6 99 4 51Z',
];

export function HandCollageFigures({ castId, figures, cast }: {
  castId: string; figures?: HandCharacterPlacement[]; cast: HandCharacterCast;
}) {
  return <>{figures?.map((figure, figureIndex) => {
    const pose = cast[characterSlot(castId, figureIndex)] ?? figure.pose;
    return <span key={`${figureIndex}-${figure.anchor}`} className="hand-widget-person" data-pose={pose} data-anchor={figure.anchor} aria-hidden="true">
      <HandDrawnMotion name={`widget-${pose}`} />
    </span>;
  })}</>;
}

/** Project screenshots keep their drawn frames; product cutouts use their own silhouette. */
export function HandCollageArt({ children, index, castId, figures, cast }: {
  children: React.ReactNode; index: number; castId: string;
  figures?: HandCharacterPlacement[]; cast: HandCharacterCast;
}) {
  return <div className="hand-home-collage-art">
    <div className="hand-home-collage-image">{children}</div>
    <svg className="hand-home-collage-outline" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path d={outlines[index % outlines.length]} /></svg>
    <HandCollageFigures castId={castId} figures={figures} cast={cast} />
  </div>;
}
