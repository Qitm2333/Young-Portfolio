import { faceActionTiming, glyphs, type FaceEntry } from '../playground/Faces';
import { growthFaceClock } from '../motion-edition/growthFaceMotion';
import { Fold, prepareFold, set } from './fold';

export const nightPeriod = 10500;
export const strands = [
  [
    "hi",
    "psst",
    "(ᵔᵕᵔ)ﾉ hey",
    "still up?",
    "(ᴗˬᴗ)ᶻᶻ barely",
    "last train?",
    "just (˶ᵔᵕᵔ˶) made it",
    "i see your light",
    "wave ヾ(˶ᵔᵕᵔ˶) at me!",
    "(っ˘ᵕ˘)っ welcome home ♡",
  ],
  [
    "oh",
    "snow",
    "(✧ᵕ✧) look",
    "on my hat?",
    "no (˶˃ᵕ˂˶) here",
    "on my nose?!",
    "hold (˘ᵕ˘) still",
    "don’t you dare…",
    "(˶>﹏<˶) it’s melting!",
    "one kiss (˘ᵕ˘)♡ too late",
  ],
  [
    "shh",
    "wait",
    "(˙ᵕ˙)ˀ hm?",
    "hear it?",
    "(˶ᵔᵕᵔ˶) sleighs?",
    "no, footsteps",
    "at (˙ᵒ˙)ˀ our door",
    "who could it be?",
    "(=˶ᵔﻌᵔ˶=) meow, meow",
    "oh (っ˶ᵔᵕᵔ˶)っ come in!",
  ],
];
export const treeCenter = (strands[0].length - 1) / 2;
export const nightPalettes = [
  { id: 'pine', zh: '松针', en: 'Pine', paper: '#102b26', ink: '#e9f4df', edge: '#77c6a4', accent: '#ff9277', light: '#ffe2a1', snow: '#bce4dc' },
  { id: 'lake', zh: '冰湖', en: 'Lake', paper: '#192852', ink: '#dce9ff', edge: '#869fef', accent: '#78f1e6', light: '#ffcddd', snow: '#c7e9ff' },
  { id: 'berry', zh: '莓果', en: 'Berry', paper: '#541c35', ink: '#fff0da', edge: '#f68a94', accent: '#ffba75', light: '#ffd7ce', snow: '#ffd9e2' },
] as const;
export const printPalettes = [
  { id: 'print', zh: '套印', en: 'Print', paper: '#fafaf7', ink: '#1d1b19', edge: '#125134', accent: '#e32820', light: '#15482b', snow: '#56846a' },
  { id: 'paper', zh: '纸色', en: 'Paper', paper: '#fafaf7', ink: '#2e4b40', edge: '#58846c', accent: '#b32f39', light: '#a05b12', snow: '#557b8b' },
] as const;

const greetings = [
  ['wishing you a merry Christmas', 'and a little extra snow.'],
  ['from our house to yours,', 'may the fire stay bright.'],
  ['a Christmas wish for you', 'wrapped in a red ribbon.'],
  ['may your days be merry', 'and your nights be warm.'],
  ['a note on Christmas Eve,', 'with love from all of us.'],
  ['here’s to old friends', 'and one more place at dinner.'],
  ['may you hear the bells', 'before the snow falls.'],
  ['sealed with a kiss', 'under the mistletoe.'],
  ['all the joy of Christmas', 'to you and yours.'],
  ['wherever you are tonight,', 'Merry Christmas, dear.'],
];

