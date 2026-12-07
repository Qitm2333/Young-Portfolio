import React, { useEffect, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { LETTER_PATHS } from './letters';
import { Paper, PrintDefinitions } from './Print';
import { FORMS, FORMATS, centerY, type Format, type Motion, type Palette } from './score';
import type { ExperimentalStudy } from './studies';

type Props = {
  study: ExperimentalStudy; format: Format; palette: Palette; seed: number; typography: boolean;
  motion: Motion; speed: number; amount: number; paused: boolean; zh: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>; onRemix: () => void;
};
type Item = {
  kind: 'letter' | 'glyph' | 'word'; text?: string; form?: number; color: number;
  x: number; y: number; scale: number; angle: number; sx?: number; sy?: number; outline?: boolean;
};
function word(text: string, fill: string) {
  return <g fill={fill} fillRule="evenodd">{text.split('').map((letter, i) => <path key={i} d={LETTER_PATHS[letter]} transform={`translate(${(i - (text.length - 1) / 2) * 107 - 50} -75)`} />)}</g>;
}

function itemsAt(study: ExperimentalStudy, width: number, height: number, time: number, energy: number, revision: number, typography: boolean): Item[] {
  const unit = Math.min(width, height), items: Item[] = [];
  const form = (i: number) => (i + revision * 3) % FORMS.length;
  if (study === 'orbit') {
    const centerX = width * .51, centerY = height * .54;
    for (let ring = 0; ring < 3; ring++) {
      const radius = unit * [.19, .365, .55][ring], count = [8, 12, 18][ring];
      for (let i = 0; i < count; i++) {
        const theta = i / count * Math.PI * 2 + time * [.18, -.115, .075][ring] * energy + ring * .7;
        const letter = typography && (ring === 2 || (ring === 1 && i % 3 === 0));
        const text = 'LOOSEPLAY'[i % 9];
        items.push({ kind: letter ? 'letter' : 'glyph', text, form: form(i + ring * 2), color: [0, 2, 1, 0, 3][(i + ring * 2) % 5],
          x: centerX + Math.cos(theta) * radius, y: centerY + Math.sin(theta) * radius,
          scale: unit * (ring === 2 ? .105 : ring === 1 ? .115 : .09) / (letter ? 100 : 80), angle: theta * 180 / Math.PI + 90,
          outline: !letter && i % 5 === 2 });
      }
    }
    items.push({ kind: 'glyph', form: form(3), color: 3, x: centerX, y: centerY, scale: unit * .255 / 80, angle: -time * 8 * energy });
    if (typography) items.push({ kind: 'word', text: 'GO', color: 1, x: centerX, y: centerY, scale: unit * .077 / 100, angle: -12 });
  }
  return items;
}

export function Experiments({ study, format, palette, seed, typography, motion, speed, amount, paused, zh, svgRef, onRemix }: Props) {
  const { width, height } = FORMATS[format], unit = Math.min(width, height);
  const refs = useRef<(SVGGElement | null)[]>([]), time = useRef(0);
  const interaction = useRef({ active: false, x: 0, y: 0, dx: 0, dy: 0, dragged: false });
  const [localRevision, setLocalRevision] = useState(0);
  const revision = seed + localRevision;
  const config = useRef({ motion, speed, amount, paused });
  config.current = { motion, speed, amount, paused };
  const phase = (t: number, mode: Motion) => t * (mode === 'wave' ? 1.2 : mode === 'breathe' ? .7 : 1);
  const items = itemsAt(study, width, height, phase(time.current, motion), amount / 100, revision, typography);
  const transform = (item: Item, i: number) => {
    const d = interaction.current, strength = i % 2 ? .22 : .13;
    return `translate(${item.x + d.dx * strength} ${item.y + d.dy * strength}) rotate(${item.angle + d.dx * .015}) scale(${item.scale * (item.sx ?? 1)} ${item.scale * (item.sy ?? 1)})`;
  };

  useEffect(() => {
    let frame = 0, last = 0, visible = true;
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .05) : 0;
      last = stamp;
      const c = config.current, d = interaction.current;
      if (!c.paused) time.current += dt * c.speed;
      if (!d.active && !c.paused) { d.dx *= Math.exp(-dt * 3); d.dy *= Math.exp(-dt * 3); }
      const t = phase(time.current, c.motion), energy = c.amount / 100;
      itemsAt(study, width, height, t, energy, revision, typography).forEach((item, i) => refs.current[i]?.setAttribute('transform', transform(item, i)));
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function visibility() { cancelAnimationFrame(frame); last = 0; if (!document.hidden && visible) frame = requestAnimationFrame(tick); }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visibility(); });
    if (svgRef.current) observer.observe(svgRef.current);
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [study, format, revision, typography, svgRef]);

  function position(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * width, y: (event.clientY - rect.top) / rect.height * height };
  }
  function start(event: React.PointerEvent<SVGSVGElement>) {
    if (!(event.target as Element).closest('[data-anchor]')) return;
    interaction.current = { active: true, ...position(event), dx: 0, dy: 0, dragged: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    const d = interaction.current; if (!d.active) return;
    const point = position(event); d.dx = Math.max(-300, Math.min(300, point.x - d.x)); d.dy = Math.max(-300, Math.min(300, point.y - d.y));
    if (Math.hypot(d.dx, d.dy) > 5) d.dragged = true;
  }
  function end(event: React.PointerEvent<SVGSVGElement>) { interaction.current.active = false; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }
  function remix() { setLocalRevision(value => value + 1); onRemix(); }
  const artwork = (item: Item) => {
    const color = palette.compositionColors[item.color];
    if (item.kind === 'word') return word(item.text!, item.outline ? 'none' : color);
    if (item.kind === 'letter') return <path d={LETTER_PATHS[item.text!]} transform="translate(-50 -75)" fill={color} fillRule="evenodd" />;
    const piece = FORMS[item.form!];
    return <g transform={`translate(0 ${-centerY(piece)})`}><Glyph piece={piece} color={item.outline ? 'none' : color} palette={palette} /></g>;
  };
  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-experiment-canvas" aria-label={zh ? '抽象图形与几何字母的动态设计实验' : 'Motion studies in abstract forms and geometric lettering'}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={() => { interaction.current.active = false; }}>
    <defs><PrintDefinitions palette={palette} /></defs>
    <Paper width={width} height={height} palette={palette} />
    {study === 'orbit' && <g fill="none" stroke={palette.ink} opacity=".18" strokeWidth="1">{[.19, .365, .55].map(radius => <circle key={radius} cx={width * .51} cy={height * .54} r={unit * radius} />)}</g>}
    <g filter={palette.id === 'bloom' ? 'url(#lc-pastel-pigment)' : undefined}>
    {items.map((item, i) => <g key={i} ref={node => { refs.current[i] = node; }} transform={transform(item, i)}
      stroke={item.outline ? palette.compositionColors[item.color] : undefined} strokeWidth={item.outline ? 1.6 : undefined} strokeLinejoin="round"
      role="button" tabIndex={0} aria-label={zh ? `变换元素 ${i + 1}` : `Remix element ${i + 1}`} onClick={remix} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); remix(); } }}>{artwork(item)}</g>)}
    </g>
    {[[.14, .16], [.84, .85]].map(([u, v], i) => <g key={i} data-anchor="true" className="lc-anchor" transform={`translate(${u * width} ${v * height})`}><circle data-hit="true" r="28" fill="transparent" /><circle r="7" fill={palette.compositionColors[i === 0 ? 2 : 0]} /></g>)}
  </svg>;
}

