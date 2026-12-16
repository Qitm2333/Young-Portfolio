import { faceActionTiming, glyphs, type FaceEntry } from '../playground/Faces';
import { growthFaceClock } from '../motion-edition/growthFaceMotion';
import { Fold, prepareFold, set } from './fold';

export const nightPeriod = 10500;
export const strands = [
  ['oh', 'look', 'for you', 'a red bow', '(っ˘ᵕ˘)っ a hug', 'a seat by the fire', 'you made it in time', '(˶>﹏<˶) come inside!', 'so glad you are here ♡'],
  ['oh', 'wait', 'a light', 'at our door', '(づ◡‿◡)づ hello', 'the kettle is on', 'one more story...', '(っ˘ᵕ˘)っ stay awhile', 'there is room for you ♡'],
  ['shh', 'hear', 'the bells', 'a soft ring', '(˶>﹏<˶) snow!', 'a single candle', 'a wish for us all', '(っ˘ᵕ˘)っ welcome home', '& a very merry Christmas'],
];
// Leave a wider step between the bottom branches without stretching the type.
const nightStrands = [
  ['oh', 'look', 'for you', 'a red bow', '(っ˘ᵕ˘)っ a hug', 'a place for you', 'a seat by the fire', '(˶>﹏<˶) come on inside', 'so glad you made it home ♡'],
  ['oh', 'wait', 'a light', 'at our door', '(づ◡‿◡)づ hi', 'the kettle is on', 'one more story...', '(っ˘ᵕ˘)っ stay a little', 'there is room for you ♡'],
  ['shh', 'hear', 'the bells', 'a soft ring', '(˶>﹏<˶) snow!', 'a single candle', 'a wish for us all', '(っ˘ᵕ˘)っ welcome home', '& a very merry Christmas'],
];
// All three tree studies use nine bracket rows, centered on the same grid.
export const treeRadius = (strands[0].length - 1) / 2;
export const nightPalettes = [
  { id: 'pine', zh: '松针', en: 'Pine', paper: '#102b26', ink: '#e9f4df', edge: '#77c6a4', accent: '#ff9277', light: '#ffe2a1', snow: '#bce4dc' },
  { id: 'lake', zh: '冰湖', en: 'Lake', paper: '#192852', ink: '#dce9ff', edge: '#869fef', accent: '#78f1e6', light: '#ffcddd', snow: '#c7e9ff' },
  { id: 'berry', zh: '莓果', en: 'Berry', paper: '#541c35', ink: '#fff0da', edge: '#f68a94', accent: '#ffba75', light: '#ffd7ce', snow: '#ffd9e2' },
  { id: 'frost', zh: '霜白', en: 'Frost', paper: '#f2f0e7', ink: '#183b3b', edge: '#327b69', accent: '#b43a36', light: '#cf9a32', snow: '#76949a' },
  { id: 'blue-hour', zh: '蓝调', en: 'Blue hour', paper: '#172640', ink: '#f1eee4', edge: '#98b8d8', accent: '#e6a879', light: '#f3d58a', snow: '#9fc0d1' },
] as const;
export const printPalettes = [
  { id: 'print', zh: '套印', en: 'Print', paper: '#fafaf7', ink: '#1d1b19', edge: '#125134', accent: '#e32820', light: '#15482b', snow: '#56846a' },
  { id: 'paper', zh: '纸色', en: 'Paper', paper: '#fafaf7', ink: '#2e4b40', edge: '#58846c', accent: '#b32f39', light: '#a05b12', snow: '#557b8b' },
] as const;

const greetings = [
  ['wishing you a merry Christmas', 'and a little extra snow.'],
  ['a mitten left on the seat', 'a light in the hall.'],
  ['somewhere a kettle sings', 'there is a 🎁 here, just for you.'],
  ['the last train slows down', 'the windows fill with light.'],
  ['a little 🎄 by the window', 'and the smell of orange peel.'],
  ['may you hear the bells', 'before the snow falls.'],
  ['cookies cooling in the kitchen', 'crumbs on the floor.'],
  ['one last jingle for the road 🔔', 'a familiar voice at the door.'],
  ['outside, the street goes still', 'inside, we lose track of time.'],
];

