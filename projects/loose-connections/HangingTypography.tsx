import React from 'react';
import type { Format, Palette } from './score';

/** Narrow, leaning Chinese lettering with a small script counterpoint. */
export function HangingTypography({ format, palette }: { format: Format; palette: Palette }) {
  const portrait = format === 'portrait';
  return <g className="lc-hanging-type" fill={palette.ink} pointerEvents="none" aria-label="松散的联结 · A little freedom">
    {portrait ? <>
      <g transform="translate(666 20) skewX(-12) scale(.88 1.65)">
        <text y="90" className="lc-poster-chinese" fontSize="90" letterSpacing="12">松散</text>
      </g>
      <g transform="translate(386 188) skewX(-12) scale(1.04 1.98)">
        <text y="117" className="lc-poster-chinese" fontSize="135" letterSpacing="10">的联结</text>
      </g>
      <text x="910" y="478" textAnchor="end" className="lc-poster-script" fontSize="65">A little freedom</text>
    </> : <>
      <g transform="translate(442 14) skewX(-12) scale(.9 1.7)">
        <text y="78" className="lc-poster-chinese" fontSize="78" letterSpacing="16">松散的联结</text>
      </g>
      <text x="1250" y="983" textAnchor="end" className="lc-poster-script" fontSize="68">A little freedom</text>
    </>}
  </g>;
}
