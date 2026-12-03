import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { random } from './content';
import { makeInlineMotion } from './motion';
import { useArtClock } from './useArtClock';
import './posters.css';

const TAU = Math.PI * 2;
const PERIOD = 10400;
const HOLD = 1350;
const COLORS = ['#d7f44d', '#a8d7e3', '#f8744c', '#d2a0d4', '#eee9d9'];
const RINGS = [
  ['coffee / daydreams', 'a little closer', '☕️'],
  ['nowhere to be', 'somewhere with you', '🌷'],
  ['ordinary magic', 'take the long way home', '✨'],
  ['the space between', 'one thing leads to another', '🪄'],
  ['music for the moon', 'out of the ordinary', '🌙'],
  ['a pocket full of stars', 'no particular direction', '🦋'],
  ['a different point of view', 'everything comes around', '🍒'],
  ['keep a little room for wonder', 'round and round we go', '🌊'],
];

/** Bend both halves of the accepted contour onto one polar surface. The same
 * projection applies while closed, throwing, settling and returning. */
function polarPath(points: number[][], radius: number, scale: number, opposite = false) {
  const sign = opposite ? -1 : 1;
  return points.map(([a, b], i) => {
    const theta = a * scale * sign / radius;
    const r = radius + b * scale * sign;
    return `${i ? 'L' : 'M'}${(r * Math.sin(theta)).toFixed(2)} ${(-r * Math.cos(theta)).toFixed(2)}`;
  }).join('');
}

