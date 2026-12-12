import React from 'react';
import { FORMATS, hangingBaseY, hangingX, type Format, type Palette } from './score';
import { strandTextStyle } from './strands/fonts';

export function HangingLetters({ format, palette, rise }: { format: Format; palette: Palette; rise: number }) {
  const { width, height } = FORMATS[format];
  const word = 'Loose';
  return <g className="lc-hanging-type" fill={palette.ink} pointerEvents="none" aria-label={word}>
    {Array.from(word, (text, i) => {
      const x = hangingX(width, i, word.length);
      const base = (at: number) => hangingBaseY(at, width, height, rise);
      const angle = Math.atan2(base(x + 1) - base(x - 1), 2) * 180 / Math.PI;
      const size = (format === 'portrait' ? 274 : 282 - rise * .55) * (i ? 1 : .9);
      return <text key={i} transform={`translate(${x} ${base(x)}) rotate(${angle})`} textAnchor="middle" y={i ? -12 : -17}
        style={strandTextStyle({ text, script: i === 0 }, size, 'bodoni', 'allura')}>{text}</text>;
    })}
  </g>;
}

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
