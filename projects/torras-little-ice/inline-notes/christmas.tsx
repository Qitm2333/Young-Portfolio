import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS } from '../hex-flow/motion';
import { random } from './content';
import { useArtClock } from './useArtClock';
import './posters.css';

const WISHES = [
  ['', 'we', 'wish', '"you a"', '✧(｡•ᴗ•｡)✧', '< merry >', '"christmas"', '& a happy 2027'],
  ['', 'a', 'little', '"wish"', '(づ◡‿◡)づ', '< for you >', '"warm nights"', '& brighter days'],
  ['', 'we', 'wish', '"you"', '✧(｡•ᴗ•｡)✧', '< more joy >', '"less hurry"', '& a little magic'],
];
const TEXT_FONT = '400 30px Menlo, Consolas, monospace';
const FACE_FONT = '400 29px "Avenir Next", "PingFang SC", sans-serif';
const SCALE = .275;
const FACE_ROW = 4;
const Y_START = 247;
// Closed contours are 42.54px high, plus the 1.65px stroke.
// Fixed spacing leaves air between rows without moving their baselines.
const LINE_HEIGHT = 48;
const TRUNK_TOP = Y_START + (WISHES[0].length - 1) * LINE_HEIGHT + 40;
const OPEN_AT = 450;
const BRANCH_DELAY = 155;
const CLOSE_DELAY = 105;
const TREE_HOLD = 2300;
const CLOSED_HOLD = 550;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;
type Sampler = ReturnType<typeof createMotionSampler>;
type Branch = { sampler: Sampler; width: number; open: ReturnType<Sampler['frame']> };
type WishCue = { start: number; wish: number; closeAt?: number };
const setAttribute = (node: Element, key: string, value: string) => {
  if (node.getAttribute(key) !== value) node.setAttribute(key, value);
};

function makeBranch(width: number): Branch {
  // Four pixels between the actual glyph edge and the inner edge of the path.
  const spread = Math.max(1, ((width / 2 + 4) / SCALE - innerOffset) / innerSlope);
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread,
    openingDuration: 680, closingDuration: 600 });
  return { sampler, width, open: sampler.frame('open', sampler.openDuration) };
}

