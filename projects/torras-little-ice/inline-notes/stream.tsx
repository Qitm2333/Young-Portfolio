import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { parsePassage, random, type Word } from './content';
import { makeInlineMotion } from './motion';

export const STREAM_PASSAGES = [
  'Coffee, daydreams, a little music.\nFlowers for no reason, love letters.\nCherries, ice cream, slow Sundays.\nThe moon, the ocean, somewhere.\nA butterfly, a bike, nowhere to be.',
  'Sunshine, fresh bread, no plans.\nA cat, a book, a little adventure.\nLove, lemons, the long way home.\nA camera, mountains, daydreams.\nThe stars, the sea, everything.',
  'One more coffee, one more song.\nFlowers, rain, ordinary magic.\nA letter, a bike, a little love.\nIce cream, cherries, no hurry.\nThe moon, a dream, somewhere new.',
];

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const PERIOD = 11800;
const HOLD = 720;

/** Start with an ordinary visible emoji. Briefly gather it into a hexagon,
 * throw the brackets apart, and let the small cluster disperse and return. */
export function streamFrame(motion: ReturnType<typeof makeInlineMotion>, age: number, seed: number, reduced = false) {
  const gatherEnd = 300;
  const openingAt = 480;
  const closingAt = openingAt + motion.sampler.openDuration + HOLD;
  const end = closingAt + motion.sampler.closeDuration;
  const releaseEnd = end + 320;
  const active = age >= 0 && age <= releaseEnd && !reduced;
  const frame = motion.frame(active ? age - openingAt : -1, HOLD);
  const outline = !active ? 0 : age < gatherEnd ? ease(age / gatherEnd) : age > end ? 1 - ease((age - end) / 320) : 1;
  const beforeOpen = age < openingAt;
  const emoji = !active ? 1 : beforeOpen ? 1 - ease(age / 240) : age <= end ? frame.reveal : ease((age - end) / 320);
  const progress = clamp((age - openingAt - 70) / 720);
  const returning = 1 - ease((age - closingAt) / (motion.sampler.closingContact * .58));
  const burst = active && !beforeOpen ? Math.sin(progress * Math.PI * .5) * returning : 0;
  const satellites = active ? ease((age - openingAt - 110) / 200) * (1 - ease((age - closingAt + 100) / 300)) : 0;
  const extraWidth = active ? (frame.width - motion.closedWidth) * outline : 0;
  // All particles have persistent paths for this cue, never rerandomize per frame.
  const next = random(seed);
  const particles = [-1, 1].map((side, index) => {
    const x = side * (.42 + next() * .18) * motion.emojiSize * burst;
    const y = (index ? 1 : -1) * (.55 + next() * .22) * motion.emojiSize * burst;
    const angle = side * (12 + next() * 16) * burst;
    return { x, y, angle, alpha: satellites * .94 };
  });
  return { ...frame, active, outline, emoji, particles, width: motion.closedWidth + extraWidth };
}

function splitRows(passage: string): Word[][] {
  const words = parsePassage(passage);
  const explicit: Word[][] = [[]];
  for (const word of words) {
    if (word.breakBefore && explicit.at(-1)!.length) explicit.push([]);
    explicit.at(-1)!.push(word);
  }
  if (explicit.length > 1) return explicit.filter(row => row.length).slice(0, 7);
  const rows: Word[][] = [];
  let row: Word[] = [];
  let length = 0;
  for (const word of words) {
    if (length > 24 && /[,.;!?]$/.test(row.at(-1)?.text ?? '')) { rows.push(row); row = []; length = 0; }
    row.push(word); length += word.text.length + 1;
  }
  if (row.length) rows.push(row);
  return rows.slice(0, 7);
}

function StreamSymbol({ word, motion, register, trigger }: {
  word: Word; motion: ReturnType<typeof makeInlineMotion>;
  register: (node: HTMLButtonElement | null) => void; trigger: () => void;
}) {
  const rest = motion.frame(-1, 0);
  return <button className="stream-symbol" ref={register} style={{ width: rest.width, height: motion.height }}
    aria-label={`Scatter ${word.label ?? word.emoji}`} onClick={trigger}>
    <svg className="stream-contour" width="100%" height="100%" aria-hidden="true"><g className="symbol-centre"><g transform={`scale(${motion.scale})`} fill="none" stroke="currentColor" strokeWidth={1.15 / motion.scale} strokeLinecap="round" strokeLinejoin="round"><path d={rest.path} /><path d={rest.path} transform="rotate(180)" /></g></g></svg>
    <span className="stream-emoji" aria-hidden="true" style={{ fontSize: motion.emojiSize }}>{word.emoji}</span>
    {[0, 1].map(i => <span className="stream-particle" key={i} aria-hidden="true" style={{ fontSize: motion.emojiSize * .46 }}>{word.emoji}</span>)}
  </button>;
}

