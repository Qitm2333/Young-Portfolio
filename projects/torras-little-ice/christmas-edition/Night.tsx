import { Fold, prepareFold, set } from './fold';

export const nightPeriod = 10500;
export const strands = [
  [
    "a", "star", "falls", "softly,",
    "a whisper", "hi (｡•ᴗ•｡)✧", "on my sleeve,", "one stop to go.",
    "a light upstairs,", "a face at the glass,", "a mitten waving back,", "the front door opens wide",
    "before i can find my keys.", "there you are in the doorway,", "a red ribbon tied in your hair,", "two little snowdrifts on the step",
    "where you left your slippers for me.",
  ],
  [
    "we", "met", "under", "a clock",
    "at 11:58.", "hi (づᴗ•)づ", "two minutes,", "to christmas.",
    "you had a parcel,", "i had cold fingers.", "you put the box down", "and took both my hands.",
    "a bell rang just behind us,", "and for the first time ever,", "neither of us looked up to see", "the hands of that old station clock",
    "meet at midnight, just like our hands.",
  ],
  [
    "oh", "look", "snow!", "so soft",
    "so quiet.", "shhhh (˘ᴗ˘)✧", "no footsteps,", "no need to rush.",
    "the town can wait", "for one more song,", "a last bite of cake,", "the end of this story,",
    "the longer way back home,", "past all the sleeping houses,", "under a sky full of small stars", "that look like tiny gold asterisks",
    "at the end of a handwritten letter.",
  ],
];
export const palettes = [
  { id: 'pine', zh: '松针', en: 'Pine', paper: '#102b26', ink: '#e9f4df', edge: '#77c6a4', accent: '#ff9277', light: '#ffe2a1', snow: '#bce4dc' },
  { id: 'lake', zh: '冰湖', en: 'Lake', paper: '#192852', ink: '#dce9ff', edge: '#869fef', accent: '#78f1e6', light: '#ffcddd', snow: '#c7e9ff' },
  { id: 'berry', zh: '莓果', en: 'Berry', paper: '#541c35', ink: '#fff0da', edge: '#f68a94', accent: '#ffba75', light: '#ffd7ce', snow: '#ffd9e2' },
  { id: 'paper', zh: '暖纸', en: 'Paper', paper: '#faf5e9', ink: '#2e4b40', edge: '#58846c', accent: '#b32f39', light: '#a05b12', snow: '#557b8b' },
] as const;

// One lit phrase moves from side to side as the tree opens, like a garland.
function Tokens({ line, row }: { line: string; row: number }) {
  const parts = line.split(' ');
  const focus = Math.round((parts.length - 1) * (.5 + .5 * Math.sin(row * 1.35)));
  return <>{parts.map((word, i) => {
    const face = word.includes('(');
    const tone = face ? 'expression' : i === focus ? (row % 3 === 0 ? 'glint' : 'lit-word') : '';
    return <tspan key={i} className={tone}>{i ? ' ' : ''}{word}</tspan>;
  })}</>;
}
export function Strands({ pitch }: { pitch: number }) {
  return <g className="strands">
    {strands[0].map((_, i) => <g key={i} className="column-row"
      transform={'translate(0 ' + (i - 8) * pitch + ') scale(' + pitch/83 + ')'}>
      <Fold delay={180 + 113 * i}>{strands.map((copy, j) =>
        <text key={j} dominantBaseline="central" textAnchor="middle"><Tokens line={copy[i]} row={i} /></text>
      )}</Fold>
    </g>)}
  </g>;
}

export function nightClock(stage: HTMLElement, period: number) {
  const groups = Array.from(stage.querySelectorAll<SVGGElement>('.strands .fold'));
  const rows = groups.map(node => prepareFold(node, period, 3970));
  const sparks = Array.from(stage.querySelectorAll('.sparks text'), (node,i) => {
    const angle = i * 2.39996 + .34 * Math.sin(i * 19);
    const range = 47 + (i * 37 % 89);
    const lag = (i % 3) / 3 + .19 * Math.sin(i * 8);
    return (time: number) => {
      const t = (time / 4100 + lag + 1) % 1;
      const r = 25 + range * t;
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
