import { useId } from 'react';
import { Fold } from './fold';
import { nightStrands, Verse } from './Night';

export const layouts = [
  { id: 'tree', key: 'A', en: 'Tree', zh: '圣诞树' },
  { id: 'letter', key: 'B', en: 'Letter', zh: '一封信' },
  { id: 'parcel', key: 'C', en: 'Parcel', zh: '礼盒' },
  { id: 'wreath', key: 'D', en: 'Wreath', zh: '花环' },
  { id: 'chorus', key: 'E', en: 'Carols', zh: '雪夜合唱' },
  { id: 'advent', key: 'F', en: 'Advent', zh: '倒数日历' },
] as const;
export type Layout = typeof layouts[number]['id'];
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
const parcel: Wishes[] = [
  ['two warm', 'a little', 'one last'], ['mittens', 'starlight', 'snowfall'],
  ['a folded', 'a pocket', 'a pair of'], ['letter', 'of bells', 'skates'],
  ['one red', 'a paper', 'a small'], ['ribbon', 'snowflake', 'compass'],
  ['a secret', 'a tiny', 'a quiet'], ['(˶>﹏<˶)', '(っ˘ᵕ˘)っ', '(づ◡‿◡)づ'],
  ['the last', 'a little', 'the first'], ['cookie', 'sunshine', 'footprint'],
  ['a jar of', 'a string', 'a pinch'], ['stardust', 'of lights', 'of frost'],
  ['a bit of', 'a cup of', 'a little'], ['midnight', 'cocoa', 'magic'],
  ['and one', 'and one', 'and one'], ['more hug', 'more wish', 'more kiss'],
];
const knot: Wishes = ['for you', 'open me', 'with love'];
const wreath: Wishes[] = [
  ['one', 'ring', 'soft'], ['star', 'out', 'snow'], ['two', 'the', 'warm'], ['bells', 'old', 'hands'],
  ['three', 'ring', 'cold'], ['winks', 'in', 'nose'], ['four', 'the', 'red'], ['hugs', 'new', 'cheeks'],
  ['five', 'one', 'hot'], ['kisses', 'more', 'cocoa'], ['for', 'wish', 'for'], ['you', '♡', 'two'],
];
const centre: Wishes[] = [
  ['make', 'midnight', 'come'], ['a wish', 'again', 'closer'], ['(っ˘ᵕ˘)っ', '(˶>﹏<˶)', '(づ◡‿◡)づ'],
];
export function posterLabel(layout: Layout, i: number) {
  if (layout === 'tree') return nightStrands[i].join(' ');
  if (layout === 'letter') return letter.map(([, l, words, r]) => [l, words[i], r].join(' ')).join(' ');
  if (layout === 'parcel') return [knot, ...parcel].map(words => words[i]).join(' ');
  if (layout === 'wreath') return [...wreath, ...centre].map(words => words[i]).join(' ');
  if (layout === 'chorus') return [...refrain, ...refrain].flatMap(words => words[i]).join(' ');
  return days.map(words => words[i]).join(' ');
}

function Insert({ words, order, row, big = false }: { words: Wishes; order: number; row: number; big?: boolean }) {
  return <Fold gift={big} delay={180 + order * 165}>{words.map((line, index) => {
    const emphasis = line.split(' ').reverse().find(word => !word.includes('(') && !/^(a|the|of|by|up|always)$/.test(word));
    return <Verse key={index} line={line} row={row} index={index} emphasis={emphasis} />;
  })}</Fold>;
}

function Cross({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M-15 -15L15 15M-15 15L15 -15M0 -37V37" />;
}

// Light type runs past the trim. Only the words touching a fold come into focus.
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
          <tspan className="column-copy-tone-0">{marginalia[i]}. </tspan><tspan className="letter-voice">{left}</tspan>
        </text></g>
        <g className="right column-copy-italic"><text dominantBaseline="central">
          <tspan className="letter-voice">{right}</tspan><tspan className="column-copy-tone-0"> {marginalia[(i+4)%9]}.</tspan>
        </text></g>
      </g>
    </g>)}
  </>;
}

function Parcel({ pitch }: { pitch: number }) {
  return <>
    <g className="print-rule">
      <path d={`M0 ${-4.43*pitch}V-54M0 54V${5*pitch}`} />
      <Cross x={-478} y={0} /><Cross x={478} y={0} />
    </g>
    <g className="column-row parcel-knot" transform="translate(0 0)">
      <Insert words={knot} row={0} order={0} />
      <g className="print-rule">
        <g className="left"><path d="M0 0H-740" /></g>
        <g className="right"><path d="M0 0H740" /></g>
      </g>
    </g>
    {parcel.map((words, i) => {
      const side = i % 2 ? 1 : -1;
      const line = Math.floor(i/2);
      const y = line < 4 ? line - 4 : line - 3;
      const order = Math.abs(y) * 1.55 + (side * y > 0 ? 0 : .7);
      return <g key={i} className="column-row" transform={`translate(${side * 197} ${y * pitch})`}>
        <Insert words={words} row={i} order={order} />
        <g className="column-side-copy"><g className={side < 0 ? 'left' : 'right column-copy-italic'}>
          <text dominantBaseline="central" textAnchor={side < 0 ? 'end' : 'start'}>
            <tspan className="column-copy-tone-0">{marginalia[i%9]}</tspan>
          </text>
        </g></g>
      </g>;
    })}
  </>;
}

