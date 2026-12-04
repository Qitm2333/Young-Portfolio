import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS } from '../hex-flow/motion';
import { useArtClock } from './useArtClock';
import './posters.css';

const TAU = Math.PI * 2;
const PERIOD = 10400;
const HOLD = 1100;
const FPS = 120;
const TRACKS = [
  { radius: 104, size: 30, content: '✳', emoji: false, words: ['play()', 'repeat()'], phase: -34, direction: 1, speed: .006, delay: 300 },
  { radius: 178, size: 34, content: '☕️', emoji: true, words: ['if (today)', 'else (tomorrow)'], phase: 96, direction: -1, speed: .0048, delay: 1750 },
  { radius: 252, size: 36, content: '↗', emoji: false, words: ['a little daydream', 'go with the flow'], phase: 216, direction: 1, speed: .0038, delay: 3200 },
  { radius: 326, size: 38, content: '☆', emoji: false, words: ['out of the ordinary', 'return feeling'], phase: 38, direction: -1, speed: .0032, delay: 4650 },
  { radius: 400, size: 40, content: '🦋', emoji: true, words: ['again, but different', 'stay curious'], phase: 304, direction: 1, speed: .0028, delay: 6100 },
  { radius: 474, size: 42, content: '♫', emoji: false, words: ['one more turn', 'pause()'], phase: 158, direction: -1, speed: .0024, delay: 7550 },
  { radius: 548, size: 44, content: '🌱', emoji: true, words: ['a work in progress', 'keep going'], phase: 260, direction: 1, speed: .0021, delay: 9000 },
] as const;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

// Integral of a single smooth velocity pulse. Speed and acceleration are zero
// at both ends, with an early peak and a longer coast back to cruising speed.
function turnPulse(age: number, duration: number) {
  const u = clamp(age / duration);
  return { travel: 1 - (1 - u) ** 7 * (1 + 7 * u + 28 * u * u), speed: 252 * u * u * (1 - u) ** 6 / duration };
}

function orbitSweep(age: number, closingAt: number, radius: number) {
  const opening = turnPulse(age, 2400);
  const returning = turnPulse(age - closingAt + 100, 2200);
  const gain = Math.sqrt(178 / radius);
  return { travel: gain * (24 * opening.travel + 18 * returning.travel), speed: gain * (24 * opening.speed + 18 * returning.speed) };
}

function makeTrack(track: typeof TRACKS[number]) {
  const scale = track.size / 145;
  const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
  const inner = probe.frame('open', probe.openDuration, 0).innerEdge;
  const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - inner) / 400;
  const padding = 16;
  const spread = ((track.size + padding * 2) / (2 * scale) - inner + 2) / slope;
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread });
  const closingAt = sampler.openDuration + HOLD;
  const duration = closingAt + sampler.closeDuration;
  const rest = sampler.frame('open', 0);
  const frames = Array.from({ length: Math.ceil(duration * FPS / 1000) + 1 }, (_, index) => {
    const age = index * 1000 / FPS;
    const closing = age >= closingAt;
    const frame = sampler.frame(closing ? 'close' : 'open', closing ? age - closingAt : age);
    const reveal = closing ? 1 - smooth((age - closingAt) / (sampler.closingContact * .62)) : smooth((age - 45) / 260);
    const emphasis = smooth(age / 180) * (1 - smooth((age - duration + 320) / 320));
    // Keep the original M-2 contour in local coordinates. The orbit only moves
    // and rotates its centre; it never bends the hexagon or the open brackets.
    return { path: frame.path, reveal, emphasis };
  });
  return { frames, scale, closingAt, duration, coastUntil: closingAt + 2100, rest: { path: rest.path, reveal: 0, emphasis: 0 } };
}

type Manual = { start: number; angle: number; speed: number; releaseAt: number };

function manualOrbit(time: number, manual: Manual, index: number, closingAt: number) {
  const track = TRACKS[index];
  const age = time - manual.start;
  const sweep = orbitSweep(age, closingAt, track.radius);
  const cruising = track.direction * track.speed;
  const incoming = manual.speed - cruising;
  const decay = Math.exp(-Math.max(0, age) / 380);
  const coast = age < 0 ? age : 380 * (1 - decay);
  return {
    angle: manual.angle + cruising * age + incoming * coast + track.direction * sweep.travel,
    speed: cruising + incoming * decay + track.direction * sweep.speed,
  };
}

