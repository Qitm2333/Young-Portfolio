import { Fold, set } from './fold';

// In both studies each packet is a real fold, measured again for each verse.
const parcels = [
  ['to', 'for', 'dear'],
  ['you,', 'you,', 'snow,'],
  ['a key', 'a seat', 'please'],
  ['to the door', 'by the fire', 'stay a while.'],
  ['i left unlocked', 'and the last', 'we’ve only just'],
  ['so you could come in', 'slice of apple cake.', 'learned to write our'],
  ['without waking the dog.', 'i saved you the corner.', 'names in your margins.'],
];
const orchard = [
  ['one', 'you', 'one'],
  ['bite', 'said', 'last'],
  ['of an 🍎', 'bring a', 'little'],
  ['and we’re', 'little ☀️', '🍒 left on'],
  ['back in the', 'back with you', 'the plate and'],
  ['kitchen again,', 'so i put two', 'two teaspoons,'],
  ['your red scarf 🧣', 'small 🍊 in the', 'one for each of us.'],
  ['on the chair, your', 'pockets of my coat', 'you cut the 🌙'],
  ['hands warm from the', 'and carried december', 'in half and gave me'],
  ['oven, mine full of ❄️.', 'home in both hands.', 'the side with the stem.'],
];

function Knot({ x, y, size }: { x: number; y: number; size: number }) {
  return <g transform={'translate(' + x + ' ' + y + ')'}>
    <g className="knot" transform={'scale(' + size + ')'}>
      <path fill="currentColor" d="M0 -1 L.061 -.17 .66 -.66 .17 -.061 1 0 .17 .061 .66 .66 .061 .17 0 1 -.061 .17 -.66 .66 -.17 .061 -1 0 -.17 -.061 -.66 -.66 -.061 -.17Z" />
    </g>
  </g>;
}

function Message({ words, row, scale }: { words: string[]; row: number; scale: number }) {
  return <g transform={'scale(' + scale + ')'}><g data-gap="0" data-message={scale}>
    <Fold delay={140 + row * 130}>{words.map((line, i) => <text key={i} textAnchor="middle" dominantBaseline="central">
      {line.split(/(\p{Extended_Pictographic}\uFE0F?)/u).map((part,j) => <tspan key={j} className={j % 2 ? 'fruit' : undefined}>{part}</tspan>)}
    </text>)}</Fold>
  </g></g>;
}

const paper = ['#fff7de', '#ff352c', '#181817', '#fff7de', '#ff352c', '#181817', '#fff7de'];
const ink = ['#19261e', '#fff7de', '#ff5142', '#17241b', '#161915', '#fff7de', '#e82d24'];
function Wrapped() {
  return <g className="wrapped-tree">
    <g color="#fff7de"><Knot x={0} y={-577} size={76} /></g>
    {parcels.map((words,i) => {
      const w = 136 + i * 58, side = i % 2 ? -1 : 1;
      const knot = i === 0 ? 26 : 39;
      return <g key={i} className="parcel" color={ink[i]} transform={'translate(0 ' + (i * 144 - 420) + ')'}>
        <rect x={-w} y={-69} width={w*2} height={138} rx="21" fill={paper[i]} />
        <g transform={'scale(' + side + ' 1)'}>
          <path className="thread" stroke="currentColor" strokeWidth="3.5" />
          <path d={'M' + (w-knot) + ' -69v138'} stroke="currentColor" strokeWidth="3.5" />
          <Knot x={w-knot} y={0} size={knot - 9} />
        </g>
        <Message words={words} row={i} scale={i === 0 ? .94 : i < 3 ? 1 : 1.06} />
      </g>;
    })}
    <path stroke="#ff4638" strokeWidth="7" d="M-19 511v82M0 511v82M19 511v82" />
  </g>;
}

const petals = [
  [-40,-384,86,220,-24,0],[72,-291,82,183,-15,2],[-104,-210,96,225,25,1],
  [113,-125,98,245,-34,0],[-66,-30,110,240,22,0],[198,25,79,222,-33,1],
  [-209,89,94,194,37,2],[-114,181,84,216,32,1],[80,190,138,310,-23,2],
  [250,235,112,260,-35,0],[-288,334,110,238,44,0],[17,376,155,205,-14,0],
  [337,395,100,180,-39,1],[-175,414,103,190,21,2],
];
function Sorbet() {
  return <g className="sorbet-tree" color="#06452e">
    <defs>{['#ff258a','#008e54','#fff314'].map((color,i) => <radialGradient id={'wash'+i} key={i}>
      <stop stopColor={color}/><stop offset=".42" stopColor={color} stopOpacity=".84"/><stop offset="1" stopColor={color} stopOpacity="0"/>
    </radialGradient>)}</defs>
    <g className="wash">{petals.map(([x,y,rx,ry,a,c],i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry}
      transform={'rotate(' + a + ' ' + x + ' ' + y + ')'} fill={'url(#wash' + c + ')'} />)}</g>
    <g color="#ff207c"><Knot x={0} y={-587} size={70} /></g>
    {orchard.map((words,i) => <g key={i} transform={'translate(0 ' + (-450 + i * 102) + ')'}>
      <Message words={words} row={i} scale={1.25} />
    </g>)}
    <g color="#0b6747"><text y={575} className="stem">|||</text></g>
  </g>;
}

export function PaperTree({ ribbon, landscape }: { ribbon: boolean; landscape: boolean }) {
  return <g transform={landscape ? 'scale(.84)' : undefined}>{ribbon ? <Wrapped /> : <Sorbet />}</g>;
}

export function paperClock(host: Element) {
  const threads = Array.from(host.querySelectorAll('.parcel'), parcel => {
    const w = Number(parcel.querySelector('rect')!.getAttribute('width')) / 2;
    const thread = parcel.querySelector('.thread')!;
    const row = parcel.querySelector<SVGGElement>('[data-message]')!;
    return () => {
      const gap = Number(row.dataset.half) * Number(row.dataset.message) + 8;
      set(thread, 'd', 'M-' + w + ' 0H-' + gap + ' M' + gap + ' 0H' + w);
    };
  });
  const wash = host.querySelector('.wash');
  return (ms: number) => {
    threads.forEach(draw => draw());
    if (wash) set(wash, 'transform', 'rotate(' + (2.3 * Math.sin(ms / 2100)).toFixed(2) + ')');
  };
}
