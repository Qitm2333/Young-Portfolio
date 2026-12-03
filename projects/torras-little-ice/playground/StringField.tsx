import { forwardRef, useEffect, useImperativeHandle, useRef, type MouseEvent, type PointerEvent } from 'react';
import type { StringFrame } from './stringMotion';
import { StringWorld, type StringRelease } from './stringWorld';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const samples = 97;
type HeldPointer = { id: number; at: number; startY: number; pull: number; speed: number; lastY: number; lastAt: number };
export type StringFieldHandle = {
  paint: (frame: StringFrame) => void;
  prepareClose: (ready: (release: StringRelease) => void) => boolean;
};

export const StringField = forwardRef<StringFieldHandle, {
  playing: boolean; label: string; dropLabel: string; hint: string; onPull: (offset: number) => void;
}>(function StringField({ playing, label, dropLabel, hint, onPull }, ref) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const touch = useRef<SVGCircleElement>(null);
  const cargo = useRef<SVGGElement>(null);
  const blockNodes = useRef(new Map<number, SVGRectElement>());
  const frameState = useRef<StringFrame>({ width: 640, height: 400, phase: 'rest', span: 20, strain: 0, reduced: false });
  const previousPhase = useRef<StringFrame['phase'] | null>(null);
  const world = useRef(new StringWorld());
  const pointer = useRef<HeldPointer | null>(null);
  const lastPointerRelease = useRef(Number.NEGATIVE_INFINITY);
  const animation = useRef(0);
  const previousTime = useRef(0);
  const closeReady = useRef<((release: StringRelease) => void) | null>(null);

  const draw = () => {
    const frame = frameState.current, scene = world.current;
    const held = pointer.current;
    const span = Math.max(8, frame.span), left = (frame.width - span) / 2;
    const centerY = frame.height / 2;
    const d = Array.from({ length: samples }, (_, index) => {
      const at = index / (samples - 1);
      return `${index === 0 ? 'M' : 'L'}${(left + span * at).toFixed(2)} ${(centerY + scene.displacement(at)).toFixed(2)}`;
    }).join(' ');
    root.current?.setAttribute('data-clear', scene.stage);
    root.current?.setAttribute('data-cargo', String(scene.blocks.length));
    svg.current?.setAttribute('viewBox', `0 0 ${frame.width} ${frame.height}`);
    line.current?.setAttribute('d', d);
    if (held) {
      touch.current?.setAttribute('cx', String(left + span * held.at));
      touch.current?.setAttribute('cy', String(centerY + scene.displacement(held.at)));
      touch.current?.setAttribute('opacity', '1');
    } else touch.current?.setAttribute('opacity', '0');
    const live = new Set<number>();
    for (const block of scene.blocks) {
      live.add(block.id);
      let node = blockNodes.current.get(block.id);
      if (!node) {
        node = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        node.setAttribute('class', 'string-block');
        node.setAttribute('data-block', String(block.id));
        node.setAttribute('x', String(-block.width / 2)); node.setAttribute('y', String(-block.height / 2));
        node.setAttribute('width', String(block.width)); node.setAttribute('height', String(block.height));
        node.setAttribute('rx', String(Math.min(7, block.height * .26))); node.setAttribute('fill', block.color);
        cargo.current?.appendChild(node);
        blockNodes.current.set(block.id, node);
      }
      node.setAttribute('transform', `translate(${block.x.toFixed(3)} ${block.y.toFixed(3)}) rotate(${(block.angle * 180 / Math.PI).toFixed(3)})`);
    }
    for (const [id, node] of blockNodes.current) if (!live.has(id)) { node.remove(); blockNodes.current.delete(id); }
  };

  const stop = () => {
    if (animation.current) cancelAnimationFrame(animation.current);
    animation.current = 0; previousTime.current = 0;
  };
  const tick = (now: number) => {
    const seconds = Math.min(.04, Math.max(0, now - (previousTime.current || now)) / 1000);
    previousTime.current = now;
    const scene = world.current;
    if (scene.stage === 'loading' || scene.stage === 'launching') onPull(scene.advanceDrive(seconds));
    const release = scene.takeClearRelease();
    if (release) {
      const ready = closeReady.current; closeReady.current = null;
      ready?.(release);
    }
    scene.advance(seconds, frameState.current.phase === 'open' || frameState.current.phase === 'opening' || scene.stage === 'returning', frameState.current.phase === 'closing');
    draw();
    if (scene.active || pointer.current) animation.current = requestAnimationFrame(tick);
    else stop();
  };
  const animate = () => {
    if (frameState.current.reduced || animation.current) return;
    previousTime.current = 0;
    animation.current = requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    paint(frame) {
      const scene = world.current;
      if (frame.phase === 'opening' && previousPhase.current !== 'opening' && !frame.reduced) scene.motion.pluck(.5, -260);
      if (frame.phase === 'rest' && previousPhase.current !== 'rest') scene.finishClear();
      frameState.current = frame; previousPhase.current = frame.phase;
      scene.setGeometry(frame);
      draw();
      if (scene.active && !frame.reduced) animate();
    },
    prepareClose(ready) {
      if (world.current.clearing) return true;
      if (frameState.current.reduced) { world.current.blocks.length = 0; draw(); return false; }
      if (!world.current.beginClear()) return false;
      pointer.current = null;
      closeReady.current = ready;
      animate();
      return true;
    },
  }), []);

  useEffect(() => () => { closeReady.current = null; stop(); }, []);

  const coordinates = (event: { clientX: number; clientY: number }) => {
    const frame = frameState.current;
    const rect = svg.current?.getBoundingClientRect();
    return rect ? { x: (event.clientX - rect.left) * frame.width / Math.max(1, rect.width), y: (event.clientY - rect.top) * frame.height / Math.max(1, rect.height) }
      : { x: frame.width / 2, y: frame.height / 2 };
  };
  const positionAt = (event: PointerEvent<HTMLButtonElement>) => {
    const { x } = coordinates(event), frame = frameState.current;
    return clamp((x - (frame.width - frame.span) / 2) / Math.max(1, frame.span), .035, .965);
  };
  const begin = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || pointer.current || world.current.clearing) return;
    const y = coordinates(event).y;
    pointer.current = { id: event.pointerId, at: positionAt(event), startY: y, pull: 0, speed: 0, lastY: y, lastAt: event.timeStamp };
    world.current.held = pointer.current;
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Tapping still works without capture. */ }
    draw();
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const held = pointer.current;
    if (!held || held.id !== event.pointerId) return;
    const y = coordinates(event).y;
    const elapsed = Math.max(1, event.timeStamp - held.lastAt);
    const instant = clamp((y - held.lastY) * 1000 / elapsed, -1600, 1600);
    held.speed = held.speed * .42 + instant * .58;
    held.lastAt = event.timeStamp; held.lastY = y;
    held.at = positionAt(event); held.pull = clamp(y - held.startY, -85, 85);
    draw(); animate();
  };
  const end = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const held = pointer.current;
    if (!held || held.id !== event.pointerId) return;
    pointer.current = null; world.current.held = null;
    if (!cancelled || Math.abs(held.pull) > .5) lastPointerRelease.current = event.timeStamp;
    const motion = world.current.motion;
    if (frameState.current.reduced) motion.clear();
    else if (!cancelled && Math.abs(held.pull) < 4) motion.pluck(held.at, held.speed < -20 ? held.speed * .55 : -190);
    else if (!cancelled) motion.release(held.at, held.pull, event.timeStamp - held.lastAt < 90 ? held.speed : 0);
    else if (Math.abs(held.pull) > .5) motion.release(held.at, held.pull);
    draw(); animate();
  };
  const keyboardPluck = (event: MouseEvent<HTMLButtonElement>) => {
    if (world.current.clearing || frameState.current.reduced || (event.detail !== 0 && event.timeStamp - lastPointerRelease.current < 250)) return;
    world.current.motion.pluck(.5, -190); animate();
  };
  const drop = (event: MouseEvent<HTMLButtonElement>) => {
    const frame = frameState.current;
    const point = event.detail ? coordinates(event) : { x: frame.width / 2, y: frame.height / 2 - 110 };
    if (!world.current.spawn(point.x, point.y)) return;
    if (frame.reduced) {
      const block = world.current.blocks.at(-1)!;
      block.y = frame.height / 2 - block.height / 2; block.vx = block.vy = block.spin = 0; block.angle = 0;
    }
    draw(); animate();
  };

  return <div className="string-field" ref={root}>
    <div className="string-measure" data-measure aria-hidden="true" />
    <svg ref={svg} className="string-art" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 640 400">
      <path className="string-line" ref={line} />
      <g ref={cargo} />
      <circle className="string-touch" ref={touch} r="3" opacity="0" />
    </svg>
    <button type="button" className="string-hit" aria-label={label} title={label} disabled={!playing}
      onPointerDown={begin} onPointerMove={move} onPointerUp={event => end(event)}
      onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)} onClick={keyboardPluck} />
    <button type="button" className="string-drop-hit" aria-label={dropLabel} title={dropLabel} disabled={!playing} onClick={drop} />
    {playing && <span className="string-hint" aria-hidden="true">{hint}</span>}
  </div>;
});
