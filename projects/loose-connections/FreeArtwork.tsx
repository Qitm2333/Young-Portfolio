import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { glyphPaths } from './glyphs';
import { Paper, PrintDefinitions } from './Print';
import { centerY, FORMATS, geometryPaint, type Format, type Palette } from './score';
import { GrowthSimulation, MAX_FORMS, type GrowthSettings } from './free/GrowthSimulation';

type Body = GrowthSimulation['bodies'][number];
export type GrowthFrame = Pick<GrowthSimulation, 'time'|'cycle'|'containerScale'|'phase'> & {
  bodies: Pick<Body,'piece'|'accent'|'x'|'y'|'angle'|'radius'|'size'|'squashX'|'squashY'>[];
};

type Props = {
  cached?: GrowthFrame;
  clipFrame?: number;
  transparent?: boolean;
  brisk?: boolean;
  lettering: boolean; format: Format; palette: Palette; seed: number; speed: number; paused: boolean; zh: boolean;
  settings: GrowthSettings; seek: { time: number; revision: number }; onTime: (time: number) => void;
  svgRef: React.RefObject<SVGSVGElement | null>; onInteract: () => void;
};
const SVG_NS = 'http://www.w3.org/2000/svg';

export function FreeArtwork(props: Props) {
  const { format, palette, seed, svgRef, zh, lettering } = props;
  const { width, height } = FORMATS[format];
  const simulation = useMemo(() => new GrowthSimulation(format, seed, lettering, props.brisk), [format, seed, lettering, props.brisk]);
  const config = useRef(props); config.current = props;
  const forms = useRef<(SVGGElement | null)[]>([]);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);

  const preview = props.clipFrame !== undefined;
  const paintCached = useRef<(state: GrowthFrame) => void>(null);
  useLayoutEffect(() => {
    let frame = 0, last = 0, visible = true, revision = -1, lastReported = -1;
    const installed = new Map<number, string>();
    forms.current.forEach(node => node?.replaceChildren());
    function paint(state: GrowthFrame = simulation) {
      const current = config.current, svg = svgRef.current;
      for (let i = 0; i < MAX_FORMS; i++) {
        const node = forms.current[i], body = state.bodies[i];
        if (!node) continue;
        node.style.display = body ? '' : 'none';
        if (!body) continue;
        const key = body.accent?.letter ?? `${body.piece.shape}-${body.piece.flip}`;
        if (installed.get(i) !== key) {
          const contour = document.createElementNS(SVG_NS, 'g');
          if (body.accent) {
            const letter = document.createElementNS(SVG_NS, 'text');
            letter.textContent = body.accent.letter;
            letter.setAttribute('text-anchor', 'middle');
            letter.setAttribute('y', '34');
            letter.setAttribute('font-family', 'LC Bodoni, serif');
            letter.setAttribute('font-style', 'italic');
            letter.setAttribute('font-size', '96');
            contour.append(letter);
          } else {
            contour.setAttribute('transform', `translate(0 ${-centerY(body.piece)})`);
            for (const part of glyphPaths(body.piece)) {
              const path = document.createElementNS(SVG_NS, 'path');
              path.setAttribute('d', part.d); if (part.transform) path.setAttribute('transform', part.transform); contour.append(path);
            }
          }
          node.replaceChildren(contour); installed.set(i, key);
          if (body.accent) node.parentNode?.appendChild(node);
        }
        const scale = body.radius / 40 * body.size;
        node.setAttribute('transform', `translate(${body.x.toFixed(3)} ${body.y.toFixed(3)}) rotate(${(body.angle * 180 / Math.PI).toFixed(3)}) scale(${(scale * (1 + body.squashX)).toFixed(5)} ${(scale * (1 + body.squashY)).toFixed(5)})`);
        node.setAttribute('fill', body.accent ? current.palette.ink : geometryPaint(current.palette, current.palette.colors[body.piece.color]));
      }
      if (svg) {
        svg.dataset.ready = 'true'; svg.dataset.motionTime = state.time.toFixed(3);
        svg.dataset.formCount = String(state.bodies.length);
        svg.dataset.growthPhase = state.phase; svg.dataset.growthCycle = String(state.cycle);
        svg.dataset.containerScale = state.containerScale.toFixed(4);
      }
      if (Math.abs(state.time - lastReported) > .12 || (current.paused && state.time !== lastReported)) {
        current.onTime(state.time); lastReported = state.time;
      }
    }
    if (preview) {
      pointer.current = null;
      paintCached.current = paint;
      return () => { paintCached.current = null; };
    }
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .05) : 0; last = stamp;
      const current = config.current;
      if (current.seek.revision !== revision) {
        revision = current.seek.revision; simulation.reset();
        const ticks = Math.round(current.seek.time * 120);
        for (let i = 0; i < ticks; i++) simulation.step(1 / 120, current.settings);
      } else if (!current.paused) simulation.step(dt * current.speed, current.settings);
      paint();
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting; last = 0; cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    });
    if (svgRef.current) observer.observe(svgRef.current);
    function visibility() {
      cancelAnimationFrame(frame); last = 0;
      if (!document.hidden && visible) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', visibility);
    paint(); frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [simulation, svgRef, preview]);
  useLayoutEffect(() => {
    if (props.cached) paintCached.current?.(props.cached);
  }, [props.cached,simulation]);

  function point(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * width, y: (event.clientY - rect.top) / rect.height * height };
  }
  function start(event: React.PointerEvent<SVGSVGElement>) {
    if (preview) return;
    pointer.current = { ...point(event), id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId); config.current.onInteract();
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    const previous = pointer.current; if (!previous || previous.id !== event.pointerId) return;
    const next = point(event); simulation.stir(next.x, next.y, next.x - previous.x, next.y - previous.y);
    pointer.current = { ...next, id: event.pointerId };
  }
  function end(event: React.PointerEvent<SVGSVGElement>) {
    pointer.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <svg ref={svgRef} data-clip-frame={props.cached ? props.clipFrame : undefined} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-free-canvas lc-growth-canvas"
    aria-label={zh ? '自由构成：一个图形分裂、挤压，逐渐生长成彩色群落' : 'Free compositions: one form dividing and softly expanding into a colony'}
    role="img" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={() => { pointer.current = null; }}>
    <defs><PrintDefinitions palette={palette} /></defs>
    {!props.transparent && <Paper width={width} height={height} palette={palette} />}
    <g filter={palette.id === 'bloom' ? 'url(#lc-pastel-pigment)' : undefined}>
      {Array.from({ length: MAX_FORMS }, (_, i) => <g key={i} data-growth-form={i} ref={node => { forms.current[i] = node; }} />)}
    </g>
  </svg>;
}