export function Christmas({ active, paused, reduced, seek, initialTime, capture, onPause, reviewing, onSeek, fontFamily }: {
  active: boolean; paused: boolean; reduced: boolean; seek: number; initialTime: number;
  capture: boolean; onPause: () => void; reviewing: boolean; onSeek: (time: number) => void; fontFamily?: string;
}) {
  const stage = useRef<HTMLElement>(null);
  const rowNodes = useRef(new Map<number, { row: SVGGElement; contour: SVGPathElement; copies: SVGTextElement[]; face: SVGGElement }>());
  const flakes = useRef<SVGGElement>(null);
  const star = useRef<SVGGElement>(null);
  const lastTime = useRef(initialTime);
  const cues = useRef<WishCue[]>([{ start: 0, wish: 0 }]);
  const stillWish = useRef(0);
  const [snow, setSnow] = useState(true);
  const [night, setNight] = useState(false);
  const [metrics, setMetrics] = useState<number[][]>(() => WISHES.map(words => words.map((word, i) => word.length * (i === FACE_ROW ? 15 : 18))));
  const redraw = useRef<() => void>(() => {});
  const branches = useMemo(() => metrics.map(widths => widths.map(makeBranch)), [metrics]);
  const rest = useMemo(() => probe.frame('open', 0), []);
  const openingEnd = OPEN_AT + (WISHES[0].length - 2) * BRANCH_DELAY
    + Math.max(...branches.flatMap(rows => rows.slice(1).map(row => row.sampler.openDuration)));
  const closingLength = (WISHES[0].length - 2) * CLOSE_DELAY
    + Math.max(...branches.flatMap(rows => rows.slice(1).map(row => row.sampler.closeDuration)));
  const cueCloseAt = (cue: WishCue) => cue.closeAt ?? openingEnd + TREE_HOLD;
  const cueEnd = (cue: WishCue) => cue.start + cueCloseAt(cue) + closingLength + CLOSED_HOLD;
  const cueAt = (time: number) => {
    // Explicit cues make playback and the review timeline use exactly the same sequence.
    let last = cues.current.at(-1)!;
    while (cueEnd(last) <= time) {
      last = { start: cueEnd(last), wish: (last.wish + 1) % WISHES.length };
      cues.current.push(last);
    }
    return [...cues.current].reverse().find(cue => cue.start <= time) ?? cues.current[0];
  };
  const snowflakes = useMemo(() => {
    const next = random(1225);
    return Array.from({ length: 19 }, (_, id) => ({ id, x: 45 + next() * 470, y: next() * 720,
      speed: 7 + next() * 8, size: 3 + next() * 5, phase: next() * Math.PI * 2,
      glyph: id % 6 === 0 ? '+' : '·' }));
  }, []);

  useLayoutEffect(() => {
    let live = true;
    const textFont = fontFamily ? `300 30px "${fontFamily}", monospace` : TEXT_FONT;
    const measure = () => {
      if (!live) return;
      const ctx = document.createElement('canvas').getContext('2d')!;
      setMetrics(WISHES.map(words => words.map((word, index) => {
        ctx.font = index === FACE_ROW ? FACE_FONT : textFont;
        return ctx.measureText(word).width;
      })));
    };
    measure();
    if (fontFamily) void document.fonts.load(textFont).then(measure);
    return () => { live = false; };
  }, [fontFamily]);

  const paint = (time: number) => {
    lastTime.current = time;
    const cue = cueAt(time);
    const local = time - cue.start;
    const copy = reduced ? stillWish.current : cue.wish;
    stage.current?.setAttribute('data-wish', String(copy));
    stage.current?.setAttribute('data-cycle-time', local.toFixed(1));
    stage.current?.setAttribute('data-close-at', cueCloseAt(cue).toFixed(1));
    for (let index = 0; index < WISHES[0].length; index++) {
      const node = rowNodes.current.get(index);
      if (!node) continue;
      const branch = branches[copy][index];
      let pose = branch.open;
      let reveal = 1;
      if (index > 0 && !reduced) {
        const age = local - OPEN_AT - (index - 1) * BRANCH_DELAY;
        const closingAge = local - cueCloseAt(cue) - (index - 1) * CLOSE_DELAY;
        pose = closingAge >= 0 ? branch.sampler.frame('close', closingAge)
          : age < 0 ? rest : branch.sampler.frame('open', age);
        const room = 2 * pose.innerEdge * SCALE;
        reveal = closingAge >= 0 ? 1 - ease(closingAge / 140)
          : ease((age - 25) / 200) * ease((room / Math.max(1, branch.width) - .45) / .55);
      }
      // Keep every baseline fixed. A rotating path's changing bounds must not
      // push all the branches below it up and down during the throw.
      setAttribute(node.contour, 'd', index === 0 ? rest.path : pose.path);
      node.copies.forEach((text, v) => setAttribute(text, 'opacity', String(index !== 0 && copy === v ? reveal : 0)));
      // One intact text run: natural kerning and combining marks stay together.
      if (index === FACE_ROW) {
        const y = reduced ? 0 : Math.sin(time / 570) * 1.65;
        const angle = reduced ? 0 : Math.sin(time / 900) * 1.15;
        setAttribute(node.face, 'transform', `translate(0 ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
      }
    }
    const seconds = time / 1000;
    flakes.current?.querySelectorAll('text').forEach((node, i) => {
      const flake = snowflakes[i];
      const y = (flake.y + seconds * flake.speed) % 720;
      const x = flake.x + 5 * Math.sin(seconds * .45 + flake.phase);
      const alpha = ease(y / 70) * ease((720 - y) / 80) * .55;
      setAttribute(node, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      setAttribute(node, 'opacity', alpha.toFixed(3));
    });
    star.current?.setAttribute('opacity', String(.8 + .2 * Math.sin(time / 1000) ** 2));
  };
  redraw.current = () => paint(lastTime.current);
  useLayoutEffect(() => { redraw.current(); }, [branches]);
  useArtClock({ active, paused, reduced, seek, initialTime, paint, stats: stage });
  const makeWish = () => {
    const time = lastTime.current;
    if (reduced) { stillWish.current = (stillWish.current + 1) % WISHES.length; paint(time); return; }
    const cue = cueAt(time);
    const local = time - cue.start;
    if (local < cueCloseAt(cue)) {
      // Finish the current throw before closing; never jump from a partial opening.
      cue.closeAt = Math.max(openingEnd, local);
      cues.current.splice(cues.current.indexOf(cue) + 1);
    }
    if (paused) onPause();
    paint(time);
  };

  return <section ref={stage} id="christmas-panel" role="tabpanel" aria-labelledby="christmas-tab" className={`christmas-panel${night ? ' christmas-blue' : ''}`} hidden={!active}>
    <div className="christmas-art">
      <svg className="christmas-svg" viewBox="0 0 560 720" role="group" aria-label="A Christmas tree of unfolding hexagons, words and kaomoji.">
        <g ref={flakes} className="tree-snow" aria-hidden="true" style={{ visibility: snow ? 'visible' : 'hidden' }}>{snowflakes.map(flake => <text key={flake.id} fontSize={flake.size}>{flake.glyph}</text>)}</g>
        <text className="tree-year" x="280" y="83" textAnchor="middle">2026</text>
        <g ref={star} className="tree-star" aria-hidden="true" transform="translate(280 210)">
          <path d="M0-11 2.4-3.1 9.5-5.5 4 1 9.5 5.5 2.4 4.2 0 11-2.4 4.2-9.5 5.5-4 1-9.5-5.5-2.4-3.1Z" fill="currentColor" />
        </g>
        <circle cx="280" cy="210" r="27" fill="transparent" className="tree-star-hit" role="button" tabIndex={active ? 0 : -1} aria-label="Make a Christmas wish" onClick={makeWish} onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); makeWish(); }
        }} />
        {WISHES[0].map((_, index) => <g key={index} ref={node => {
          if (node) rowNodes.current.set(index, { row: node, contour: node.querySelector('.tree-contour')!,
            copies: [...node.querySelectorAll<SVGTextElement>('.tree-copy > text')], face: node.querySelector('.tree-copy')! });
          else rowNodes.current.delete(index);
        }} transform={`translate(280 ${Y_START + index * LINE_HEIGHT})`} className={`tree-row${index === FACE_ROW ? ' tree-face' : ''}`}
          style={fontFamily && index !== FACE_ROW ? { fontFamily, fontWeight: 300 } : undefined}>
          <g className="tree-path-pair" transform={`scale(${index === 0 ? .145 : SCALE})`} fill="none" stroke="currentColor" strokeWidth={index === 0 ? 9 : 1.65 / SCALE} strokeLinecap="round" strokeLinejoin="round">
            <defs><path className="tree-contour" id={`tree-contour-${index}`} d={rest.path} /></defs>
            <use href={`#tree-contour-${index}`} /><use href={`#tree-contour-${index}`} transform="rotate(180)" />
          </g>
          <g className="tree-copy">{WISHES.map((words, w) => <text key={w} textAnchor="middle" opacity="0">{words[index]}</text>)}</g>
        </g>)}
        <path className="tree-trunk" transform={`translate(280 ${TRUNK_TOP})`}
          d="M-10 0V28 M0 0V28 M10 0V28" fill="none" stroke="currentColor" strokeWidth="1.65" />
      </svg>
    </div>
    {!capture && <footer className="poster-controls christmas-controls">
      <button onClick={makeWish}>Make a wish <span>↗</span></button>
      <div><button onClick={() => setSnow(value => !value)} aria-pressed={snow}>Snow <span>{snow ? '✳' : '·'}</span></button>
        <button onClick={() => setNight(value => !value)} aria-label="Change Christmas palette">◐</button>
        <button onClick={onPause} aria-label={paused ? 'Play animation' : 'Pause animation'}>{paused ? '▷' : 'Ⅱ'}</button></div>
    </footer>}
    {reviewing && <div className="review-transport"><input aria-label="Exact Christmas time" type="number" min="0" max="30000" value={seek} onChange={event => onSeek(Number(event.target.value))} /><output>{seek} ms</output></div>}
  </section>;
}
