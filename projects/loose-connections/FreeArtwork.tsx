import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { TouchArtwork } from './TouchArtwork';
import { LETTER_PATHS, letterFrame } from './letters';
import { Paper, PrintDefinitions } from './Print';
import { FORMS, FORMATS, centerY, compositionColor, formCount, formsForSeed, frameAt, restingInteraction, type Composition, type FlowComposition, type Format, type Motion, type Palette, type Pose } from './score';

type Props = {
  format: Format; palette: Palette; composition: Composition; seed: number; typography: boolean;
  motion: Motion; speed: number; amount: number; paused: boolean; zh: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>; onRemix: () => void;
};
const transform = (pose: Pose) => `translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) rotate(${pose.angle.toFixed(2)}) scale(${pose.size.toFixed(4)})`;
const anchorIndices = [1, 3, 5];

function FlowArtwork({ format, palette, composition, seed, typography, motion, speed, amount, paused, zh, svgRef, onRemix }: Omit<Props, 'composition'> & { composition: FlowComposition }) {
  const { width, height } = FORMATS[format];
  const marks = useRef<(SVGGElement | null)[]>([]);
  const letters = useRef<(SVGGElement | null)[]>([]);
  const currentLetters = useRef<Pose[]>([]);
  const dots = useRef<(SVGGElement | null)[]>([]);
  const line = useRef<SVGPathElement>(null), crossing = useRef<SVGPathElement>(null);
  const time = useRef(0), current = useRef<Pose[]>([]);
  const reduced = useRef(matchMedia('(prefers-reduced-motion: reduce)'));
  const interaction = useRef({ ...restingInteraction(), active: false, startX: 0, startY: 0 });
  const [overrides, setOverrides] = useState<Record<number, number>>({});
  const count = formCount(composition);
  const forms = useMemo(() => formsForSeed(seed, count).map((piece, i) => overrides[i] === undefined ? piece : FORMS[overrides[i]]), [seed, count, overrides]);
  const config = useRef({ motion, speed, amount, paused });
  config.current = { motion, speed, amount, paused };
  const initialLetters = letterFrame(composition, format, time.current, amount, motion);
  const initial = frameAt(composition, format, time.current, amount, motion);

  useEffect(() => {
    current.current = [];
    currentLetters.current = [];
    interaction.current = { ...restingInteraction(), active: false, startX: 0, startY: 0 };
  }, [format]);

  useEffect(() => {
    let frame = 0, last = 0, visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting; last = 0;
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    });
    if (svgRef.current) observer.observe(svgRef.current);
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .05) : 0;
      last = stamp;
      const c = config.current, pointer = interaction.current;
      if (!c.paused) time.current += dt * c.speed;
      if (!pointer.active && !c.paused) pointer.strength *= Math.exp(-dt * 3);
      const scene = frameAt(composition, format, time.current, c.amount, c.motion, pointer);
      scene.poses.forEach((target, i) => {
        const previous = current.current[i] ?? target;
        const blend = reduced.current.matches ? 1 : 1 - Math.exp(-dt * 8);
        const next = {
          x: previous.x + (target.x - previous.x) * blend,
          y: previous.y + (target.y - previous.y) * blend,
          size: previous.size + (target.size - previous.size) * blend,
          angle: previous.angle + (target.angle - previous.angle) * blend,
        };
        current.current[i] = next;
        marks.current[i]?.setAttribute('transform', transform(next));
      });
      if (typography) letterFrame(composition, format, time.current, c.amount, c.motion).forEach(({ pose: target }, i) => {
        const previous = currentLetters.current[i] ?? target;
        const blend = reduced.current.matches ? 1 : 1 - Math.exp(-dt * 8);
        const next = { x: previous.x + (target.x - previous.x) * blend, y: previous.y + (target.y - previous.y) * blend,
          size: previous.size + (target.size - previous.size) * blend, angle: previous.angle + (target.angle - previous.angle) * blend };
        currentLetters.current[i] = next;
        letters.current[i]?.setAttribute('transform', transform(next));
      });
      line.current?.setAttribute('d', scene.thread);
      crossing.current?.setAttribute('d', scene.crossing);
      anchorIndices.forEach((index, i) => {
        const point = scene.points[index];
        dots.current[i]?.setAttribute('transform', `translate(${point.x} ${point.y})`);
      });
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame); last = 0;
      if (!document.hidden && visible) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [composition, format, svgRef, typography]);

  function point(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * width, y: (event.clientY - rect.top) / rect.height * height };
  }
  function start(event: React.PointerEvent<SVGSVGElement>) {
    if (!(event.target as Element).closest('[data-anchor]')) return;
    const { x, y } = point(event);
    interaction.current = { x, y, startX: x, startY: y, dx: 0, dy: 0, strength: 1, active: true };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    const d = interaction.current;
    if (!d.active) return;
    const { x, y } = point(event);
    d.dx = Math.max(-240, Math.min(240, x - d.startX));
    d.dy = Math.max(-240, Math.min(240, y - d.startY));
  }
  function end(event: React.PointerEvent<SVGSVGElement>) {
    interaction.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function remix(index: number) {
    const next = ((overrides[index] ?? FORMS.indexOf(forms[index])) + 1) % FORMS.length;
    setOverrides(previous => ({ ...previous, [index]: next }));
    onRemix();
  }

  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-free-canvas" aria-label={zh ? '自由构成：同一组抽象图形的聚散、交叠与留白' : 'Free compositions: abstract forms in motion, overlap and open space'}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={() => { interaction.current.active = false; }}>
    <defs>
      <PrintDefinitions palette={palette} />
    </defs>
    <Paper width={width} height={height} palette={palette} />
    <path ref={line} d={initial.thread} fill="none" stroke={palette.compositionColors[0]} strokeWidth="1.6" opacity=".55" />
    <g filter={palette.id === 'bloom' ? 'url(#lc-pastel-pigment)' : undefined}>
    {forms.map((piece, i) => {
      const color = compositionColor(palette, composition, i);
      const outline = composition !== 'crop' && i % 7 === 5;
      return <g key={i} ref={node => { marks.current[i] = node; }} transform={transform(initial.poses[i])}>
        <g transform={`translate(0 ${-centerY(piece)})`} role="button" tabIndex={0} className="lc-glyph"
          aria-label={zh ? `变换图形 ${i + 1}` : `Change form ${i + 1}`} onClick={() => remix(i)}
          onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); remix(i); } }}
          stroke={outline ? color : undefined} strokeWidth={outline ? 1.8 : undefined} strokeLinejoin="round">
          <Glyph piece={piece} color={outline ? 'none' : color} palette={palette} />
        </g>
      </g>;
    })}
    </g>
    {typography && <g aria-label={initialLetters.map(item => item.letter).join('')} className="lc-collage-type">
      {initialLetters.map(({ letter, pose }, i) => <g key={i} ref={node => { letters.current[i] = node; }} transform={transform(pose)}>
        <path d={LETTER_PATHS[letter]} transform="translate(-50 -75)" fillRule="evenodd"
          fill={palette.id === 'coral' ? '#207455' : '#174d3c'} stroke={palette.id === 'coral' ? '#c95a91' : '#eee8d5'} strokeWidth=".65" strokeLinejoin="miter" />
      </g>)}
    </g>}
    <path ref={crossing} d={initial.crossing} fill="none" stroke={palette.ink} strokeWidth="1.2" opacity=".45" pointerEvents="none" />
    {anchorIndices.map((index, i) => <g key={i} ref={node => { dots.current[i] = node; }} data-anchor="true" className="lc-anchor"
      transform={`translate(${initial.points[index].x} ${initial.points[index].y})`}>
      <circle data-hit="true" r="27" fill="transparent" /><circle r="7" fill={palette.compositionColors[i === 1 ? 2 : 0]} />
    </g>)}
  </svg>;
}

export function FreeArtwork(props: Props) {
  return props.composition === 'touch' ? <TouchArtwork {...props} /> : <FlowArtwork {...props} composition={props.composition} />;
}