// Typeset the whole line once. A transparent span reserves the exact space
// for the moving face, so the letters and the fold never jump with it.
const motions: Record<number, FaceEntry['motion'][]> = {
  4: ['wave', 'wave', 'bounce'],
  7: ['dash', 'wave', 'wave'],
};
function Verse({ line, row, index }: { line: string; row: number; index: number }) {
  const parts = line.split(' ');
  const face = parts.find(word => word.includes('('));
  const words = parts.map((word, i) => word === face ? -1 : i).filter(i => i >= 0);
  const focus = words[Math.round((words.length - 1) * (.5 + .5 * Math.sin(row * 1.35)))];
  const motion = motions[row]?.[index];
  return <g className="verse">
    <text dominantBaseline="central" textAnchor="middle">{parts.map((word, i) => {
      const tone = word === face ? 'expression slot' : i === focus ? (row % 3 === 0 ? 'glint' : 'lit-word') : '';
      return <tspan key={i}>{i ? ' ' : ''}<tspan className={tone}>{word}</tspan></tspan>;
    })}</text>
    {face && <g className="face-characters" data-motion={motion} aria-hidden="true">
      {(motion === 'wave' ? glyphs(face) : [face]).map((glyph, i) =>
        <text key={i} className="expression face-glyph" dominantBaseline="central">{glyph}</text>)}
    </g>}
  </g>;
}

function prepareFace(verse: SVGGElement) {
  const slot = verse.querySelector<SVGTSpanElement>('.slot');
  if (!slot) return;
  const face = verse.querySelector<SVGGElement>('.face-characters')!;
  const motion = face.dataset.motion as FaceEntry['motion'];
  const timing = faceActionTiming({ id: 'inline', text: slot.textContent!, motion });
  face.style.setProperty('--action-length', `${timing.duration}ms`);
  face.style.setProperty('--action-delay', `${timing.start}ms`);
  let offset = 0;
  const letters = face.querySelectorAll('text');
  letters.forEach(letter => {
    const x = slot.getStartPositionOfChar(offset).x;
    letter.setAttribute('x', String(x));
    letter.style.setProperty('--wave-offset', `${timing.travel * offset / Math.max(2, letters.length - 1)}ms`);
    offset += letter.textContent!.length;
  });
  return (age: number, peak: number, still: boolean) => {
    const end = timing.start + timing.duration + timing.travel;
    const t = still ? end : growthFaceClock(age, peak, timing, motion);
    const delay = `${-Math.round(t)}ms`;
    if (face.style.getPropertyValue('--face-delay') !== delay) face.style.setProperty('--face-delay', delay);
  };
}