export function Orbit({ active, paused, reduced, seek, initialTime, capture, onPause, reviewing, onSeek }: {
  active: boolean; paused: boolean; reduced: boolean; seek: number; initialTime: number;
  capture: boolean; onPause: () => void; reviewing: boolean; onSeek: (time: number) => void;
}) {
  const rings = useRef(new Map<number, HTMLDivElement>());
  const stage = useRef<HTMLElement>(null);
  const canvases = useRef(new Map<number, HTMLCanvasElement>());
  const backdrop = useRef<HTMLCanvasElement>(null);
  const symbols = useRef(new Map<number, SVGGElement>());
  const forced = useRef(new Map<number, number>());
  const lastTime = useRef(initialTime);
  const [ink, setInk] = useState(false);
  const motion = useMemo(() => makeInlineMotion(34), []);
  const cache = useMemo(() => {
    const duration = motion.sampler.openDuration + HOLD + motion.sampler.closeDuration;
    const times = [-1, ...Array.from({ length: Math.ceil(duration / (1000 / 60)) + 1 }, (_, i) => i * 1000 / 60)];
    return times.map(age => {
      const frame = motion.frame(age, HOLD);
      const coords = [...frame.path.matchAll(/[MLQ]([^MLQ]+)/g)].map(match => {
        const values = match[1].trim().split(/\s+/).map(Number);
        return values.slice(-2);
      });
      const points = coords.filter((_, i) => i % 2 === 0 || i === coords.length - 1);
      return { active: frame.active, reveal: frame.reveal,
        paths: RINGS.map((_, i) => [polarPath(points, 145 + i * 54, motion.scale), polarPath(points, 145 + i * 54, motion.scale, true)]) };
    });
  }, [motion]);
  const accents = useMemo(() => {
    const next = random(731);
    return Array.from({ length: 76 }, (_, id) => ({
      id, radius: 127 + Math.floor(next() * 25) * 18,
      angle: next() * 360, width: 3 + next() * 7, height: 6 + next() * 11,
      color: COLORS[Math.floor(next() * COLORS.length)],
    }));
  }, []);

  useLayoutEffect(() => {
    if (!active) return;
    let live = true;
    const draw = () => {
      if (!live) return;
      const ratio = Math.min(1.5, devicePixelRatio || 1);
      const color = ink ? '#252a20' : '#eeeee4';
      const grid = backdrop.current!;
      grid.width = grid.height = 1000 * ratio;
      const ctx = grid.getContext('2d')!;
      ctx.scale(ratio, ratio); ctx.translate(500, 500);
      ctx.strokeStyle = ink ? '#b7bda9' : '#363b30'; ctx.lineWidth = .65;
      ctx.beginPath();
      for (let r = 109; r < 760; r += 18) { ctx.moveTo(r, 0); ctx.arc(0, 0, r, 0, TAU); }
      for (let i = 0; i < 132; i++) {
        const a = i * TAU / 132;
        ctx.moveTo(105 * Math.sin(a), -105 * Math.cos(a)); ctx.lineTo(760 * Math.sin(a), -760 * Math.cos(a));
      }
      ctx.stroke();
      accents.forEach(item => {
        ctx.save(); ctx.rotate(item.angle * Math.PI / 180); ctx.fillStyle = item.color;
        ctx.fillRect(-item.width / 2, -item.radius - item.height / 2, item.width, item.height); ctx.restore();
      });
      RINGS.forEach(([first, second], index) => {
        const r = 145 + index * 54;
        const canvas = canvases.current.get(index)!;
        canvas.width = canvas.height = 1000 * ratio;
        const context = canvas.getContext('2d')!;
        context.scale(ratio, ratio); context.translate(500, 500);
        context.fillStyle = color; context.font = '300 13.2px "Weekday Mono", monospace';
        context.textAlign = 'center'; context.textBaseline = 'middle';
        const unit = `${first}   /   ${second}   /   `;
        const repeats = Math.max(1, Math.round((TAU * r - 130) / context.measureText(unit).width));
        const text = unit.repeat(repeats).trim();
        const letters = [...text];
        const widths = letters.map(letter => context.measureText(letter).width);
        const natural = widths.reduce((a, b) => a + b, 0);
        const tracking = (TAU * r - 130 - natural) / Math.max(1, letters.length - 1);
        let travel = 65;
        letters.forEach((letter, i) => {
          const a = (travel + widths[i] / 2) / r;
          context.save(); context.rotate(a); context.fillText(letter, 0, -r); context.restore();
          travel += widths[i] + tracking;
        });
      });
    };
    draw(); void document.fonts.load('300 13px "Weekday Mono"').then(draw);
    return () => { live = false; };
  }, [active, ink, accents]);

  const paint = (time: number) => {
    lastTime.current = time;
    RINGS.forEach((_, index) => {
      const rotation = (index % 2 ? -1 : 1) * (time / (190 + index * 37)) + index * 37;
      const layer = rings.current.get(index);
      if (layer) layer.style.transform = `rotate(${rotation}deg)`;
      const node = symbols.current.get(index);
      if (!node) return;
      const offset = (index * 1430 + 500) % PERIOD;
      const age = forced.current.has(index) ? time - forced.current.get(index)!
        : time >= offset ? (time - offset) % PERIOD : -1;
      const frameIndex = age < 0 || age > motion.sampler.openDuration + HOLD + motion.sampler.closeDuration ? 0
        : Math.min(cache.length - 1, 1 + Math.round((reduced ? motion.sampler.openDuration : age) / (1000 / 60)));
      if (node.dataset.frame === String(frameIndex)) return;
      const frame = cache[frameIndex];
      const paths = node.querySelectorAll('path');
      paths[0].setAttribute('d', frame.paths[index][0]);
      paths[1].setAttribute('d', frame.paths[index][1]);
      node.querySelector('text')!.setAttribute('opacity', String(frame.reveal));
      node.dataset.active = String(frame.active);
      node.dataset.frame = String(frameIndex);
      if (forced.current.has(index) && age > motion.sampler.openDuration + HOLD + motion.sampler.closeDuration) forced.current.delete(index);
    });
  };
  useArtClock({ active, paused, reduced, seek, initialTime, paint, stats: stage });
  const reveal = (index: number) => {
    forced.current.set(index, lastTime.current);
    // A reduced-motion or paused view still responds, without starting an orbit.
    if (paused || reduced) {
      forced.current.set(index, lastTime.current - motion.sampler.openDuration);
      paint(lastTime.current);
    }
  };

  return <section ref={stage} id="orbit-panel" role="tabpanel" aria-labelledby="orbit-tab" className={`orbit-panel${ink ? ' orbit-paper' : ''}`} hidden={!active}>
    <div className="orbit-art">
      <div className="orbit-world" role="group" aria-label="In orbit. Circular typography and hexagons unfolding into curved brackets.">
        <canvas ref={backdrop} className="orbit-backdrop" aria-hidden="true" />
        {RINGS.map(([first, , emoji], index) => {
          const radius = 145 + index * 54;
          return <div key={index} className="orbit-ring-layer" ref={node => { if (node) rings.current.set(index, node); else rings.current.delete(index); }}>
            <canvas ref={node => { if (node) canvases.current.set(index, node); else canvases.current.delete(index); }} aria-hidden="true" />
            <svg viewBox="-500 -500 1000 1000">
            <g ref={node => { if (node) symbols.current.set(index, node); else symbols.current.delete(index); }}
              className="orbit-symbol" style={{ color: COLORS[index % COLORS.length] }}>
              <path fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
              <path fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
              <text x="0" y={-radius} dominantBaseline="central" textAnchor="middle" fontSize="25" fontFamily="Apple Color Emoji, sans-serif" opacity="0" aria-hidden="true">{emoji}</text>
              <circle cx="0" cy={-radius} r="25" fill="transparent" className="orbit-touch" role="button" tabIndex={active ? 0 : -1} aria-label={`Unfold orbit ${index + 1}: ${first}`} onClick={() => reveal(index)} onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); reveal(index); }
              }} />
            </g>
            </svg>
          </div>;
        })}
      <svg className="orbit-front" viewBox="-500 -500 1000 1000" aria-hidden="true">
        <circle r="99" className="orbit-hole" />
        <g className="orbit-wordmark" aria-hidden="true">
          <path d="M-460 -46H436V49H-460Z" className="orbit-knockout" />
          <text x="-444" y="34">in <tspan className="orbit-word-italic">orbit.</tspan></text>
          <path d="M203 1h180m-15-9 15 9-15 9" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </g>
      </svg>
      </div>
    </div>
    {!capture && <footer className="poster-controls orbit-controls">
      <button onClick={() => { RINGS.forEach((_, i) => forced.current.set(i, lastTime.current + (paused || reduced ? -motion.sampler.openDuration : i * 90))); paint(lastTime.current); }} aria-label="Unfold all orbits">Unfold <span>↗</span></button>
      <div><button aria-pressed={ink} onClick={() => setInk(value => !value)}>{ink ? 'Dark' : 'Paper'} <span>◐</span></button><button onClick={onPause} aria-label={paused ? 'Play animation' : 'Pause animation'}>{paused ? '▷' : 'Ⅱ'}</button></div>
    </footer>}
    {reviewing && <div className="review-transport"><input aria-label="Exact orbit time" type="number" min="0" max="30000" value={seek} onChange={event => onSeek(Number(event.target.value))} /><output>{seek} ms</output></div>}
  </section>;
}
