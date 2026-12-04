/** Running copy is the material being displaced, rather than a caption. */
const COPY = [
  ['let the day find its own rhythm,', '& leave a little room for surprise.'],
  ['one thing, then another;', 'somewhere between here and there.'],
  ['no rush, nowhere else to be.', 'a little coffee, a little daydream.'],
  ['if (today feels like this)', 'then maybe we can stay a while;'],
  ['from here to there and back,', 'nothing stays in quite the same place.'],
  ['while (the world keeps turning)', 'we move a little differently;'],
  ['make room for the small things,', 'for the things we almost missed.'],
  ['too many tabs, too many plans;', 'take a breath, let something go.'],
  ['some days are made for wandering,', 'some nights are made for doing nothing.'],
  ['follow the feeling, keep moving,', 'somewhere, sometime, somehow.'],
  ['the moon, the ocean, somewhere;', 'a butterfly, a bike, nowhere to be.'],
  ['a little less of everything,', 'a little more room in between.'],
  ['begin again, a little differently.', 'and see where the day takes us.'],
];

export function ColumnSideCopy({ index, restEdge }: { index: number; restEdge: number }) {
  const [left, right] = COPY[index];
  return <g className="column-side-copy">
    <g className="column-copy-left" transform={`translate(${-restEdge} 0)`}><text textAnchor="end" dominantBaseline="central">{left}</text></g>
    <g className={`column-copy-right${index % 3 === 1 ? ' column-copy-italic' : ''}`} transform={`translate(${restEdge} 0)`}><text dominantBaseline="central">{right}</text></g>
  </g>;
}

export function ColumnMarginCopy({ height, pitch }: { height: number; pitch: number }) {
  return <g className="column-side-copy column-margin-copy">{[-2, -1, 13, 14].map((row, i) => <text key={row}
    x={-130 - i * 72} y={height / 2 + (row - 6) * pitch} dominantBaseline="central"
    className={i % 2 ? 'column-copy-italic' : undefined}>
    {`${COPY[(i * 3 + 1) % COPY.length].join(' ')} ${COPY[(i * 3 + 2) % COPY.length].join(' ')}`}
  </text>)}</g>;
}
