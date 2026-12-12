import React from 'react';
import paperGrain from './assets/paper-grain.png?inline';
import type { Palette } from './score';

export function SoftLightFilter() {
  return <filter id="lc-soft-light" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
    <feGaussianBlur in="SourceGraphic" stdDeviation=".45" result="softBase" />
    <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="diffusion" />
    <feComposite in="softBase" in2="diffusion" operator="arithmetic" k1="0" k2=".82" k3=".18" k4="0" result="softEdges" />
    <feBlend in="softEdges" in2="diffusion" mode="screen" result="glow" />
    <feComposite in="softEdges" in2="glow" operator="arithmetic" k1="0" k2=".8" k3=".2" k4="0" />
  </filter>;
}

/** Shared backgrounds and palette-specific pigment definitions. */
export function PrintDefinitions({ palette }: { palette: Palette }) {
  const blue = palette.id === 'blue';
  const porcelain = palette.id === 'porcelain';
  const bloom = palette.id === 'bloom';
  return <>
    {bloom && <>
      {palette.shades.map((stops, i) => <radialGradient key={i} id={`lc-bloom-${i}`} cx=".83" cy=".76" r=".98">
        <stop stopColor={stops[0]} /><stop offset=".28" stopColor={stops[1]} /><stop offset=".65" stopColor={stops[2]} /><stop offset="1" stopColor={stops[3]} />
      </radialGradient>)}
      <filter id="lc-pastel-pigment" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="23" result="pigment" />
        <feColorMatrix in="pigment" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.5 0 0 0 -.45" result="coverage" />
        <feComposite in="SourceGraphic" in2="coverage" operator="in" />
      </filter>
    </>}
    {porcelain && palette.shades.map((stops, i) => <linearGradient key={i} id={`lc-porcelain-${i}`} x1=".15" y1="0" x2=".72" y2="1">
      <stop stopColor={stops[0]} /><stop offset=".2" stopColor={stops[1]} /><stop offset=".56" stopColor={stops[2]} /><stop offset="1" stopColor={stops[3]} />
    </linearGradient>)}
    <linearGradient id="lc-background" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={palette.wash[0]} />
      <stop offset={porcelain ? '.38' : blue ? '.22' : '.25'} stopColor={palette.wash[1]} />
      {porcelain && <stop offset=".66" stopColor="#fffdf7" />}
      <stop offset={porcelain ? '.94' : blue ? '.56' : '.48'} stopColor={palette.paper} />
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

export function Paper({ width, height, palette }: { width: number; height: number; palette?: Palette }) {
  const porcelain = palette?.id === 'porcelain';
  const bloom = palette?.id === 'bloom';
  return <g aria-hidden="true" pointerEvents="none">
    <rect width={width} height={height} fill="url(#lc-background)" />
    <g mask="url(#lc-fade-mask)" opacity={porcelain || bloom ? 0 : 1}>
      <rect width={width} height={height} fill="url(#lc-dot-color)" mask="url(#lc-dot-mask)" opacity=".72" />
      <rect width={width} height={height} fill="white" filter="url(#lc-background-stipple)" opacity=".38" />
    </g>
    <rect width={width} height={height} fill="url(#lc-paper-fiber)" opacity={bloom ? .035 : porcelain ? .025 : .1} style={{ mixBlendMode: 'multiply' }} />
  </g>;
}

/** Rasterize only the stationary paper. Keep the original SVG available while it loads. */
export function CachedPaper({ width, height, palette, softLight }: { width: number; height: number; palette: Palette; softLight: boolean }) {
  const source = React.useRef<SVGSVGElement>(null);
  const [cache, setCache] = React.useState<{ key: string; url: string }>();
  const key = [palette.id, width, height, softLight].join(':');
  React.useEffect(() => {
    if (!source.current || cache?.key === key) return;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(image, 0, 0);
      setCache({ key, url: canvas.toDataURL() });
    };
    const paper = source.current.cloneNode(true) as SVGSVGElement;
    const glow = softLight && document.getElementById('lc-soft-light');
    if (glow) {
      paper.querySelector('defs')?.appendChild(glow.cloneNode(true));
      paper.querySelector('g[aria-hidden]')?.setAttribute('filter', 'url(#lc-soft-light)');
    }
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(paper));
    return () => { image.onload = null; };
  }, [width, height, key, cache, softLight]);
  return <>
    {cache?.key === key ? <><defs><PrintDefinitions palette={palette} /></defs><image href={cache.url} width={width} height={height} /></> :
      <svg ref={source} width={width} height={height}><defs><PrintDefinitions palette={palette} /></defs><Paper width={width} height={height} palette={palette} /></svg>}
  </>;
}
