import React from 'react';
import paperGrain from './assets/paper-grain.png?inline';
import type { Palette } from './score';

/** All print effects live in the background, below the solid vector artwork. */
export function PrintDefinitions({ palette }: { palette: Palette }) {
  const blue = palette.id === 'blue';
  return <>
    <linearGradient id="lc-background" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={palette.wash[0]} />
      <stop offset={blue ? '.22' : '.25'} stopColor={palette.wash[1]} />
      <stop offset={blue ? '.56' : '.48'} stopColor={palette.paper} />
      <stop offset="1" stopColor={palette.paper} />
    </linearGradient>
    <linearGradient id="lc-dot-color" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={palette.dots[0]} />
      <stop offset=".6" stopColor={palette.dots[1]} />
      <stop offset="1" stopColor={palette.paper} />
    </linearGradient>
    <linearGradient id="lc-texture-fade" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="white" />
      <stop offset=".23" stopColor="white" />
      <stop offset={blue ? '.62' : '.5'} stopColor="black" />
    </linearGradient>
    <pattern id="lc-halftone" width="5.8" height="5.8" patternUnits="userSpaceOnUse" patternTransform="rotate(-15)">
      <circle cx="2.9" cy="2.9" r="1.65" fill="white" />
    </pattern>
    <mask id="lc-dot-mask"><rect width="100%" height="100%" fill={blue ? 'white' : 'url(#lc-halftone)'} filter={blue ? 'url(#lc-background-stipple)' : undefined} /></mask>
    <mask id="lc-fade-mask"><rect width="100%" height="100%" fill="url(#lc-texture-fade)" /></mask>
    <pattern id="lc-paper-fiber" width="384" height="384" patternUnits="userSpaceOnUse"><image href={paperGrain} width="384" height="384" /></pattern>
    <filter id="lc-background-stipple" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" seed="17" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  8 0 0 0 -3.6" result="specks" />
      <feComposite in="SourceGraphic" in2="specks" operator="in" />
    </filter>
  </>;
}

export function Paper({ width, height }: { width: number; height: number }) {
  return <g aria-hidden="true" pointerEvents="none">
    <rect width={width} height={height} fill="url(#lc-background)" />
    <g mask="url(#lc-fade-mask)">
      <rect width={width} height={height} fill="url(#lc-dot-color)" mask="url(#lc-dot-mask)" opacity=".72" />
      <rect width={width} height={height} fill="white" filter="url(#lc-background-stipple)" opacity=".38" />
    </g>
    <rect width={width} height={height} fill="url(#lc-paper-fiber)" opacity=".1" style={{ mixBlendMode: 'multiply' }} />
  </g>;
}