// A gift inscription replaces part of a horizontal rule. Its outside edge
// reels the line in and out, while the printed cross stays on the page.
const rules = [
  { row: 2, side: -1, label: '(っ˘ᵕ˘)っ' },
  { row: 5, side: 1, label: '(˶>﹏<˶)' },
  { row: 7, side: -1, label: '(*´꒳`*)' },
];
// Match Make room's small color glyphs, which travel with the surrounding copy.
function SeasonalCopy({ text }: { text: string }) {
  return <>{text.split(/(\p{Extended_Pictographic}\uFE0F?)/u).map((part, i) =>
    /\p{Extended_Pictographic}/u.test(part)
      ? <tspan key={i} className="column-copy-emoji">{part}</tspan> : part)}</>;
}
const stagger = 165;
export function Strands({ pitch, print }: { pitch: number; print: boolean }) {
  return <g className="strands">
    {rules.map(({ row, side }) => <g key={'rule'+row} className="print-rule" data-row={row}
      transform={`translate(0 ${(row - treeRadius) * pitch}) scale(${side} 1)`} aria-hidden="true">
      <path className="rule-arm" />
      {/* The ribbon crosses its own line, then threads through the leading between adjacent lines. */}
      <path d={`M478 ${-pitch * .64}v${pitch * 1.28}`} />
      <path d="M462 -16l32 32M494 -16l-32 32" />
    </g>)}
    {greetings.map((pair, i) => {
      const rule = rules.find(r => r.row === i);
      return <g key={i} className="column-row" transform={`translate(0 ${(i - treeRadius) * pitch})`}>
        <Fold gift={!print} delay={180 + stagger * i}>{(print ? strands : nightStrands).map((copy, j) => <Verse key={j} line={copy[i]} row={i} index={j} />)}</Fold>
        <g className="column-side-copy" aria-hidden="true">
          {pair.map((text, j) => {
            const ribbon = rule && rule.side === (j ? 1 : -1);
            if (ribbon && !print) return null;
            return <g key={j} className={(j ? 'right' : 'left') + (j && i % 2 === 0 ? ' column-copy-italic' : '')}>
              <text textAnchor={j ? 'start' : 'end'} dominantBaseline="central" className={ribbon ? 'gift-tag' : undefined}>
                <tspan className={ribbon ? undefined : `column-copy-tone-${i % 3 === 2 - j ? 1 : 0}`}>{ribbon ? rule.label : <SeasonalCopy text={text} />}</tspan>
              </text>
            </g>;
          })}
        </g>
      </g>;
    })}
  </g>;
}

const ramp = (ms: number, duration: number) => {
  const u = Math.min(1, Math.max(0, ms / duration));
  return u * u * (3 - 2 * u);
};
const ignite = 180;
const fadeMs = 360;
const lampLevel = (age: number, on: number, off: number) =>
  ramp(age - on, fadeMs) * (1 - ramp(age - off, fadeMs));

function sparkTravel(age: number, period: number, coastAt: number) {
  const t = Math.max(0, age - ignite);
  const cruise = coastAt - ignite;
  const tail = Math.min(fadeMs, Math.max(0, t - cruise));
  const distance = t < fadeMs ? t * t / (2 * fadeMs)
    : Math.min(t, cruise) - fadeMs / 2 + tail * (1 - tail / (2 * fadeMs));
  return 2 * age / period + 4 * distance / cruise;
}

