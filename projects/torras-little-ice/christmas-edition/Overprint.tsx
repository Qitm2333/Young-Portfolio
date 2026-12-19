import { activeEditions, archivedEditions, editionLabel, isEdition, NewPrint } from './NewPrint';
import { codeLayouts } from './CodeStudies';
import { isPaper, paperLabel, paperLayouts } from './PaperPrint';
import { Fold } from './fold';
import { nightStrands, SeasonalCopy, Verse } from './Night';

export const layouts = [
  { id: 'tree', key: 'A', en: 'Tree', zh: '圣诞树' },
  { id: 'letter', key: 'B', en: 'Letter', zh: '一封信' },
  { id: 'wreath', key: 'C', en: 'Wreath', zh: '花环' },
  ...paperLayouts,
  ...activeEditions,
  ...codeLayouts,
] as const;
export const archivedLayouts = archivedEditions;
export const isArchivedLayout = (id: string) => archivedLayouts.some(item => item.id === id);
export type Layout = typeof layouts[number]['id'] | typeof archivedLayouts[number]['id'];
type Wishes = [string, string, string];

// Each insert must complete the same sentence in all three readings.
const letter: [number, string, Wishes, string][] = [
  [-110, 'Dear', ['you', 'old friend', 'sleepyhead'], '—'],
  [72, 'I left', ['a light', 'the key', 'a lantern'], 'by the door.'],
  [-64, 'Please come', ['quietly', 'on tiptoe', 'slowly'], 'inside.'],
  [108, 'The cat is', ['asleep', 'dreaming', 'curled up'], 'again.'],
  [0, 'I saved', ['a seat by the fire', 'the last cookie', 'a little snow'], 'for you.'],
  [-96, 'And', ['a warm cup', 'a slice of pie', 'a red scarf'], 'too.'],
  [78, 'Here’s', ['a hug (っ˘ᵕ˘)っ', 'a hug (づ◡‿◡)づ', 'a kiss (˶>﹏<˶)'], 'from me.'],
  [0, 'Stay', ['a little longer', 'until morning', 'for one song'], 'this time.'],
  [130, 'With', ['love', 'all my love', 'love, always'], '— me.'],
];
const wreath: Wishes[] = [
  ['one', 'ring', 'soft'], ['star', 'out', 'snow'], ['two', 'the', 'warm'], ['bells', 'old', 'hands'],
  ['three', 'ring', 'cold'], ['winks', 'in', 'nose'], ['four', 'the', 'red'], ['hugs', 'new', 'cheeks'],
  ['five', 'one', 'hot'], ['kisses', 'more', 'cocoa'], ['for', 'wish', 'for'], ['you', '♡', 'two'],
];
const centre: Wishes[] = [
  ['make', 'midnight', 'come'], ['a wish', 'again', 'closer'], ['(っ˘ᵕ˘)っ', '(˶>﹏<˶)', '(づ◡‿◡)づ'],
];
export function posterLabel(layout: Layout, i: number) {
  if (isEdition(layout)) return editionLabel(layout, i);
  if (isPaper(layout)) return paperLabel(layout, i);
  if (layout === 'tree') return nightStrands[i].join(' ');
  if (layout === 'letter') return letter.map(([, l, words, r]) => [l, words[i], r].join(' ')).join(' ');
  return [...wreath, ...centre].map(words => words[i]).join(' ');
}

function Insert({ words, order, row }: { words: Wishes; order: number; row: number }) {
  return <Fold gift delay={180 + order * 165}>{words.map((line, index) => {
    const emphasis = line.split(' ').reverse().find(word => !word.includes('(') && !/^(a|the|of|by|up|always)$/.test(word));
    return <Verse key={index} line={line} row={row} index={index} emphasis={emphasis} />;
  })}</Fold>;
}

function Cross({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M-15 -15L15 15M-15 15L15 -15M0 -37V37" />;
}

// Read the asides from the edge nearest the fold, on alternate sides.
const letterLeft: Record<number, string> = { 2: 'window', 7: 'radio' };
const letterRight: Record<number, string> = { 0: 'late', 5: 'first snow' };
const marginalia = [
  'the first snow of december', 'a name in familiar handwriting', 'a soft knock at the window',
  'somewhere the kettle sings', 'late on christmas eve', 'waiting at the station',
  'a mitten left on the stairs', 'one more song on the radio', 'the long way home',
];
function Letter({ pitch }: { pitch: number }) {
  return <>
    <g className="print-rule">
      <path d={`M-740 ${-5*pitch}H-62 M62 ${-5*pitch}H740 M-740 ${5*pitch}H740`} />
      <Cross x={-478} y={-5*pitch} /><Cross x={478} y={5*pitch} />
    </g>
    {letter.map(([x, left, words, right], i) => <g key={i} className="column-row" transform={`translate(${x} ${(i-4)*pitch})`}>
      <Insert words={words} order={i} row={i} />
      <g className="column-side-copy">
        <g className="left"><text textAnchor="end" dominantBaseline="central">
          <tspan className="column-copy-tone-0"><SeasonalCopy text={marginalia[i]} focus={letterLeft[i]} />. </tspan><tspan className="letter-voice">{left}</tspan>
        </text></g>
        <g className="right column-copy-italic"><text dominantBaseline="central">
          <tspan className="letter-voice">{right}</tspan><tspan className="column-copy-tone-0"> <SeasonalCopy text={marginalia[(i+4)%9]} focus={letterRight[i]} />.</tspan>
        </text></g>
      </g>
    </g>)}
  </>;
}

function Wreath({ pitch }: { pitch: number }) {
  const radius = pitch * 4.18;
  const outer = radius + 34;
  return <>
    <g className="print-rule">
      {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
        <path d={`M${outer+48} 0H740 M52 ${-2*pitch}H165`} />
        <Cross x={outer+74} y={0} />
      </g>)}
    </g>
    {wreath.map((words, i) => <g key={i} className="column-row ring-word"
      transform={`rotate(${i*30}) translate(0 ${-radius}) rotate(${i>3 && i<9 ? 180 : 0}) scale(.72)`}>
      <Insert words={words} order={i * .72} row={i} />
    </g>)}
    {centre.map((words, i) => <g key={i} className="column-row" transform={`translate(0 ${(i-1)*pitch}) scale(1.14)`}>
      <Insert words={words} order={8.7+i} row={i+2} />
    </g>)}
  </>;
}

export function Overprint({ layout, pitch }: { layout: Exclude<Layout, 'tree'>; pitch: number }) {
  return <g className={'strands poster-' + layout}>
    {isEdition(layout) ? <NewPrint id={layout} pitch={pitch} /> : layout === 'letter' ? <Letter pitch={pitch} /> : <Wreath pitch={pitch} />}
  </g>;
}
