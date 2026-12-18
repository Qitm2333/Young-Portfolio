import { Fold } from './fold';
import { Verse } from './Night';

export const editions = [
  { id: 'advent', key: 'G', en: 'Advent', zh: '倒数日历' },
  { id: 'carol', key: 'H', en: 'Carol', zh: '合唱' },
  { id: 'crystal', key: 'I', en: 'Crystal', zh: '雪晶' },
  { id: 'baubles', key: 'J', en: 'Baubles', zh: '挂饰' },
  { id: 'last-train', key: 'K', en: 'Last train', zh: '末班车' },
  { id: 'unspool', key: 'L', en: 'Unspool', zh: '拆丝带' },
  { id: 'dear', key: 'M', en: 'For two', zh: '两个人' },
  { id: 'switch', key: 'G', en: 'Switch', zh: '圣诞开关' },
  { id: 'class', key: 'H', en: 'Class', zh: '冬日类' },
  { id: 'async', key: 'I', en: 'Async / Await', zh: '异步雪夜' },
] as const;
type Edition = typeof editions[number]['id'];
export const isEdition = (value: string): value is Edition => editions.some(item => item.id === value);
export const activeEditions = editions.filter(item => ['last-train', 'switch', 'class', 'async'].includes(item.id)).map(item => item.id === 'last-train' ? { ...item, key: 'F' } : item);
export const archivedEditions = editions.filter(item => !['last-train', 'switch', 'class', 'async'].includes(item.id)).map(item => ({ ...item, number: '99-' + item.key }));
export const isArchivedEdition = (value: string) => archivedEditions.some(item => item.id === value);

// Three readings per print. The same small vocabulary changes function with
// its position: a day, a note, a branch, a bead, a destination or a line of verse.
const poems = {
  advent: [
    'one|little|star|stays|up|to|see|the|first|snow|two|warm|hands|catch|it|we|let|it|melt|and|make|a|wish|for|you',
    'five|more|nights|to|go|four|small|bells|ring|out|three|old|songs|we|know|two|wool|socks|one|fire|and|here|you|are|♡',
    'in|the|hush|of|dawn|a|fox|runs|past|us|its|tail|a|red|scarf|we|hold|our|breath|and|wish|it|safe|steps|home',
  ],
  carol: [
    'ding|dong|ding|♪|la|la|la|snow|sing|it|with|me',
    'one|two|rest|♪|soft|slow|high|low|once|more|in|time',
    'shh|listen|♪|♪|here|come|the|bells|ring|out|for|you',
  ],
  crystal: [
    'six|arms|one|wish|for|each|stay|here|just|one|more|night',
    'no|two|ever|fall|the|same|cold|nose|warm|hands|red|ears',
    'all|the|way|from|the|sky|a|star|in|your|open|palm',
  ],
  baubles: [
    'a|tiny|house|lit|up|my|first|winter|(っ˘ᵕ˘)っ|home|again|♡|a|paper|moon|for|you',
    'a|red|scarf|for|me|a|small|corner|of the sky|kept|for|us|a|glass|star|for|you',
    'a|soft|knock|at|six|I|kept|a seat|by the fire|just|for|you|a|bell|rings|at|six',
  ],
  'last-train': [
    'first snow|the bakery|main street|north bridge|your window|home (っ˘ᵕ˘)っ',
    'platform 3|the red roof|pine hill|the old rink|two lights|your arms ♡',
    'snow again|the river|fir trees|the last hill|warm lights|our front door',
  ],
  unspool: [
    'a loose end|pull gently|round the corner|one more turn|inside a small box|another small box|and inside that|(づ◡‿◡)づ|a hug, at last',
    'from my sleeve|across the table|past the cups|over the cat|under the door|down the stairs|through the snow|up to your sleeve|a red thread ♡',
    'start here|make a loop|hold it still|a second loop|tuck this end in|pull together|straighten the bow|write your name|let go (っ˘ᵕ˘)っ',
  ],
  dear: [
    'you|me|your scarf|my coat|one room for two|a little closer|our noses touch|like this|♡',
    'one|two|your cup|my cup|the kettle sings|you sip first|I take the next|(˶>﹏<˶)|♡',
    'here|there|your sky|my sky|one star between us|we both look up|at midnight|and wave|♡',
  ],
  switch: [
    'leave one light|wrap one more|send a star|keep it warm|come inside',
    'ring the bells|open it slow|wish on snow|save a seat|stay together',
    'follow the glow|make room|hold this wish|pour cocoa|find me home',
  ],
  class: [
    'fir|candlelight|red ribbon|gather close|for you',
    'pine|warm hearth|small gift|stay awhile|together',
    'evergreen|starlight|a kind note|make room|come home',
  ],
  async: [
    'the snow|softly|bells ring|one wish|home',
    'midnight|quietly|songs rise|stars open|together',
    'last train|slowly|lights lead|wait for you|safe home',
  ],
} satisfies Record<Edition, string[]>;
export function editionLabel(id: Edition, i: number) {
  return poems[id][i].replaceAll('|', ' ');
}

