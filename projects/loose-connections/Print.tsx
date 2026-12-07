import React from 'react';
import paperGrain from './assets/paper-grain.png?inline';

/** Local coordinates keep the grain fixed to the mark instead of shimmering during motion. */
export function PrintDefinitions({ paper }: { paper: string }) {
  return <>
    <pattern id="lc-paper-fiber" width="384" height="384" patternUnits="userSpaceOnUse"><image href={paperGrain} width="384" height="384" /></pattern>
    <filter id="lc-print-ink" filterUnits="userSpaceOnUse" x="-55" y="-12" width="110" height="106" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="12" result="edge" />
      <feDisplacementMap in="SourceGraphic" in2="edge" scale=".8" xChannelSelector="R" yChannelSelector="G" result="impression" />
      <feTurbulence type="fractalNoise" baseFrequency=".065" numOctaves="3" seed="24" result="inkCloud" />
      <feColorMatrix in="inkCloud" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .65 0 0 0 -.15" result="uneven" />
      <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="7" result="inkGrain" />
      <feColorMatrix in="inkGrain" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3.6 0 0 0 -1.53" result="flecks" />
      <feComposite in="flecks" in2="uneven" operator="arithmetic" k2=".46" k3=".45" result="wear" />
      <feFlood floodColor={paper} result="paper" />
      <feComposite in="paper" in2="wear" operator="in" result="paperSpecks" />
      <feComposite in="paperSpecks" in2="impression" operator="in" result="wornInk" />
      <feMerge><feMergeNode in="impression" /><feMergeNode in="wornInk" /></feMerge>
    </filter>
  </>;
}

export function Paper({ width, height, color }: { width: number; height: number; color: string }) {
  return <g aria-hidden="true" pointerEvents="none">
    <rect width={width} height={height} fill={color} />
    <rect width={width} height={height} fill="url(#lc-paper-fiber)" />
  </g>;
}