// Typeset the whole line once. A transparent span reserves the exact space
// for the moving face, so the letters and the fold never jump with it.
const motions: Record<number, FaceEntry['motion'][]> = {
  2: ['wave', 'bounce', 'sway'],
  4: ['breathe', 'bounce', 'blink'],
  6: ['dash', 'blink', 'bounce'],
  8: ['wave', 'sway', 'blink'],
  9: ['sway', 'breathe', 'wave'],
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
  { row: 2, side: -1, x: 359, up: 840, down: 65, size: 18, label: 'to you' },
  { row: 4, side: 1, x: 483, up: 117, down: 1200, size: 24, label: 'with love' },
  { row: 7, side: -1, x: 424, up: 98, down: 840, size: 13, label: 'xo' },
];
export function Strands({ pitch, print }: { pitch: number; print: boolean }) {
  return <g className="strands">
    {print && rules.map(({row, side, x, up, down, size}) => <g key={'rule'+row} className="print-rule" data-row={row}
      transform={`translate(0 ${(row - treeCenter) * pitch}) scale(${side} 1)`} aria-hidden="true">
      <path className="rule-arm" />
      <path d={`M${x} -${up}v${up + down}`} />
      <path transform={`translate(${x} 0) scale(${size})`} vectorEffect="non-scaling-stroke" d="M-1 -1L1 1M1 -1L-1 1" />
    </g>)}
    {greetings.map((pair, i) => {
      const rule = print && rules.find(r => r.row === i);
      return <g key={i} className="column-row" transform={`translate(0 ${(i - treeCenter) * pitch}) scale(${pitch / 83})`}>
        <Fold delay={180 + 165 * i}>{strands.map((copy, j) => <Verse key={j} line={copy[i]} row={i} index={j} />)}</Fold>
        <g className="column-side-copy" aria-hidden="true">
          {pair.map((text, j) => {
            const tag = rule && rule.side === (j ? 1 : -1);
            return <g key={j} className={(j ? 'right' : 'left') + (j && i % 2 === 0 ? ' column-copy-italic' : '')}>
              <text textAnchor={j ? 'start' : 'end'} dominantBaseline="central" className={tag ? 'gift-tag' : undefined}>
                <tspan className={tag ? undefined : `column-copy-tone-${i % 3 === 2 - j ? 1 : 0}`}>{tag ? rule.label : text}</tspan>
              </text>
            </g>;
          })}
        </g>
      </g>;
    })}
  </g>;
}

export function nightClock(stage: HTMLElement, period: number, pitch: number) {
  const groups = Array.from(stage.querySelectorAll<SVGGElement>('.strands .column-row'));
  const rows = groups.map((row, i) => {
    const faces = Array.from(row.querySelectorAll<SVGGElement>('.verse'), prepareFace);
    const frame = prepareFold(row.querySelector<SVGGElement>('.fold')!, period, 3970,
      (index, age, peak, still) => faces[index]?.(age, peak, still));
    const left = row.querySelector('.left')!, right = row.querySelector('.right')!;
    const arm = stage.querySelector(`.print-rule[data-row="${i}"] .rule-arm`);
    const labelWidth = row.querySelector<SVGTextElement>('.gift-tag')?.getComputedTextLength() ?? 0;
    return (time: number, still: boolean) => {
      const edge = frame(time, still) + 24;
      set(left, 'transform', `translate(${-edge} 0)`);
      set(right, 'transform', `translate(${edge} 0)`);
      if (arm) set(arm, 'd', `M${(edge + labelWidth + 16) * pitch / 83} 0H750`);
    };
  });
  const sparks = Array.from(stage.querySelectorAll('.sparks text'), (node,i) => {
    const angle = i * 2.39996 + .34 * Math.sin(i * 19);
    const range = 47 + (i * 37 % 89);
    const lag = (i % 3) / 3 + .19 * Math.sin(i * 8);
    return (time: number) => {
      const t = (time / 4100 + lag + 1) % 1;
      // Keep the upward sparks clear of the year, including on the wide plate.
      const reach = Math.sin(angle) < -.6 ? Math.min(range, pitch < 83 ? 23 : 56) : range;
      const r = 25 + reach * t;
      const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
      const visibility = y > 26 && Math.abs(x) < 62 ? .12 : .93;
      set(node, 'transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')');
      set(node, 'opacity', (visibility * Math.sin(t * Math.PI)).toFixed(2));
    };
  });
  return (time: number, still: boolean) => {
    rows.forEach(frame => frame(time, still));
    sparks.forEach(frame => frame(time));
  };
}