export function Orbit({ active, paused, reduced, seek, initialTime, capture, onPause, reviewing, onSeek, initialPaper = false, edition = false }: {
  active: boolean; paused: boolean; reduced: boolean; seek: number; initialTime: number;
  capture: boolean; onPause: () => void; reviewing: boolean; onSeek: (time: number) => void; initialPaper?: boolean; edition?: boolean;
}) {
  const layers = useRef(new Map<number, HTMLDivElement>());
  const stage = useRef<HTMLElement>(null);
  const canvases = useRef(new Map<number, HTMLCanvasElement>());
  const symbols = useRef(new Map<number, SVGGElement>());
  const forced = useRef(new Map<number, Manual>());
  const angles = useRef(new Map<number, number>());
  const speeds = useRef(new Map<number, number>());
  const carried = useRef(new Map<number, number>());
  const lastTime = useRef(initialTime);
  const [paper, setPaper] = useState(initialPaper);
  const motion = useMemo(() => TRACKS.map(makeTrack), []);

  useLayoutEffect(() => { forced.current.clear(); carried.current.clear(); }, [seek]);

  useLayoutEffect(() => {
    if (!active) return;
    let live = true;
    const draw = () => {
      if (!live) return;
      const ratio = Math.min(2, devicePixelRatio || 1);
      TRACKS.forEach((track, index) => {
        const canvas = canvases.current.get(index)!;
        canvas.width = canvas.height = 1000 * ratio;
        const context = canvas.getContext('2d')!;
        context.scale(ratio, ratio); context.translate(500, 500);
        context.fillStyle = edition ? getComputedStyle(stage.current!).getPropertyValue('--edition-ink').trim() : paper ? '#292c25' : '#f1f0e8';
        context.textAlign = 'center'; context.textBaseline = 'middle';
        // Two quiet fragments per ring leave room for the opening brackets.
        track.words.forEach((word, group) => {
          const focus = edition && (index === 1 && group === 0 || index === 4 && group === 1);
          context.font = edition
            ? `${group === 1 ? 'italic ' : ''}${focus ? 300 : 100} ${32 + index * .65}px "${focus ? 'Weekday Mono' : 'Edition Thin'}", monospace`
            : `300 ${16 + index * .65}px "Weekday Mono", monospace`;
          context.globalAlpha = edition ? focus ? .82 : .32 : 1;
          const letters = [...word];
          const widths = letters.map(letter => context.measureText(letter).width + .7);
          const width = widths.reduce((sum, value) => sum + value, 0);
          let travel = (group + .48) * TAU * track.radius / track.words.length - width / 2;
          letters.forEach((letter, i) => {
            const angle = (travel + widths[i] / 2) / track.radius;
            context.save(); context.rotate(angle); context.fillText(letter, 0, -track.radius); context.restore();
            travel += widths[i];
          });
        });
      });
    };
    draw(); void document.fonts.load(edition ? '100 24px "Edition Thin"' : '300 18px "Weekday Mono"').then(draw);
    return () => { live = false; };
  }, [active, paper, edition]);

  const autoOrbit = (time: number, index: number) => {
    const track = TRACKS[index];
    const elapsed = time - track.delay;
    const sweep = orbitSweep(elapsed < 0 ? -1 : elapsed % PERIOD, motion[index].closingAt, track.radius);
    const turns = elapsed < 0 ? 0 : Math.floor(elapsed / PERIOD) * orbitSweep(PERIOD, motion[index].closingAt, track.radius).travel + sweep.travel;
    return {
      angle: track.phase + track.direction * (time * track.speed + turns),
      speed: track.direction * (track.speed + sweep.speed),
    };
  };
  const paint = (time: number) => {
    lastTime.current = time;
    TRACKS.forEach((track, index) => {
      const layer = layers.current.get(index);
      const node = symbols.current.get(index);
      if (!layer || !node) return;
      const trackMotion = motion[index];
      let manual = forced.current.get(index);
      // Keep the angular coast alive after the contour has closed. Rejoin the
      // next cycle at cruising speed, rather than cutting it at the last path.
      if (manual && time >= manual.releaseAt) {
        carried.current.set(index, manualOrbit(manual.releaseAt, manual, index, trackMotion.closingAt).angle - autoOrbit(manual.releaseAt, index).angle);
        forced.current.delete(index);
        manual = undefined;
      }
      const age = manual ? time - manual.start : time >= track.delay ? (time - track.delay) % PERIOD : -1;
      const orbit = manual ? manualOrbit(time, manual, index, trackMotion.closingAt) : autoOrbit(time, index);
      const rotation = orbit.angle + (manual ? 0 : carried.current.get(index) || 0);
      layer.style.transform = `rotate(${rotation}deg)`;
      angles.current.set(index, rotation);
      speeds.current.set(index, orbit.speed);
      const frameIndex = age < 0 || age >= trackMotion.duration ? -1 : Math.min(trackMotion.frames.length - 1,
        Math.round((reduced ? trackMotion.closingAt - HOLD : age) * FPS / 1000));
      if (node.dataset.frame === String(frameIndex)) return;
      const frame = frameIndex < 0 ? trackMotion.rest : trackMotion.frames[frameIndex];
      const paths = node.querySelectorAll('.orbit-contour');
      paths.forEach(path => path.setAttribute('d', frame.path));
      node.querySelector('text')!.setAttribute('opacity', String(frame.reveal));
      layer.style.setProperty('--orbit-emphasis', String(frame.emphasis));
      node.dataset.active = String(frameIndex >= 0);
      node.dataset.frame = String(frameIndex);
    });
  };
  useArtClock({ active, paused, reduced, seek, initialTime, paint, stats: stage });
  const reveal = (index: number, delay = 0) => {
    const track = TRACKS[index];
    const now = lastTime.current;
    const start = now + delay;
    const speed = speeds.current.get(index) ?? autoOrbit(now, index).speed;
    const angle = (angles.current.get(index) ?? autoOrbit(now, index).angle) + delay * speed;
    const releaseAt = track.delay + Math.ceil((start + motion[index].coastUntil + 2400 - track.delay) / PERIOD) * PERIOD;
    forced.current.set(index, { start, angle, speed, releaseAt });
    if (paused || reduced) {
      const age = motion[index].closingAt - HOLD;
      forced.current.set(index, { start: now - age, angle: angle - track.direction * (age * track.speed + orbitSweep(age, motion[index].closingAt, track.radius).travel), speed: track.direction * track.speed, releaseAt });
    }
    paint(now);
  };

  return <section ref={stage} id="orbit-panel" role="tabpanel" aria-labelledby="orbit-tab" className={`orbit-panel${paper ? ' orbit-paper' : ''}`} hidden={!active}>
    <div className="orbit-art">
      <div className="orbit-world" role="group" aria-label="Circular words and orbiting brackets, unfolding in turn.">
        {TRACKS.map((track, index) => <div key={index} className={`orbit-ring-layer orbit-track-${index}`}
          data-duration={motion[index].duration} data-closing-at={motion[index].closingAt}
          ref={node => { if (node) layers.current.set(index, node); else layers.current.delete(index); }}>
          <svg viewBox="-500 -500 1000 1000" className="orbit-guide" aria-hidden="true"><circle r={track.radius} fill="none" stroke="currentColor" strokeWidth=".7" /></svg>
          <canvas ref={node => { if (node) canvases.current.set(index, node); else canvases.current.delete(index); }} aria-hidden="true" />
          <svg viewBox="-500 -500 1000 1000" className="orbit-foreground">
            <g ref={node => { if (node) symbols.current.set(index, node); else symbols.current.delete(index); }}
              className="orbit-symbol" transform={`translate(0 ${-track.radius})`}>
              <g transform={`scale(${motion[index].scale})`}>
                <path className="orbit-contour" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <path className="orbit-contour" transform="rotate(180)" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </g>
              <text x="0" y="0" dominantBaseline="central" textAnchor="middle" fontSize={track.size}
                className={track.emoji ? 'orbit-emoji' : 'orbit-glyph'} opacity="0" aria-hidden="true">{track.content}</text>
              <circle cx="0" cy="0" r="44" fill="transparent" className="orbit-touch" role="button" tabIndex={active ? 0 : -1}
                aria-label={`Unfold orbit ${index + 1}: ${track.words[0]}`} onClick={() => reveal(index)} onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); reveal(index); }
                }} />
            </g>
          </svg>
        </div>)}
      </div>
    </div>
    {!capture && <footer className="poster-controls orbit-controls">
      <button onClick={() => TRACKS.forEach((_, index) => reveal(index, index * 150))} aria-label="Unfold all orbits">Unfold <span>↗</span></button>
      <div><button aria-pressed={paper} onClick={() => setPaper(value => !value)}>{paper ? 'Dark' : 'Paper'} <span>◐</span></button><button onClick={onPause} aria-label={paused ? 'Play animation' : 'Pause animation'}>{paused ? '▷' : 'Ⅱ'}</button></div>
    </footer>}
    {reviewing && <div className="review-transport"><input aria-label="Exact orbit time" type="number" min="0" max="30000" value={seek} onChange={event => onSeek(Number(event.target.value))} /><output>{seek} ms</output></div>}
  </section>;
}