export function Stream({ passage, seed, paused, reduced, editing, active, initialTime, seek, emphasis = [] }: {
  passage: string; seed: number; paused: boolean; reduced: boolean; editing: boolean; active: boolean;
  initialTime: number; seek: number; emphasis?: readonly string[];
}) {
  const area = useRef<HTMLDivElement>(null);
  const tracks = useRef(new Map<number, HTMLDivElement>());
  const groups = useRef(new Map<number, HTMLDivElement>());
  const laneWidths = useRef(new Map<number, number>());
  const symbols = useRef(new Map<string, HTMLButtonElement>());
  const [metrics, setMetrics] = useState({ size: 90, width: 1000, revision: 0 });
  const [copies, setCopies] = useState<Record<number, number>>({});
  const [ready, setReady] = useState(false);
  const clock = useRef(initialTime);
  const manual = useRef(new Map<number, number>());
  const paintNow = useRef<() => void>(() => {});
  const rows = useMemo(() => splitRows(passage), [passage]);
  const motion = useMemo(() => makeInlineMotion(metrics.size * .65), [metrics.size]);
  const cues = useMemo(() => {
    const next = random(seed + 3947);
    return new Map(rows.flatMap((row, r) => row.filter(word => word.emoji).map((word, i) => [word.id, {
      start: (r * 1740 + i * 3470 + next() * 1100 + 900) % PERIOD,
      seed: Math.floor(next() * 1e8),
      row: r,
    }] as const)));
  }, [rows, seed]);

  useLayoutEffect(() => {
    const node = area.current!;
    const measure = () => { if (node.clientWidth) setMetrics(value => ({ size: parseFloat(getComputedStyle(node).fontSize), width: node.clientWidth, revision: value.revision + 1 })); };
    const observer = new ResizeObserver(measure); observer.observe(node); measure();
    let live = true;
    void Promise.all([document.fonts.load('300 90px "Inline Cormorant"'), document.fonts.load('italic 300 90px "Inline Cormorant"')]).then(() => document.fonts.ready).then(() => {
      if (live) { measure(); setReady(true); }
    });
    return () => { live = false; observer.disconnect(); };
  }, []);

  useEffect(() => { clock.current = initialTime; manual.current.clear(); paintNow.current(); }, [passage, seed]);
  useEffect(() => { clock.current = seek; paintNow.current(); }, [seek]);

  useLayoutEffect(() => {
    const widths = new Map<number, number>();
    const counts: Record<number, number> = {};
    groups.current.forEach((node, index) => {
      // Reserve the largest opening once. The lane's cycle never changes
      // length while a symbol is playing, which would shift every word.
      const items = [...node.querySelectorAll<HTMLElement>('.stream-word')];
      // Publication previews scale the entire artwork. Keep lane widths in
      // layout pixels so preview and native-resolution recording wrap alike.
      const displayScale = node.offsetWidth ? node.getBoundingClientRect().width / node.offsetWidth : 1;
      const width = items.reduce((total, item) => {
        const text = item.querySelector<HTMLElement>(':scope > span');
        const symbol = item.querySelector('button');
        return total + (text?.getBoundingClientRect().width ?? 0) / (displayScale || 1) + (symbol ? motion.maxWidth : 0)
          + (text && symbol ? metrics.size * .1 : 0);
      }, Math.max(0, items.length - 1) * metrics.size * .16 + metrics.size * .7);
      widths.set(index, Math.ceil(width));
      counts[index] = Math.max(3, Math.ceil(metrics.width / Math.max(1, width)) + 2);
      tracks.current.get(index)?.querySelectorAll<HTMLElement>('.stream-group').forEach(group => { group.style.width = `${Math.ceil(width)}px`; });
    });
    laneWidths.current = widths;
    setCopies(previous => JSON.stringify(previous) === JSON.stringify(counts) ? previous : counts);
  }, [rows, motion, metrics, ready]);

  useLayoutEffect(() => {
    laneWidths.current.forEach((width, index) => {
      tracks.current.get(index)?.querySelectorAll<HTMLElement>('.stream-group').forEach(group => { group.style.width = `${width}px`; });
    });
  }, [copies]);

  useEffect(() => {
    let raf = 0;
    let previous = 0;
    const paint = () => {
      const time = clock.current;
      for (const [id, cue] of cues) {
        const phase = time % PERIOD;
        const autoAge = phase >= cue.start ? phase - cue.start : time >= PERIOD ? phase - cue.start + PERIOD : -1;
        const override = manual.current.get(id);
        const age = override !== undefined ? time - override : autoAge;
        const frame = streamFrame(motion, age, cue.seed, reduced);
        for (let copy = 0; copy < (copies[cue.row] ?? 3); copy++) {
          const node = symbols.current.get(`${copy}:${id}`);
          if (!node) continue;
          node.style.width = `${frame.width}px`;
          node.dataset.active = String(frame.active);
          const contour = node.querySelector<SVGElement>('.stream-contour')!;
          contour.style.opacity = String(frame.outline);
          for (const path of contour.querySelectorAll('path')) path.setAttribute('d', frame.path);
          node.querySelector<HTMLElement>('.stream-emoji')!.style.opacity = String(frame.emoji);
          node.querySelectorAll<HTMLElement>('.stream-particle').forEach((particle, i) => {
            const state = frame.particles[i];
            particle.style.opacity = String(state.alpha);
            particle.style.transform = `translate(${state.x}px, ${state.y}px) rotate(${state.angle}deg)`;
          });
        }
        if (override !== undefined && age > 5000 && !frame.active && autoAge > 5000) manual.current.delete(id);
      }
      // Each duplicate uses the same cue and width, so wrapping always lands
      // on an identical glyph. Constant phase survives resizing and bursting.
      rows.forEach((_, index) => {
        const track = tracks.current.get(index);
        const group = groups.current.get(index);
        if (!track || !group) return;
        const width = laneWidths.current.get(index) ?? group.getBoundingClientRect().width;
        const phase = ((time / (64000 + index * 5900)) + .13 + index * .151) % 1;
        const offset = index % 2 ? (1 - phase) * width : phase * width;
        track.style.transform = `translate3d(${-offset}px,0,0)`;
      });
    };
    paintNow.current = paint;
    const animate = (now: number) => {
      if (previous) clock.current += Math.min(now - previous, 48);
      previous = now; paint(); raf = requestAnimationFrame(animate);
    };
    const resume = () => {
      cancelAnimationFrame(raf); previous = 0; paint();
      if (active && ready && !paused && !reduced && !editing && !document.hidden) raf = requestAnimationFrame(animate);
    };
    document.addEventListener('visibilitychange', resume); resume();
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resume); };
  }, [active, ready, paused, reduced, editing, rows, motion, cues, metrics, copies]);

  return <section id="stream-panel" role="tabpanel" aria-labelledby="stream-tab" className="stream-canvas" hidden={!active}>
    <div className="stream-field" ref={area} data-ready={ready} aria-label={passage}>
      {rows.map((row, rowIndex) => <div className="stream-row" key={rowIndex}>
        <div className="stream-track" ref={node => { if (node) tracks.current.set(rowIndex, node); else tracks.current.delete(rowIndex); }}>
          {Array.from({ length: copies[rowIndex] ?? 3 }, (_, copy) => <div key={copy} className="stream-group" aria-hidden={copy !== 0 || undefined}
            ref={node => { if (copy === 0) { if (node) groups.current.set(rowIndex, node); else groups.current.delete(rowIndex); } }}
            >{row.map(word => <span className="stream-word" key={word.id}>
              {word.text && <span className={`${word.italic ? 'is-italic' : ''}${emphasis.includes(word.text.toLowerCase().replace(/[^a-z]/g, '')) ? ' stream-emphasis' : ''}`}>{word.text}</span>}
              {word.emoji && <StreamSymbol word={word} motion={motion} register={node => { const key = `${copy}:${word.id}`; if (node) { node.tabIndex = copy === 0 ? 0 : -1; symbols.current.set(key, node); } else symbols.current.delete(key); }} trigger={() => {
                if (paused || reduced) return;
                if (symbols.current.get(`${copy}:${word.id}`)?.dataset.active === 'true') return;
                manual.current.set(word.id, clock.current); paintNow.current();
              }} />}
            </span>)}</div>)}
        </div>
      </div>)}
    </div>
  </section>;
}
