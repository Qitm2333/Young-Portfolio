import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { FREE_CELL_WIDTH, FREE_CONTENT_PADDING, FREE_CONTENT_WIDTHS, FREE_GLYPHS, FREE_SCALE, createFreeLayout, freeAutoAge, freeCells, freeWindow } from './freeCanvas';
import { createFreeCamera, freeCameraAt, freeReleaseVelocity, type FreeDragSample } from './freeCamera';
import { ColumnSideCopy, createColumnCopy } from './ColumnSurround';

const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;
const rest = probe.frame('open', 0);
const set = (node: Element, key: string, value: string) => { if (node.getAttribute(key) !== value) node.setAttribute(key, value); };
type CellNodes = { contour: SVGPathElement | null; clip: SVGRectElement | null; group: SVGGElement;
  left: SVGGElement | null; right: SVGGElement | null; paperClip: SVGRectElement | null };

/** A drifting reading field. Every mark and its running copy share one pose. */
export function FreeEdition({ width, height, paused, reduced, seek, copySeed = 17, randomText = true, randomEmoji = true }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number;
  copySeed?: number; randomText?: boolean; randomEmoji?: boolean;
}) {
  const host = useRef<HTMLElement>(null);
  const world = useRef<SVGGElement>(null);
  const nodes = useRef(new Map<string, CellNodes>());
  const camera = useRef(createFreeCamera(seek));
  const pressed = useRef<{ id: number; x: number; y: number; panX: number; panY: number; distance: number; samples: FreeDragSample[] } | null>(null);
  const triggers = useRef(new Map<string, number>());
  const [metrics, setMetrics] = useState<number[]>([...FREE_CONTENT_WIDTHS]);
  const scores = useMemo(() => metrics.map(contentWidth => {
    const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2',
      spread: Math.max(1, ((contentWidth / 2 + FREE_CONTENT_PADDING) / FREE_SCALE - offset) / slope),
      openingDuration: 720, closingDuration: 600, returnSpeedLimit: 1600 });
    return { sampler, opened: sampler.frame('open', sampler.openDuration) };
  }), [metrics]);
  useLayoutEffect(() => {
    triggers.current.clear();
    camera.current = createFreeCamera(reduced ? 0 : seek);
    pressed.current = null;
  }, [seek, reduced, copySeed]);
  const [window, setWindow] = useState(() => freeWindow(0, 0, width, height));
  const windowRef = useRef(window);
  windowRef.current = window;
  const cells = useMemo(() => freeCells(window, copySeed).map(cell => ({ ...cell,
    halfWidth: cell.symbol && cell.openAtRest ? (REST_HEX_EXTENTS.halfWidth + scores[cell.glyph].opened.extension) * FREE_SCALE : cell.halfWidth,
  })), [window, copySeed, scores]);
  const copies = useMemo(() => new Map(cells.map(cell => [cell.copySeed,
    createColumnCopy({ seed: cell.copySeed, randomText, randomEmoji })])), [cells, randomText, randomEmoji]);
  const layout = useMemo(() => createFreeLayout(cells), [cells]);
  useLayoutEffect(() => {
    const next = [...metrics];
    cells.forEach(cell => {
      const text = nodes.current.get(cell.id)?.group.querySelector<SVGTextElement>('.free-glyph');
      if (cell.symbol && text) next[cell.glyph] = text.getComputedTextLength();
    });
    if (next.some((value, i) => Math.abs(value - metrics[i]) > .05)) setMetrics(next);
  }, [cells]);

  const paint = (time: number) => {
    const cameraPose = freeCameraAt(camera.current, reduced ? camera.current.at : time);
    const { x, y } = cameraPose;
    if (world.current) world.current.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    const next = freeWindow(x, y, width, height);
    if (next.column !== windowRef.current.column || next.row !== windowRef.current.row) {
      windowRef.current = next; setWindow(next);
    }
    if (host.current) {
      host.current.dataset.time = time.toFixed(2);
      host.current.dataset.camera = `${x.toFixed(2)},${y.toFixed(2)}`;
      host.current.dataset.cameraVelocity = `${cameraPose.vx.toFixed(2)},${cameraPose.vy.toFixed(2)}`;
      host.current.dataset.cameraMode = camera.current.mode;
    }
    const widths = cells.map(cell => cell.halfWidth);
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const node = nodes.current.get(cell.id);
      if (!node) continue;
      let edge = cell.halfWidth + 24;
      if (cell.symbol) {
        const { sampler, opened } = scores[cell.glyph];
        const manualAt = triggers.current.get(cell.id);
        const age = manualAt === undefined ? freeAutoAge(cell, time) : time - manualAt;
        // An open mark closes and grows back. A closed one opens, rests and
        // closes. Both use the original M-2 contour, without extra stretching.
        const closeAt = sampler.openDuration + cell.hold;
        const endAt = cell.openAtRest ? sampler.closeDuration + sampler.openDuration : closeAt + sampler.closeDuration;
        const ended = age >= endAt;
        let pose = cell.openAtRest ? opened : rest;
        let phase = 'rest';
        if (!reduced && !ended) {
          if (cell.openAtRest) {
            const closing = age < sampler.closeDuration;
            pose = sampler.frame(closing ? 'close' : 'open', closing ? age : age - sampler.closeDuration);
            phase = closing ? 'closing' : 'opening';
          } else {
            const closing = age >= closeAt;
            pose = closing ? sampler.frame('close', age - closeAt)
              : age < sampler.openDuration ? sampler.frame('open', age) : opened;
            phase = closing ? 'closing' : age < sampler.openDuration ? 'opening' : 'hold';
          }
        }
        if (manualAt !== undefined && ended && freeAutoAge(cell, time) >= endAt) triggers.current.delete(cell.id);
        set(node.contour!, 'd', pose.path);
        const room = Math.max(0, pose.innerEdge * FREE_SCALE * 2 - 8);
        set(node.clip!, 'x', String(-room / 2)); set(node.clip!, 'width', String(room));
        widths[i] = (REST_HEX_EXTENTS.halfWidth + pose.extension) * FREE_SCALE;
        edge = widths[i] + 24;
        node.group.dataset.phase = phase;
        node.group.dataset.form = pose.openness === 0 && Math.abs(pose.extension) < .01 ? 'hexagon' : 'brackets';
        node.group.dataset.innerEdge = String(pose.innerEdge * FREE_SCALE);
      }
      if (node.left && node.right) {
        set(node.left, 'transform', `translate(${-edge} 0)`);
        set(node.right, 'transform', `translate(${edge} 0)`);
      }
    }
    const positions = layout(widths);
    cells.forEach((cell, i) => {
      const node = nodes.current.get(cell.id);
      if (!node) return;
      set(node.group, 'transform', `translate(${positions[i].toFixed(3)} ${cell.y.toFixed(3)})`);
      set(node.paperClip!, 'x', String(cell.column * FREE_CELL_WIDTH - positions[i]));
    });
  };
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  useLayoutEffect(() => { paint(clock.current); }, [cells, copies]);
  const play = (id: string) => {
    if (nodes.current.get(id)?.group.dataset.phase !== 'rest') return;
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
      <g ref={world} style={{ willChange: 'transform' }}>{cells.map(cell => {
        const clip = `free-clip-${cell.id.replaceAll('-', 'n').replaceAll(':', '_')}`;
        const initial = cell.openAtRest ? scores[cell.glyph].opened : rest;
        return <g key={cell.id} transform={`translate(${cell.x} ${cell.y})`}
          className={`column-row free-cell ${cell.symbol ? 'free-symbol' : 'free-word'}${cell.italic ? ' free-italic' : ''}`}
          data-free-symbol={cell.symbol ? cell.id : undefined} data-rest-form={cell.openAtRest ? 'brackets' : 'hexagon'} role={cell.symbol ? 'button' : undefined}
          tabIndex={cell.symbol ? 0 : undefined} aria-label={cell.symbol ? `Play ${FREE_GLYPHS[cell.glyph]}` : undefined}
          onKeyDown={cell.symbol ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); play(cell.id); } } : undefined}
          ref={group => {
            if (group) nodes.current.set(cell.id, { group, contour: group.querySelector('defs path'), clip: group.querySelector('.free-content-clip rect'),
              left: group.querySelector('.column-copy-left'), right: group.querySelector('.column-copy-right'), paperClip: group.querySelector('.free-paper-clip rect') });
            else nodes.current.delete(cell.id);
          }}>
          <defs><clipPath id={`${clip}-paper`} className="free-paper-clip"><rect x={cell.column * FREE_CELL_WIDTH - cell.x} y="-44" width={FREE_CELL_WIDTH} height="88" /></clipPath></defs>
          <g clipPath={`url(#${clip}-paper)`}><ColumnSideCopy index={cell.copyIndex} restEdge={cell.halfWidth + 24} copy={copies.get(cell.copySeed)!} /></g>
          {cell.symbol ? <>
            <defs><path id={`${clip}-path`} d={initial.path} /><clipPath id={clip} className="free-content-clip"><rect x="0" y="-40" width="0" height="80" /></clipPath></defs>
            <rect className="free-hit" x={-cell.halfWidth - 20} y="-40" width={cell.halfWidth * 2 + 40} height="80" fill="transparent" />
            <g transform={`scale(${FREE_SCALE})`} fill="none" stroke="currentColor" strokeWidth={2.2 / FREE_SCALE} strokeLinecap="round" strokeLinejoin="round">
              <use href={`#${clip}-path`} /><use href={`#${clip}-path`} transform="rotate(180)" />
            </g>
            <g clipPath={`url(#${clip})`}><text className={`free-glyph${cell.glyph >= 5 ? ' free-emoji' : ''}`} textAnchor="middle" dominantBaseline="central">{FREE_GLYPHS[cell.glyph]}</text></g>
          </> : <text className="free-main-copy" textAnchor="middle" dominantBaseline="central">{cell.word}</text>}
        </g>;
      })}</g>
    </svg>
  </section>;
}
