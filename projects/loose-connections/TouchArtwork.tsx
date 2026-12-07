import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { Paper, PrintDefinitions } from './Print';
import { FORMATS, centerY, type Format, type Motion, type Palette, type Piece, type Shape } from './score';

export type ArtworkProps = {
  format: Format; palette: Palette; seed: number; motion: Motion; speed: number;
  amount: number; paused: boolean; zh: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>; onRemix: () => void;
};
type Mark = {
  shape: Shape; x: number; y: number; size: number; angle: number; color: number;
  still?: boolean;
};
const mark = (shape: Shape, x: number, y: number, size: number, angle: number, color: number, still = false): Mark =>
  ({ shape, x, y, size, angle, color, still });

// Positions, color areas and overlaps are composed first. Motion never rescales the contours.
const COMPOSITION: Mark[] = [
  mark('star', .92, .145, 1.46, -13, 0),
  mark('flower', .30, .48, .73, -15, 3),
  mark('bean', .73, .925, 1.09, -18, 2),
  mark('disc', -.10, .905, .86, 0, 1),
  mark('arch', .135, .085, .16, 23, 4),
  mark('clover', .875, .585, .09, -13, 1),
  mark('disc', .405, .80, .055, 0, 4),
  mark('disc', .115, .205, .017, 0, 2, true),
  mark('disc', .78, .90, .017, 0, 0, true),
];

function arrangement(format: Format, seed: number): Mark[] {
  const variant = seed % 3;
  return COMPOSITION.map((original, i) => {
    const item = { ...original };
    if (format === 'landscape') {
      const positions = [[.87, .09], [.31, .48], [.76, .98], [-.04, .94], [.11, .075], [.95, .49], [.43, .83], [.11, .22], [.79, .89]];
      item.x = positions[i][0]; item.y = positions[i][1];
      if (i < 4) item.size *= 1.20;
    }
    if (variant === 1) {
      item.x = 1 - item.x;
      item.angle = -item.angle;
      if (i === 1) item.shape = 'clover';
    } else if (variant === 2) {
      if (i === 0) item.shape = 'clover';
      if (i === 1) item.shape = 'star';
    }
    return item;
  });
}

const FAMILIES: Partial<Record<Shape, Shape[]>> = {
  star: ['star', 'clover', 'flower'],
  flower: ['flower', 'clover', 'star'], clover: ['clover', 'flower'],
  arch: ['arch'], bean: ['bean'], disc: ['disc'],
};

export function TouchArtwork({ format, palette, seed, motion, speed, amount, paused, zh, svgRef, onRemix }: ArtworkProps) {
  const { width, height } = FORMATS[format], unit = Math.min(width, height);
  const marks = useMemo(() => arrangement(format, seed), [format, seed]);
  const [overrides, setOverrides] = useState<Record<number, number>>({});
  const refs = useRef<(SVGGElement | null)[]>([]);
  const time = useRef(0);
  const config = useRef({ motion, speed, amount, paused });
  config.current = { motion, speed, amount, paused };

  function transform(item: Mark, i: number, t: number, mode: Motion, amplitude: number) {
    const energy = item.still ? 0 : amplitude / 100;
    const rate = mode === 'breathe' ? .38 : mode === 'wave' ? .62 : .50;
    const phase = i * .84;
    // All movement is bounded about the composed position, including at maximum amplitude.
    const wave = (Math.sin(t * rate + phase) - Math.sin(phase)) * .5;
    const other = (Math.cos(t * rate * .8 + phase) - Math.cos(phase)) * .5;
    // Visible travel at card size, bounded about the original composition.
    const x = item.x * width + wave * unit * .045 * energy;
    const y = item.y * height + other * unit * .030 * energy;
    const angle = item.angle + wave * 9 * energy;
    return `translate(${x} ${y}) rotate(${angle}) scale(${item.size * unit / 80})`;
  }

  useEffect(() => {
    let frame = 0, last = 0, visible = true;
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .05) : 0;
      last = stamp;
      const c = config.current;
      if (!c.paused) {
        time.current += dt * c.speed;
        marks.forEach((item, i) => refs.current[i]?.setAttribute('transform', transform(item, i, time.current, c.motion, c.amount)));
      }
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame); last = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visibility(); });
    if (svgRef.current) observer.observe(svgRef.current);
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [marks, width, height, svgRef]);

  function change(index: number) {
    setOverrides(previous => ({ ...previous, [index]: (previous[index] ?? 0) + 1 }));
    onRemix();
  }

  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-free-canvas"
    aria-label={zh ? '以色彩对比、几何组合与留白为主体的平面作品，图形轻微移动' : 'A graphic composition of contrasting color, geometric forms and negative space, with subtle motion'}>
    <defs><PrintDefinitions palette={palette} /></defs>
    <Paper width={width} height={height} palette={palette} />
    <g filter={palette.id === 'bloom' ? 'url(#lc-pastel-pigment)' : undefined}>
    {marks.map((item, i) => {
      const family = FAMILIES[item.shape] ?? [item.shape];
      const piece: Piece = { shape: family[(overrides[i] ?? 0) % family.length], size: 1, color: item.color };
      const interactive = family.length > 1;
      return <g key={i} ref={node => { refs.current[i] = node; }} transform={transform(item, i, time.current, motion, amount)}>
        <g transform={`translate(0 ${-centerY(piece)})`} className={interactive ? 'lc-glyph' : undefined}
          role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? (zh ? `替换图形 ${i + 1}` : `Change form ${i + 1}`) : undefined}
          onClick={interactive ? () => change(i) : undefined}
          onKeyDown={interactive ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); change(i); } } : undefined}>
          <Glyph piece={piece} color={palette.compositionColors[item.color]} palette={palette} />
        </g>
      </g>;
    })}
    </g>
  </svg>;
}
