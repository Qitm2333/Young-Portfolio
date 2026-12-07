import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Paper, PrintDefinitions } from './Print';
import { FORMATS, type Format, type Motion } from './score';
import type { ArtworkProps } from './TouchArtwork';

type Node = { x: number; y: number; w: number; h: number; color: number; bands: number };
type Pose = Node & { angle: number };
const node = (x: number, y: number, w: number, h: number, color: number, bands = 2): Node => ({ x, y, w, h, color, bands });
// An uneven field: small notes at the edges, three larger blocks holding its center.
const NODES = [
  node(.255, .180, .025, .054, 0), node(.375, .180, .024, .055, 1),
  node(.495, .180, .025, .054, 2), node(.615, .180, .025, .055, 3),
  node(.745, .310, .042, .074, 4, 3),
  node(.380, .420, .064, .111, 0, 3), node(.510, .388, .043, .039, 1),
  node(.620, .415, .042, .074, 3, 3), node(.748, .420, .026, .058, 6),
  node(.258, .450, .041, .036, 5), node(.338, .522, .016, .036, 1, 1),
  node(.620, .505, .025, .055, 0),
  node(.517, .565, .064, .111, 2, 3), node(.700, .555, .043, .040, 7),
  node(.208, .623, .042, .075, 1, 3), node(.335, .600, .020, .057, 2),
  node(.395, .608, .041, .040, 5), node(.335, .670, .025, .055, 0),
  node(.395, .703, .030, .031, 2, 1), node(.510, .693, .041, .077, 1),
  node(.690, .698, .066, .111, 2, 3), node(.813, .700, .036, .036, 0),
  node(.815, .755, .032, .025, 2), node(.815, .800, .026, .024, 3),
  node(.240, .776, .021, .055, 6, 3), node(.362, .780, .041, .074, 0),
  node(.550, .762, .017, .040, 6), node(.598, .820, .030, .029, 4),
  node(.695, .854, .043, .074, 7, 3),
  node(.398, .923, .021, .055, 6, 3), node(.548, .887, .030, .057, 3),
  node(.690, .918, .027, .059, 1, 3), node(.748, .904, .016, .037, 0),
];
const EDGES: [number, number][] = [
  [0, 5], [0, 9], [0, 14], [0, 17], [1, 5], [1, 6], [1, 10], [1, 15],
  [2, 5], [2, 6], [2, 7], [2, 12], [3, 4], [3, 5], [3, 6], [3, 7], [3, 11], [3, 13],
  [4, 7], [4, 8], [4, 12], [4, 13], [4, 21], [5, 10], [5, 12], [5, 14], [5, 16],
  [6, 11], [6, 12], [7, 8], [7, 11], [7, 12], [7, 20], [8, 13], [8, 20], [8, 21],
  [9, 14], [9, 15], [9, 19], [10, 15], [10, 16], [11, 13], [11, 20],
  [12, 16], [12, 18], [12, 19], [12, 20], [12, 26], [13, 20], [13, 21],
  [14, 17], [14, 24], [14, 25], [14, 29], [15, 17], [16, 18], [16, 19], [16, 25],
  [17, 24], [17, 25], [18, 25], [18, 29], [19, 20], [19, 25], [19, 26], [19, 30],
  [20, 21], [20, 27], [20, 28], [20, 30], [20, 31], [21, 22], [21, 28],
  [22, 23], [22, 28], [23, 31], [24, 29], [24, 30], [25, 29], [25, 30],
  [26, 27], [26, 30], [27, 28], [27, 30], [28, 31], [28, 32], [29, 30], [30, 31], [31, 32],
];
const COLORS = [[0, 2], [3, 4], [0, 3], [0, 1], [0, 3, 4], [4, 0], [1, 4], [2, 3, 0]];

function arrangement(format: Format, seed: number): Node[] {
  return NODES.map((n, i) => {
    let x = n.x, y = .49 + (n.y - .49) * .89;
    if (seed % 3 === 1) x = 1 - x;
    if (seed % 3 === 2) { x += Math.sin(i * 2.1) * .018; y += Math.cos(i * 1.7) * .014; }
    if (format === 'landscape') { x = .5 + (x - .5) * 1.20; y = .5 + (y - .5) * .94; }
    return { ...n, x, y, color: (n.color + seed) % COLORS.length };
  });
}

// Attach to each rotated block's boundary so the fine lines remain connections.
function attachment(from: Pose, to: Pose) {
  const angle = from.angle * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  const dx = to.x - from.x, dy = to.y - from.y;
  const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
  const ratio = Math.min(from.w / 2 / Math.max(Math.abs(lx), .001), from.h / 2 / Math.max(Math.abs(ly), .001));
  return { x: from.x + (lx * cos - ly * sin) * ratio, y: from.y + (lx * sin + ly * cos) * ratio };
}