function Wreath({ pitch }: { pitch: number }) {
  const path = useId();
  const radius = pitch * 4.18;
  const outer = radius + 78;
  return <>
    <defs><path id={path} d={`M0 ${-outer}a${outer} ${outer} 0 1 1 0 ${2*outer}a${outer} ${outer} 0 1 1 0 ${-2*outer}`} /></defs>
    <text className="wreath-copy" textLength={2*Math.PI*outer - 14}>
      <textPath href={'#'+path}>* a little light in every window * a little snow on every sill * all the way around the world * back to you again </textPath>
    </text>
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

// The large folds are the refrain. Quiet lines carry the small reply.
const refrain: Wishes[] = [
  ['HO', 'OH', 'HA'], ['on the roof', 'by the door', 'in the snow'],
  ['HO', 'OH', 'HA'], ['(っ˘ᵕ˘)っ', '(˶>﹏<˶)', '(づ◡‿◡)づ'], ['HO!', 'OH!', 'HA!'],
];
const lyrics = [['I heard it', 'at midnight.'], ['It sounded like', 'to me.']];

function Chorus({ pitch }: { pitch: number }) {
  return <>
    <g className="print-rule">
      <path d={`M-740 ${-5*pitch}H-65 M65 ${-5*pitch}H740 M-740 ${5*pitch}H740`} />
      <Cross x={440} y={-5*pitch} /><Cross x={-440} y={5*pitch} />
    </g>
    {refrain.map((words, i) => {
      const loud = i % 2 === 0;
      const x = [-136, 0, 158, 0, -42][i];
      const y = (i - 2) * pitch * 1.91;
      const scale = loud ? 2.8 : .95;
      const phrase = lyrics[(i-1)/2];
      return <g key={i} className={'column-row ' + (loud ? 'chorus-call' : 'chorus-reply')}
        transform={`translate(${x} ${y}) scale(${scale})`}>
        <Insert words={words} order={i*2} row={i} big={loud} />
        <g className="column-side-copy">
          {['left','right'].map((side, j) => <g key={side} className={side}>
            <text dominantBaseline="central" textAnchor={j ? 'start' : 'end'}>
              {loud ? <tspan className="echo">HO HO HO HO</tspan> : <>
                {!j && <tspan className="column-copy-tone-0">{marginalia[i]}. </tspan>}
                <tspan className="letter-voice">{phrase[j]}</tspan>
                {!!j && <tspan className="column-copy-tone-0"> {marginalia[i+2]}.</tspan>}
              </>}
            </text>
          </g>)}
        </g>
      </g>;
    })}
  </>;
}

const poems = [
  'all the way home / through the falling snow / i kept one star / safe inside my coat / until i found you / on a christmas eve',
  'we made one wish / beneath the first snow / then left our door / a little open still / so it could find / its way back home',
  'when the clocks sleep / the streets grow quiet / come and sit close / beside our little tree / there is one more / gift to open tonight',
].map(poem => poem.replaceAll(' / ', ' ').split(' '));
const days: Wishes[] = poems[0].map((_, i) => [poems[0][i], poems[1][i], poems[2][i]]);

function Advent({ landscape, pitch }: { landscape: boolean; pitch: number }) {
  const columns = landscape ? 6 : 4;
  const rows = days.length / columns;
  const cellWidth = landscape ? 225 : 245;
  const cellHeight = pitch * 9.55 / rows;
  const top = -rows * cellHeight / 2;
  const left = -columns * cellWidth / 2;
  const scale = landscape ? .88 : .96;
  return <>
    <g className="print-rule calendar-rules">
      {Array.from({length: rows + 1}, (_, i) => <g key={i} transform={`translate(0 ${top+i*cellHeight})`}>
        <path d={i ? 'M-740 0H740' : 'M-740 0H-60 M60 0H740'} />
        {Array.from({length:columns+1}, (_, j) => !i && j === columns/2 ? null :
          <g key={j} transform={`translate(${left+j*cellWidth} 0) scale(.45)`}><Cross x={0} y={0} /></g>)}
      </g>)}
    </g>
    {days.map((words, i) => {
      const col = i % columns, row = Math.floor(i / columns);
      const x = left + (col + .5)*cellWidth, y = top + (row + .5)*cellHeight;
      return <g key={i}>
        <text className="day-number" textAnchor="middle" dominantBaseline="central" x={x} y={y-cellHeight*.25}>
          {String(i+1).padStart(2,'0')}
        </text>
        <g className="column-row" transform={`translate(${x} ${y+cellHeight*.135}) scale(${scale})`}>
          <Insert words={words} row={i} order={i*.51} />
        </g>
      </g>;
    })}
  </>;
}

export function Overprint({ layout, pitch, landscape }: { layout: Exclude<Layout, 'tree'>; pitch: number; landscape: boolean }) {
  return <g className={'strands poster-' + layout}>
    {layout === 'letter' ? <Letter pitch={pitch} /> : layout === 'parcel' ? <Parcel pitch={pitch} /> : layout === 'wreath' ? <Wreath pitch={pitch} /> : layout === 'chorus' ? <Chorus pitch={pitch} /> : <Advent landscape={landscape} pitch={pitch} />}
  </g>;
}
