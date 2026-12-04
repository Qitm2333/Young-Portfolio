import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { FREE_CONTENT_PADDING, FREE_CONTENT_WIDTHS, FREE_GLYPHS, FREE_SCALE, createFreeLayout, freeAutoAge, freeCells, freeWindow } from './freeCanvas';
import { createFreeCamera, freeCameraAt, freeReleaseVelocity, type FreeDragSample } from './freeCamera';

const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;
const samplers = FREE_GLYPHS.map(glyph => createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2',
  spread: ((FREE_CONTENT_WIDTHS[FREE_GLYPHS.indexOf(glyph)] / 2 + FREE_CONTENT_PADDING) / FREE_SCALE - offset) / slope,
  openingDuration: 760, closingDuration: 660, returnSpeedLimit: 430 }));
const rest = probe.frame('open', 0);
const opened = samplers.map(sampler => sampler.frame('open', sampler.openDuration));
type CellNodes = { contour: SVGPathElement | null; clip: SVGRectElement | null; group: SVGGElement };
const set = (node: Element, key: string, value: string) => { if (node.getAttribute(key) !== value) node.setAttribute(key, value); };

/** Only the nearby part of the deterministic, unbounded paper is mounted. */
export function FreeEdition({ width, height, paused, reduced, seek }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number;
}) {
  const host = useRef<HTMLElement>(null);
  const world = useRef<SVGGElement>(null);
  const nodes = useRef(new Map<string, CellNodes>());
  const camera = useRef(createFreeCamera(seek));
  const pressed = useRef<{ id: number; x: number; y: number; panX: number; panY: number; distance: number; samples: FreeDragSample[] } | null>(null);
  const triggers = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    triggers.current.clear();
    camera.current = createFreeCamera(reduced ? 0 : seek);
    pressed.current = null;
  }, [seek, reduced]);
  const [window, setWindow] = useState(() => freeWindow(0, 0, width, height));
  const windowRef = useRef(window);
  windowRef.current = window;
  const cells = useMemo(() => freeCells(window), [window]);
  const resting = useMemo(() => cells.map(cell => cell.openAtRest
    ? probe.frame('open', probe.openDuration, cell.restSpread) : rest), [cells]);
  const layout = useMemo(() => createFreeLayout(cells), [cells]);

  const paint = (time: number) => {
    const pose = freeCameraAt(camera.current, reduced ? camera.current.at : time);
    const { x, y } = pose;
    // Move the paper as one composited layer; never round individual letters.
    if (world.current) world.current.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    const next = freeWindow(x, y, width, height);
    if (next.column !== windowRef.current.column || next.row !== windowRef.current.row) {
      windowRef.current = next; setWindow(next);
    }
    if (host.current) {
      host.current.dataset.time = time.toFixed(2);
      host.current.dataset.camera = `${x.toFixed(2)},${y.toFixed(2)}`;
      host.current.dataset.cameraVelocity = `${pose.vx.toFixed(2)},${pose.vy.toFixed(2)}`;
      host.current.dataset.cameraMode = camera.current.mode;
    }
    const widths = cells.map(cell => cell.halfWidth);
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      if (!cell.symbol) continue;
      const node = nodes.current.get(cell.id);
      const sampler = samplers[cell.glyph];
      const manualAt = triggers.current.get(cell.id);
      const autoAge = freeAutoAge(cell, time);
      let age = manualAt === undefined ? autoAge : time - manualAt;
      const closingAt = sampler.openDuration + cell.hold;
      if (manualAt !== undefined && age >= closingAt + sampler.closeDuration && autoAge >= closingAt + sampler.closeDuration) {
        // A tap plays once, then rejoins the score while both poses are closed.
        triggers.current.delete(cell.id); age = autoAge;
      }
      const ended = age >= closingAt + sampler.closeDuration;
      const closing = age >= closingAt;
      const motion = reduced || ended ? rest
        : !closing && age >= sampler.openDuration ? opened[cell.glyph]
        : sampler.frame(closing ? 'close' : 'open', closing ? age - closingAt : age);
      // Empty brackets are a permanent typographic mark, not an empty emoji
      // container. Their curves stay open while the original spring widens them.
      const pose = cell.openAtRest
        ? ended || reduced ? resting[i] : probe.frame('open', probe.openDuration, cell.restSpread + motion.extension * .45)
        : motion;
      widths[i] = Math.max(cell.halfWidth, (REST_HEX_EXTENTS.halfWidth + pose.extension) * FREE_SCALE);
      if (!node) continue;
      set(node.contour!, 'd', pose.path);
      const room = ended || reduced || manualAt === undefined ? 0 : Math.max(0, pose.innerEdge * FREE_SCALE * 2 - 12);
      set(node.clip!, 'x', String(-room / 2));
      set(node.clip!, 'width', String(room));
      node.group.dataset.phase = ended ? 'rest' : closing ? 'closing' : age < sampler.openDuration ? 'opening' : 'hold';
      node.group.dataset.form = cell.openAtRest || !ended ? 'brackets' : 'hexagon';
    }
    const positions = layout(widths);
    cells.forEach((cell, i) => {
      const node = nodes.current.get(cell.id);
      if (node) set(node.group, 'transform', `translate(${positions[i].toFixed(3)} ${cell.y.toFixed(3)})`);
    });
  };
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  // Newly mounted cells also get the exact sought pose while playback is paused.
  useLayoutEffect(() => { paint(clock.current); }, [cells]);
  const play = (id: string) => {
    const phase = nodes.current.get(id)?.group.dataset.phase;
    if (phase !== 'rest') return;
    triggers.current.set(id, clock.current); paint(clock.current);
  };
  const down = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const position = freeCameraAt(camera.current, reduced ? camera.current.at : clock.current);
    camera.current = { ...position, vx: 0, vy: 0, at: clock.current, mode: 'held' };
    pressed.current = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: position.x, panY: position.y, distance: 0,
      samples: [{ x: position.x, y: position.y, time: event.timeStamp }] };
    event.currentTarget.dataset.dragging = 'true';
    paint(clock.current);
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const start = pressed.current;
    if (!start || start.id !== event.pointerId) return;
    const scale = event.currentTarget.getBoundingClientRect().width / width;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    start.distance = Math.max(start.distance, Math.hypot(dx, dy));
    camera.current = { mode: 'held', x: start.panX - dx / scale, y: start.panY - dy / scale, vx: 0, vy: 0, at: clock.current };
    start.samples.push({ x: camera.current.x, y: camera.current.y, time: event.timeStamp });
    while (start.samples.length > 2 && start.samples[1].time < event.timeStamp - 100) start.samples.shift();
    paint(clock.current);
  };
  const up = (event: PointerEvent<HTMLElement>) => {
    const start = pressed.current;
    if (!start || start.id !== event.pointerId) return;
    if (event.type === 'pointerup') move(event);
    const velocity = event.type === 'pointerup' && start.distance >= 8 && !reduced
      ? freeReleaseVelocity(start.samples) : { vx: 0, vy: 0 };
    camera.current = { ...camera.current, ...velocity, at: clock.current, mode: 'coast' };
    if (start.distance < 8 && event.type === 'pointerup') {
      // Pointer capture retargets the release, so identify the printed cell
      // beneath it instead of treating a pan as a click.
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<SVGGElement>('[data-free-symbol]');
      if (target?.dataset.freeSymbol) play(target.dataset.freeSymbol);
    }
    pressed.current = null;
    event.currentTarget.dataset.dragging = 'false';
    paint(clock.current);
  };

  return <section ref={host} className="edition-free" aria-label="An endless paper slowly drifts downward. Drag to explore with momentum; tap a symbol to play."
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} data-cells={cells.length}>
    <svg className="free-field" viewBox={`0 0 ${width} ${height}`}>
      <g ref={world} style={{ willChange: 'transform' }}>{cells.map((cell, i) => {
        const clip = `free-clip-${cell.id.replaceAll('-', 'n').replaceAll(':', '_')}`;
        return <g key={cell.id} transform={`translate(${cell.x} ${cell.y})`}
          className={`free-cell ${cell.symbol ? 'free-symbol' : 'free-word'}`}
          data-free-symbol={cell.symbol ? cell.id : undefined} data-rest-form={cell.openAtRest ? 'brackets' : 'hexagon'} role={cell.symbol ? 'button' : undefined}
          tabIndex={cell.symbol ? 0 : undefined} aria-label={cell.symbol ? `Play ${FREE_GLYPHS[cell.glyph]}` : undefined}
          onKeyDown={cell.symbol ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); play(cell.id); } } : undefined}
          ref={group => {
            if (group) nodes.current.set(cell.id, { group, contour: group.querySelector('defs path'), clip: group.querySelector('clipPath rect') });
            else nodes.current.delete(cell.id);
          }}>
          {cell.symbol ? <>
            <defs><path id={`${clip}-path`} d={resting[i].path} /><clipPath id={clip}><rect x="0" y="-40" width="0" height="80" /></clipPath></defs>
            <rect className="free-hit" x="-140" y="-40" width="280" height="80" fill="transparent" />
            <g transform={`scale(${FREE_SCALE})`} fill="none" stroke="currentColor" strokeWidth={2.1 / FREE_SCALE} strokeLinecap="round" strokeLinejoin="round">
              <use href={`#${clip}-path`} /><use href={`#${clip}-path`} transform="rotate(180)" />
            </g>
            <g clipPath={`url(#${clip})`}><text className="free-glyph" textAnchor="middle" dominantBaseline="central">{FREE_GLYPHS[cell.glyph]}</text></g>
          </> : <text textAnchor="middle" dominantBaseline="central">{cell.word}</text>}
        </g>;
      })}</g>
    </svg>
  </section>;
}
