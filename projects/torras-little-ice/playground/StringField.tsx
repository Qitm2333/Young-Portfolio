import { useEffect, useRef, type PointerEvent } from 'react';

const width = 320, height = 124, baseline = height / 2;
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
const note = 'M3 62H317';

export function StringField({ playing, label }: { playing: boolean; label: string }) {
  const line = useRef<SVGPathElement>(null);
  const touch = useRef<SVGCircleElement>(null);
  const pointer = useRef<{ id: number; at: number; pull: number } | null>(null);
  const frame = useRef(0);

  const draw = (sample: (s: number) => number) => {
    const path = Array.from({ length: 61 }, (_, i) => `${i === 0 ? 'M' : 'L'}${(3 + 314 * i / 60).toFixed(2)} ${(baseline + sample(i / 60)).toFixed(2)}`).join(' ');
    line.current?.setAttribute('d', path);
  };

  const reset = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    pointer.current = null;
    line.current?.setAttribute('d', note);
    touch.current?.setAttribute('opacity', '0');
  };

  useEffect(() => {
    if (!playing) reset();
    return reset;
  }, [playing]);

  const pluck = (at: number, amount: number) => {
    cancelAnimationFrame(frame.current);
    touch.current?.setAttribute('opacity', '0');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(amount) < .5) { reset(); return; }
    // A tapered mix of harmonics starts at the held shape, then loses the higher frequencies first.
    const harmonics = Array.from({ length: 14 }, (_, i) => {
      const n = i + 1;
      return { n, gain: 2 * amount * Math.sin(n * Math.PI * at) / ((n * Math.PI) ** 2 * at * (1 - at)) };
    });
    const start = performance.now();
    const ring = (now: number) => {
      const t = (now - start) / 1000;
      if (t >= 1.6) { reset(); return; }
      const weights = harmonics.map(({ n, gain }) => gain * Math.cos(t * 20 * n) * Math.exp(-t * (3.2 + n * .32)));
      draw(s => weights.reduce((sum, weight, i) => sum + weight * Math.sin((i + 1) * Math.PI * s), 0));
      frame.current = requestAnimationFrame(ring);
    };
    frame.current = requestAnimationFrame(ring);
  };

  const hold = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = clamp(((event.clientX - box.left) * width / box.width - 3) / 314, .07, .93);
    const pull = clamp((event.clientY - box.top) * height / box.height - baseline, -48, 48);
    pointer.current = { id: event.pointerId, at, pull };
    draw(s => pull * (s <= at ? s / at : (1 - s) / (1 - at)));
    touch.current?.setAttribute('cx', String(3 + 314 * at));
    touch.current?.setAttribute('cy', String(baseline + pull));
    touch.current?.setAttribute('opacity', '1');
  };

  return <div className="effects string-field" data-measure>
    <button type="button" className="string-hit" aria-label={label} title={label} disabled={!playing}
      onPointerDown={event => {
        if (event.button !== 0 || pointer.current) return;
        cancelAnimationFrame(frame.current);
        event.currentTarget.setPointerCapture(event.pointerId);
        hold(event);
      }}
      onPointerMove={event => { if (pointer.current?.id === event.pointerId) hold(event); }}
      onPointerUp={event => {
        const held = pointer.current;
        if (held?.id !== event.pointerId) return;
        pointer.current = null;
        pluck(held.at, Math.abs(held.pull) < 5 ? -24 : held.pull);
      }}
      onPointerCancel={reset} onLostPointerCapture={() => { if (pointer.current) reset(); }}
      onClick={event => { if (!event.detail) pluck(.42, -34); }}>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <path className="string-line" ref={line} d={note} />
        <circle cx="3" cy={baseline} r="2.5" /><circle cx="317" cy={baseline} r="2.5" />
        <circle ref={touch} r="4" opacity="0" />
      </svg>
    </button>
  </div>;
}