export function nightClock(stage: HTMLElement, period: number, pitch: number) {
  const gradient = stage.querySelector<SVGLinearGradientElement>('.greeting-lights');
  const footer = stage.querySelector('.sign-off');
  const restingCopy = stage.querySelector('.sign-off-rest');
  const crown = stage.querySelector('.star-light');
  const particles = stage.querySelector('.sparks');
  const radiance = crown?.querySelector('.star-radiance');
  const halo = crown?.querySelector('.opening-halo');
  const aura = crown?.querySelector('.lit-aura');
  const trunk = stage.querySelector('.tree-trunk');
  const groups = Array.from(stage.querySelectorAll<SVGGElement>('.strands .column-row'));
  const rows = groups.map((row, i) => {
    const faces = Array.from(row.querySelectorAll<SVGGElement>('.verse'), prepareFace);
    const fold = row.querySelector<SVGGElement>('.fold')!;
    const text = fold.querySelector('.fold-content')!;
    const frame = prepareFold(fold, period, 3970,
      (index, age, peak, still) => faces[index]?.(age, peak, still));
    const left = row.querySelector('.left'), right = row.querySelector('.right');
    const arm = stage.querySelector(`.print-rule[data-row="${i}"] .rule-arm`);
    const tag = row.querySelector<SVGTextElement>('.gift-tag');
    const inset = tag ? tag.getComputedTextLength() + 16 : 0;
    const draw = (time: number, still: boolean, wish: number) => {
      if (gradient) {
        // The clip briefly opens again as the brackets rotate. Fade the copy
        // through the first inward turn so it cannot flash back into view.
        const { open, close, contact } = frame.timing[wish];
        const age = time % period;
        const visible = still ? 1 : 1 - ramp(age - close, (contact - close) / 3);
        const lit = still ? 1 : ramp(age - open - stagger, fadeMs) * visible;
        const level = (lit * 100).toFixed(0) + '%';
        if (fold.style.getPropertyValue('--lit-level') !== level) {
          fold.style.setProperty('--lit-level', level);
          fold.style.setProperty('--ink-width', (1.35 * lit).toFixed(3));
        }
        set(text, 'opacity', (visible * (.64 + .36 * lit)).toFixed(3));
      }
      const edge = frame(time, still) + 24;
      if (left) set(left, 'transform', `translate(${-edge} 0)`);
      if (right) set(right, 'transform', `translate(${edge} 0)`);
      if (arm) set(arm, 'd', 'M' + (edge + inset) + ' 0H750');
    };
    return { draw, timing: frame.timing };
  });
  const sparks = Array.from(stage.querySelectorAll('.sparks text'), (node,i) => {
    const angle = i * 2.39996 + .34 * Math.sin(i * 19);
    const range = 47 + (i * 37 % 89);
    const lag = (i % 3) / 3 + .19 * Math.sin(i * 8);
    return (travel: number, energy: number) => {
      const t = (travel + lag + 1) % 1;
      // Keep the upward sparks clear of the year, including on the wide plate.
      const reach = Math.sin(angle) < -.6 ? Math.min(range, pitch < 83 ? 23 : 56) : range;
      const r = 25 + reach * t;
      const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
      const visibility = 1 - .88 * ramp(y - 20, 25) * (1 - ramp(Math.abs(x) - 42, 28));
      set(node, 'transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')');
      set(node, 'opacity', Math.min(1, visibility * (.78 + .92 * energy) * Math.sin(t * Math.PI)).toFixed(2));
    };
  });
  return (time: number, still: boolean) => {
    const wish = Math.floor(time / period) % rows[0].timing.length;
    rows.forEach(row => row.draw(time, still, wish));
    if (!gradient) return;
    const age = time % period;
    const coastAt = rows[0].timing[wish].close;
    const last = rows[rows.length - 1].timing[wish];
    const trunkAt = last.open + 2 * stagger, trunkOff = last.close + stagger;
    const greetingAt = trunkAt + stagger, greetingOff = trunkOff + stagger;
    const elapsed = age - ignite;
    const energy = still ? 1 : ramp(elapsed, fadeMs) * (1 - ramp(age - coastAt, fadeMs));
    const travel = still ? .32 : sparkTravel(age, period, coastAt);
    sparks.forEach(frame => frame(travel, energy));
    if (radiance) set(radiance, 'opacity', energy.toFixed(3));
    if (particles) set(particles, 'opacity', energy.toFixed(3));
    if (aura) set(aura, 'opacity', (.08 + .78 * energy).toFixed(2));
    if (halo) {
      const spread = still ? 0 : ramp(elapsed, 2150);
      set(halo, 'r', (66 + 151 * spread).toFixed(1));
      set(halo, 'opacity', (energy * (1 - ramp(elapsed - 710, 1440))).toFixed(3));
    }
    const arrived = still ? 1 : lampLevel(age, trunkAt, trunkOff);
    if (trunk) set(trunk, 'stroke', 'color-mix(in srgb, var(--glint) ' + (arrived * 92).toFixed(0) + '%, currentColor)');
    const light = still ? 1 : lampLevel(age, greetingAt, greetingOff);
    if (restingCopy) set(restingCopy, 'opacity', (1 - light).toFixed(3));
    if (footer) set(footer, 'opacity', light.toFixed(3));
    // A steady sweep from the moment the trunk lights up. Reset only in the dark.
    const phase = still || !light ? 0 : (age - greetingAt) / 4200;
    set(gradient, 'gradientTransform', 'translate(' + (phase * 440).toFixed(2) + ' 0)');
  };
}
