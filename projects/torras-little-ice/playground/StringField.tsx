import { forwardRef, useEffect, useImperativeHandle, useRef, type MouseEvent, type PointerEvent } from 'react';
import { StringMotion, stringProfile, type StringFrame } from './stringMotion';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const samples = 97;

type HeldPointer = {
  id: number;
  at: number;
  startY: number;
  pull: number;
  speed: number;
  lastY: number;
  lastAt: number;
};

export type StringFieldHandle = { paint: (frame: StringFrame) => void };

export const StringField = forwardRef<StringFieldHandle, { playing: boolean; label: string }>(function StringField({ playing, label }, ref) {
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const touch = useRef<SVGCircleElement>(null);
  const frameState = useRef<StringFrame>({ width: 640, height: 400, phase: 'rest', span: 20, strain: 0, reduced: false });
  const previousPhase = useRef<StringFrame['phase'] | null>(null);
  const motion = useRef(new StringMotion());
  const pointer = useRef<HeldPointer | null>(null);
  const lastPointerRelease = useRef(Number.NEGATIVE_INFINITY);
  const animation = useRef(0);
  const previousTime = useRef(0);

  const draw = () => {
    const frame = frameState.current;
    const held = pointer.current;
    const span = Math.max(8, frame.span);
    const left = (frame.width - span) / 2;
    const centerY = frame.height / 2;
    const strain = clamp(frame.strain, 0, 1);
    const vibrationScale = clamp(span / 105, .22, 1);
    const d = Array.from({ length: samples }, (_, index) => {
      const at = index / (samples - 1);
      const heldShape = held ? stringProfile(held.at, at) * held.pull : 0;
      const y = centerY + vibrationScale * (motion.current.sample(at) + heldShape);
      return `${index === 0 ? 'M' : 'L'}${(left + span * at).toFixed(2)} ${y.toFixed(2)}`;
    }).join(' ');
    svg.current?.setAttribute('viewBox', `0 0 ${frame.width} ${frame.height}`);
    line.current?.setAttribute('d', d);
    line.current?.setAttribute('stroke-width', String(1.25 + .12 * Math.sin(Math.PI * strain)));
    if (held) {
      touch.current?.setAttribute('cx', String(left + span * held.at));
      touch.current?.setAttribute('cy', String(centerY + vibrationScale * (motion.current.sample(held.at) + held.pull)));
      touch.current?.setAttribute('opacity', '1');
    } else touch.current?.setAttribute('opacity', '0');
  };

  const stop = () => {
    if (animation.current) cancelAnimationFrame(animation.current);
    animation.current = 0;
    previousTime.current = 0;
  };

  const tick = (now: number) => {
    const previous = previousTime.current || now;
    const seconds = Math.min(.04, Math.max(0, now - previous) / 1000);
    previousTime.current = now;
    motion.current.advance(seconds, frameState.current.span);
    draw();
    if (motion.current.active || pointer.current) animation.current = requestAnimationFrame(tick);
    else stop();
  };

  const animate = () => {
    if (frameState.current.reduced || animation.current) return;
    previousTime.current = 0;
    animation.current = requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    paint(frame) {
      if (frame.phase === 'opening' && previousPhase.current !== 'opening' && !frame.reduced) motion.current.pluck(.5, -260);
      frameState.current = frame;
      previousPhase.current = frame.phase;
      draw();
      if (motion.current.active && !frame.reduced) animate();
    },
  }), []);

  useEffect(() => () => stop(), []);

  const positionAt = (event: PointerEvent<HTMLButtonElement>) => {
    const frame = frameState.current;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) * frame.width / Math.max(1, rect.width);
    const left = (frame.width - frame.span) / 2;
    return clamp((x - left) / Math.max(1, frame.span), .035, .965);
  };

  const begin = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || pointer.current) return;
    const at = positionAt(event);
    pointer.current = { id: event.pointerId, at, startY: event.clientY, pull: 0, speed: 0, lastY: event.clientY, lastAt: event.timeStamp };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* The hit area still receives an ordinary tap. */ }
    draw();
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const held = pointer.current;
    if (!held || held.id !== event.pointerId) return;
    const elapsed = Math.max(1, event.timeStamp - held.lastAt);
    const instant = clamp((event.clientY - held.lastY) * 1000 / elapsed, -1600, 1600);
    held.speed = held.speed * .42 + instant * .58;
    held.lastAt = event.timeStamp;
    held.lastY = event.clientY;
    held.at = positionAt(event);
    held.pull = clamp(event.clientY - held.startY, -68, 68);
    draw();
    if (Math.abs(held.pull) > .1 && !frameState.current.reduced) animate();
  };

  const end = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const held = pointer.current;
    if (!held || held.id !== event.pointerId) return;
    pointer.current = null;
    const handled = !cancelled || Math.abs(held.pull) > .5;
    if (handled) lastPointerRelease.current = event.timeStamp;
    if (frameState.current.reduced) motion.current.clear();
    else if (!cancelled && Math.abs(held.pull) < 4) motion.current.pluck(held.at, held.speed < -20 ? held.speed * .55 : -190);
    else if (!cancelled) motion.current.release(held.at, held.pull, event.timeStamp - held.lastAt < 90 ? held.speed : 0);
    else if (Math.abs(held.pull) > .5) motion.current.release(held.at, held.pull);
    draw();
    animate();
  };

  const keyboardPluck = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail !== 0 && event.timeStamp - lastPointerRelease.current < 250) return;
    if (frameState.current.reduced) return;
    motion.current.pluck(.5, -190);
    animate();
  };

  return <div className="string-field">
    <div className="string-measure" data-measure aria-hidden="true" />
    <svg ref={svg} className="string-art" aria-hidden="true" preserveAspectRatio="none"
      viewBox={`0 0 ${frameState.current.width} ${frameState.current.height}`}>
      <path className="string-line" ref={line} />
      <circle className="string-touch" ref={touch} r="3" opacity="0" />
    </svg>
    <button type="button" className="string-hit" aria-label={label} title={label} disabled={!playing}
      onPointerDown={begin} onPointerMove={move} onPointerUp={event => end(event)}
      onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}
      onClick={keyboardPluck} />
  </div>;
});
