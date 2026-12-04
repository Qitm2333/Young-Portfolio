/** Running copy is the material being displaced, rather than a caption. */
const COPY = [
  ['let the day find its own rhythm', '& leave a little room for surprise.'],
  ['one thing, then another', 'somewhere between here and there.'],
  ['no rush, nowhere else to be', 'a little coffee, a little daydream.'],
  ['if today feels like this', 'then maybe we can stay a while;'],
  ['from here to there and back', 'nothing stays in quite the same place.'],
  ['while the world keeps turning', 'we move a little differently;'],
  ['make room for the small things', 'for the things we almost missed.'],
  ['too many tabs, too many plans', 'take a breath, let something go.'],
  ['some days are made for wandering', 'some nights are made for doing nothing.'],
  ['follow the feeling, keep moving', 'somewhere, sometime, somehow.'],
  ['the moon, the ocean, somewhere', 'a butterfly, a bike, nowhere to be.'],
  ['a little less of everything', 'a little more room in between.'],
  ['begin again, a little differently', 'and see where the day takes us.'],
];

// A few fragments form a second, diagonal reading through the field.
// Their emphasis belongs to the copy, so it moves with the same brackets.
const EMPHASIS: [string, string][] = [
  ['own rhythm', ''], ['', 'somewhere'], ['no rush', ''], ['', 'stay a while'],
  ['', ''], ['keeps turning', ''], ['', 'almost missed'], ['too many tabs', 'take a breath'],
  ['', ''], ['keep moving', ''], ['', 'nowhere to be'], ['a little less', ''], ['', 'takes us'],
];
const TONES = [0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0];

function CopyFragment({ copy, emphasis, tone }: { copy: string; emphasis: string; tone: number }) {
  const at = emphasis ? copy.indexOf(emphasis) : -1;
  return <>
    <tspan className={`column-copy-tone-${tone}`}>{at < 0 ? copy : copy.slice(0, at)}</tspan>
    {at >= 0 && <><tspan className="column-copy-focus">{emphasis}</tspan>
      <tspan className={`column-copy-tone-${tone}`}>{copy.slice(at + emphasis.length)}</tspan></>}
  </>;
}

export function ColumnSideCopy({ index, restEdge }: { index: number; restEdge: number }) {
  const [left, right] = COPY[index];
  return <g className="column-side-copy">
    <g className="column-copy-left" transform={`translate(${-restEdge} 0)`}><text textAnchor="end" dominantBaseline="central">
      <CopyFragment copy={left} emphasis={EMPHASIS[index][0]} tone={TONES[index]} />
    </text></g>
    <g className={`column-copy-right${index % 3 === 1 ? ' column-copy-italic' : ''}`} transform={`translate(${restEdge} 0)`}><text dominantBaseline="central">
      <CopyFragment copy={right} emphasis={EMPHASIS[index][1]} tone={TONES[(index + 5) % TONES.length]} />
    </text></g>
  </g>;
}

export function ColumnMarginCopy({ height, pitch }: { height: number; pitch: number }) {
  return <g className="column-side-copy column-margin-copy">{[-2, -1, 13, 14].map((row, i) => <text key={row}
    x={-130 - i * 72} y={height / 2 + (row - 6) * pitch} dominantBaseline="central"
    className={i % 2 ? 'column-copy-italic' : undefined}>
    <tspan className="column-copy-tone-0">{`${COPY[(i * 3 + 1) % COPY.length].join(' ')} ${COPY[(i * 3 + 2) % COPY.length].join(' ')}`}</tspan>
  </text>)}</g>;
}