export function NetworkArtwork({ format, palette, seed, motion, speed, amount, paused, zh, svgRef, onRemix }: ArtworkProps) {
  const { width, height } = FORMATS[format], unit = Math.min(width, height);
  const nodes = useMemo(() => arrangement(format, seed), [format, seed]);
  const [overrides, setOverrides] = useState<Record<number, number>>({});
  const refs = useRef<(SVGGElement | null)[]>([]), links = useRef<(SVGLineElement | null)[]>([]);
  const time = useRef(0);
  const drag = useRef({ index: -1, x: 0, y: 0, dx: 0, dy: 0, active: false, moved: false });
  const config = useRef({ motion, speed, amount, paused });
  config.current = { motion, speed, amount, paused };

  function frame(t: number, mode: Motion, amplitude: number): Pose[] {
    const energy = amplitude / 100, d = drag.current;
    return nodes.map((n, i) => {
      const phase = i * 1.13, rate = mode === 'breathe' ? .28 : mode === 'wave' ? .42 : .34;
      const wave = (Math.sin(t * rate + phase) - Math.sin(phase)) * .5;
      const other = (Math.cos(t * rate * .83 + phase) - Math.cos(phase)) * .5;
      return { ...n, x: n.x * width + wave * unit * .012 * energy + (d.index === i ? d.dx : 0),
        y: n.y * height + other * unit * .009 * energy + (d.index === i ? d.dy : 0),
        w: n.w * unit, h: n.h * unit, angle: wave * 2 * energy };
    });
  }
  const initial = frame(time.current, motion, amount);
  const transform = (p: Pose) => `translate(${p.x} ${p.y}) rotate(${p.angle})`;

  useEffect(() => {
    let raf = 0, last = 0, visible = true;
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .05) : 0;
      last = stamp;
      const c = config.current, d = drag.current;
      if (!c.paused) {
        time.current += dt * c.speed;
        if (!d.active) { d.dx *= Math.exp(-dt * 2); d.dy *= Math.exp(-dt * 2); }
      }
      const poses = frame(time.current, c.motion, c.amount);
      poses.forEach((p, i) => refs.current[i]?.setAttribute('transform', transform(p)));
      EDGES.forEach(([a, b], i) => {
        const start = attachment(poses[a], poses[b]), end = attachment(poses[b], poses[a]);
        const line = links.current[i];
        if (line) { line.setAttribute('x1', String(start.x)); line.setAttribute('y1', String(start.y)); line.setAttribute('x2', String(end.x)); line.setAttribute('y2', String(end.y)); }
      });
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function visibility() { cancelAnimationFrame(raf); last = 0; if (visible && !document.hidden) raf = requestAnimationFrame(tick); }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visibility(); });
    if (svgRef.current) observer.observe(svgRef.current);
    document.addEventListener('visibilitychange', visibility);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [nodes, width, height, svgRef]);

  function change(i: number) { setOverrides(previous => ({ ...previous, [i]: (previous[i] ?? 0) + 1 })); onRemix(); }
  function point(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * width, y: (event.clientY - rect.top) / rect.height * height };
  }
  function start(event: React.PointerEvent<SVGSVGElement>) {
    const target = (event.target as Element).closest('[data-node]');
    if (!target) return;
    drag.current = { index: Number(target.getAttribute('data-node')), ...point(event), dx: 0, dy: 0, active: true, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current; if (!d.active) return;
    const p = point(event), limit = unit * .06;
    d.dx = Math.max(-limit, Math.min(limit, p.x - d.x)); d.dy = Math.max(-limit, Math.min(limit, p.y - d.y));
    if (Math.hypot(d.dx, d.dy) > 5) d.moved = true;
  }
  function end(event: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (d.active && !d.moved && event.type === 'pointerup') change(d.index);
    d.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-network-canvas"
    aria-label={zh ? '线与色块：细线连接错落的彩色矩形，大面积留白，节点轻轻游移' : 'Threads and color: fine connections between scattered color blocks, with open space and gentle motion'}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={() => { drag.current.active = false; }}>
    <defs><PrintDefinitions palette={palette} /></defs>
    <rect width={width} height={height} fill={palette.paper} />
    <g opacity=".12"><Paper width={width} height={height} palette={palette} /></g>
    <g fill="none" stroke={palette.ink} strokeWidth="1.05" opacity=".29" pointerEvents="none">
      {EDGES.map(([a, b], i) => { const from = attachment(initial[a], initial[b]), to = attachment(initial[b], initial[a]);
        return <line key={i} ref={n => { links.current[i] = n; }} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
      })}
    </g>
    {initial.map((p, i) => {
      const colors = COLORS[(p.color + (overrides[i] ?? 0)) % COLORS.length];
      const bandHeight = p.h / p.bands;
      return <g key={i} ref={n => { refs.current[i] = n; }} transform={transform(p)} data-node={i} className="lc-network-node"
        role="button" tabIndex={0} aria-label={zh ? `色块 ${i + 1}，拖动牵线或点击换色` : `Color block ${i + 1}, drag its threads or click to change colors`}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); change(i); } }}>
        <rect x={-p.w / 2 - 9} y={-p.h / 2 - 6} width={p.w + 18} height={p.h + 12} fill="transparent" />
        {Array.from({ length: p.bands }, (_, band) => <rect key={band} x={-p.w / 2} y={-p.h / 2 + band * bandHeight}
          width={p.w} height={bandHeight + .3} fill={palette.compositionColors[colors[band % colors.length]]} />)}
        {[5, 12, 20].includes(i) && <rect x={-p.w / 2 - 5} y={p.h * .19} width="5" height={p.h * .16} fill={palette.ink} opacity=".75" />}
      </g>;
    })}
  </svg>;
}