function Mark({ x, y, size = 12 }: { x: number; y: number; size?: number }) {
  return <path className="register" transform={`translate(${x} ${y}) scale(${size})`} d="M-1 -1L1 1M-1 1L1 -1M0 -1.7V1.7" />;
}
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const number = (i: number) => String(i).padStart(2, '0');
const readings = Object.fromEntries(editions.map(({ id }) => [id, poems[id].map(line => line.split('|'))])) as Record<Edition, string[][]>;

// Keep each row transform in page coordinates so the paper wind can use
// its actual position and direction, even for a turned snow crystal.
export function NewPrint({ id, pitch: p }: { id: Edition; pitch: number }) {
  const wide = p === 81;
  const side = wide ? 620 : 470;
  const gift = (i: number, x: number, y: number, scale: number, delay: number, angle = 0) =>
    <g key={i} className="column-row" transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      {id === 'carol' && <rect className="staff-rest" y={-40} height={80} rx={14} />}
      <Fold gift delay={160 + delay}>
        {readings[id].map((words, index) => <Verse key={index} line={words[i]} row={i} index={index} />)}
      </Fold>

    </g>;
  const edge = (y: number, gap = 0) => <g className="print-rule">
    <path d={`M-760 ${y}H${-gap} M${gap} ${y}H760`} /><Mark x={-side} y={y} /><Mark x={side} y={y} />
  </g>;
  const caption = (text: string, y: number) => <text className="print-caption" textAnchor="middle" dominantBaseline="central" y={y}>{text}</text>;
  const header = edge(-5 * p, 60);
  const bottom = edge(5 * p);
  switch (id) {
    case 'advent': {
      const step = side * 2 / 5;
      return <>{header}{series(5).map(row => <g key={row}>
        {edge((row * 2 - 3) * p)}
        {series(5).map(col => {
          const i = row * 5 + col, x = (col - 2) * step, y = (row - 2) * 2 * p;
          return <g key={i} className={i === 24 ? 'last-day' : undefined}>
            <text className="print-index" x={x - step * .42} y={y - 35}>{number(i + 1)}</text>
            {gift(i, x, y + 12, wide ? .9 : .74, i * 97)}
          </g>;
        })}
      </g>)}</>;
    }
    case 'carol': {
      const steps = [[1, -1, 0, -2], [-1, 0, 1, 2], [0, 1, -1, 0]];
      return <>{series(3).map(k => {
        const y = (k - 1) * 3.36 * p, unit = p * .44;
        return <g key={k}>
          <g className="print-rule">{series(5).map(j => <path key={j} className={j === 2 ? 'staff-mid' : 'staff'} d={`M-760 ${y+(j-2)*unit}H760`} />)}
            <path d={`M${-side} ${y-2*unit}v${4*unit} M${side} ${y-2*unit}v${4*unit} m-9 0v${-4*unit}`}/><Mark x={-side} y={y} />
          </g>
          {steps[k].map((note, j) => gift(k*4+j, (j-1.5)*side*.48, y+note*unit, .83, 815*k + [0, 190, 340, 605][j]))}
          {caption(['on the first beat, snow on the roof', 'on the second, a foot on the stair', 'on the third, your voice in the hall'][k], y + p * 1.62)}
        </g>;
      })}</>;
    }
    case 'crystal': {
      const radius = p * 4.9;
      return <><EdgeNotes pitch={p} kind="crystal" />{series(6).map(i => {
        const a = i * Math.PI / 3, angle = i * 60 - 90 + (i > 3 ? 180 : 0);
        return <g key={i}>
          <g className="print-rule" transform={`rotate(${i*60})`}>
            <path d={`M0 -48V-61 M0 -210V-240 M-85 -318L0 -240L85 -318 M-49 -255L0 -210L49 -255 M0 -406V${-radius-12}`} />
            <Mark x={0} y={-radius-12} />
          </g>
          {[136, 326].map((d, k) => gift(i + k*6, Math.sin(a)*d, -Math.cos(a)*d, .59, k * 790 + (i%3)*165 + (i>2 ? 75 : 0), angle))}
        </g>;
      })}</>;
    }
    case 'baubles': {
      return <>{header}<EdgeNotes pitch={p} kind="baubles" />{[-1,0,1].map((s,k) => {
        const x = s * side * .75, y = [-102,128,-166][k], r = s ? 144 : 210;
        const top = y-r;
        return <g key={k}>
          <g className="print-rule">
            <path d={`M${x} ${-5*p+(s?0:58)}V${top-22}m-20 22v-22h40v22`} />
            <circle cx={x} cy={y} r={r}/><Mark x={x} y={top-65}/>
          </g>
          {series(s ? 5 : 7).map(j => gift([0,5,12][k]+j,x,y+(j-(s?2:3))*(s?50:57),s ? .61 : .72,k*530 + j*140))}
        </g>;
      })}{bottom}</>;
    }
    case 'switch': {
      const rows = [
        { code: 'switch (winterWish) {', value: -1, note: '' },
        { code: 'case \"snow\":', value: 0, note: '// porch light' },
        { code: 'case \"eve\":', value: 1, note: '// gentle hands' },
        { code: 'case \"star\":', value: 2, note: '// wish on snow' },
        { code: 'case \"home\":', value: 3, note: '// spare key' },
        { code: 'default:', value: 4, note: '// warm inside' },
        { code: '}', value: -1, note: '' },
      ];
      return <>{header}{rows.map((line, i) => {
        const y = (i-3)*.9*p;
        return <g key={i}>
          <text className="print-code" x={-430} y={y} dominantBaseline="central">{line.code}</text>
          {line.value >= 0 && <>{gift(line.value, 0, y, .78, line.value*185)}
            <text className="print-comment" x={230} y={y} dominantBaseline="central">{line.note}</text></>}
        </g>;
      })}{bottom}</>;
    }
    case 'class': {
      const rows = [
        { code: 'class ChristmasWish {', value: -1, note: '' },
        { code: 'tree =', value: 0, note: '// keep it green' },
        { code: 'light =', value: 1, note: '// by the window' },
        { code: 'gift =', value: 2, note: '// tied by hand' },
        { code: 'share() =', value: 3, note: '// make room' },
        { code: 'return', value: 4, note: '// for everyone' },
        { code: '}', value: -1, note: '' },
      ];
      return <>{header}{rows.map((line, i) => {
        const y = (i-3)*.9*p;
        return <g key={i}>
          <text className="print-code" x={-350} y={y} dominantBaseline="central">{line.code}</text>
          {line.value >= 0 && <>{gift(line.value, 0, y, .78, line.value*185)}
            <text className="print-comment" x={230} y={y} dominantBaseline="central">{line.note}</text></>}
        </g>;
      })}{bottom}</>;
    }
    case 'async': {
      const rows = [
        { before: 'async function christmasEve() {', value: -1, note: '' },
        { before: 'await', value: 0, note: '// overnight' },
        { before: 'await', value: 1, note: '// at the window' },
        { before: 'await', value: 2, note: '// at midnight' },
        { before: 'return', value: 3, note: '// by morning' },
        { before: '}', value: -1, note: '' },
      ];
      return <>{header}{rows.map((line, i) => {
        const y = (i-2.5)*1.08*p;
        return <g key={i}>
          <text className="print-code" x={-350} y={y} dominantBaseline="central">{line.before}</text>
          {line.value >= 0 && <>{gift(line.value, 0, y, .78, line.value*210)}
            <text className="print-code" x={165} y={y} dominantBaseline="central">;</text>
            <text className="print-comment" x={230} y={y} dominantBaseline="central">{line.note}</text></>}
        </g>;
      })}{bottom}</>;
    }
    case 'last-train': {
      const x = -side*.57;
      return <>{header}
        {caption('24 DEC   /   NIGHT SERVICE   /   25 DEC', -4.2*p)}
        <g className="print-rule"><path d={`M${x} ${-3*p}V${3*p} M-740 ${3.95*p}H740`} strokeDasharray="4 8"/></g>
        {['22:35','22:48','23:02','23:21','23:54','00:00'].map((time,i) => {
          const y = (i-2.5)*1.2*p;
          return <g key={time}>
            <g className="print-rule"><Mark x={x} y={y}/></g>
            <text className="train-time" x={x-52} y={y} textAnchor="end" dominantBaseline="central">{time}</text>
            {gift(i, side*.22, y, .96, i*390)}
            <text className="print-index" x={side} textAnchor="end" y={y+10}>{number(6-i)}</text>
          </g>;
        })}
        {caption('01 passenger    ·    one way    ·    seat 25',4.65*p)}
      </>;
    }
    case 'unspool': {
      const d = side - 66;
      return <>{header}
        <g className="print-rule">{series(8).map(i=>{
          const s = i%2 ? -1 : 1;
          return <path key={i} d={`M${s*d} ${(i-4)*p}a${p/2} ${p/2} 0 0 ${s>0?1:0} 0 ${p}`}/>;
        })}<Mark x={-d} y={-4*p}/><Mark x={d} y={4*p}/></g>
        {series(9).map(i => {
          const x = Math.sin((i-2)*1.24)*70;
          return <g key={i} className="column-row" transform={`translate(${x} ${(i-4)*p})`}>
            <g className="print-rule" data-spool={d} data-x={x}><path className="strand"/></g>
            <Fold gift delay={180+i*236}>{readings[id].map((words,index) => <Verse key={index} line={words[i]} row={i} index={index} />)}</Fold>
          </g>;
        })}{bottom}</>;
    }
    case 'dear': {
      return <>{header}
        {[-1,1].map((s,k) => <g key={k}>
          {gift(k, s*195, -3.43*p, 1.1, k*145)}
          {gift(k+2, s*214, -2.33*p, 1.04, 350+k*145)}
        </g>)}
        {series(5).map(i => gift(i+4,0,(i-1)*1.2*p,[1.14,1.04,1,.99,1.12][i],735+i*312))}
        <g className="print-rule">{[-1,1].map(s=><g key={s} transform={`scale(${s} 1)`}>
          <path d="M0 -201C145 -525 550 -298 392 -6Q330 112 0 373"/>
          <Mark x={391} y={-6}/>
        </g>)}</g>
      </>;
    }
  }
}

function EdgeNotes({ pitch, kind }: { pitch: number; kind: 'crystal' | 'baubles' }) {
  const crystal = kind === 'crystal';
  const copy = crystal ? ['on the tip of my mitten', 'before it melts', 'one breath held still', 'all the way down', 'a little colder now', 'through the glass', 'almost a star', 'just for a moment', 'look closely']
    : ['a little light', 'caught in the glass', 'our window', 'a reflection', 'from the street', 'the whole room', 'upside down', 'on a red thread', 'in december'];
  const inset = crystal ? [170, 370, 420, 280, 164, 280, 420, 370, 170] : [220, 535, 535, 535, 535, 260, 260, 220, 135];
  if (!crystal && pitch === 81) inset.fill(644, 0, 5);
  return <g className="column-margin-copy" aria-hidden="true">{copy.map((text,i) => <g key={i} transform={'translate(0 ' + (i-4)*pitch + ')'}>
    <text textAnchor="end" x={-inset[i]} dominantBaseline="central"><tspan className="column-copy-tone-0">{text}</tspan></text>
    <text x={inset[i]} className="column-copy-italic" dominantBaseline="central"><tspan className="column-copy-tone-0">{copy[(i+5)%copy.length]}</tspan></text>
  </g>)}</g>;
}
