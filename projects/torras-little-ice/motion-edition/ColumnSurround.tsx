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
  ['own rhythm', ''], ['', ''], ['', ''], ['', 'stay a while'],
  ['', ''], ['', ''], ['', ''], ['', 'take a breath'],
  ['', ''], ['', ''], ['', ''], ['a little less', ''], ['', ''],
];
const TONES = [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

// Alternatives keep the same line lengths and quiet, conversational register.
const ALTERNATIVES = [
  ['find a little room for your own rhythm', 'leave the window open for the day.'],
  ['one small thought at a time', 'a soft breeze, somewhere to begin.'],
  ['nothing urgent, nothing missing', 'a little tea, a little daydream.'],
  ['if the afternoon feels slow', 'maybe stay a while;'],
  ['a small detour on the way home', 'nothing needs to happen all at once.'],
  ['while the music keeps turning', 'we move a little differently;'],
  ['leave room for things to grow', 'a quiet garden, an ordinary day.'],
  ['a few plans, a few open windows', 'take a breath, leave the rest.'],
  ['some days belong to nobody', 'some nights are made for doing nothing.'],
  ['follow the light through the room', 'somewhere, sometime, somehow.'],
  ['the moon, the ocean, somewhere', 'a butterfly, a breeze, no particular plan.'],
  ['a little less of everything', 'a little more sky in between.'],
  ['begin again, a little differently', 'and let the day surprise us.'],
];
const EMOJI_CUES = [
  { word: /coffee/, choices: ['☕', '🥐'] },
  { word: /tea/, choices: ['🍵', '🫖'] },
  { word: /small things|grow|garden/, choices: ['🌱', '🍃', '🌿'] },
  { word: /butterfly/, choices: ['🦋'] },
  { word: /moon/, choices: ['🌙', '🪐'] },
  { word: /music|rhythm/, choices: ['🎧', '🎵'] },
  { word: /breeze|wandering/, choices: ['🍃', '☁️'] },
  { word: /light|sky/, choices: ['☀️', '☁️'] },
];
export type ColumnCopyOptions = { seed: number; randomText: boolean; randomEmoji: boolean };
export type ColumnCopy = { lines: string[][] };

export function createColumnCopy({ seed, randomText, randomEmoji }: ColumnCopyOptions): ColumnCopy {
  let state = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) | 0 || 1;
  const random = () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  const lines = COPY.map((pair, i) => [...(randomText && random() < .55 ? ALTERNATIVES[i] : pair)]);
  const add = (row: number, side: number, word: RegExp, emoji: string) => {
    lines[row][side] = lines[row][side].replace(word, match => `${match} ${emoji}`);
  };
  if (!randomEmoji) {
    add(2, 1, /coffee|tea/, lines[2][1].includes('tea') ? '🍵' : '☕');
    add(6, 0, /small things|grow/, '🌱');
    add(10, 1, /butterfly/, '🦋');
  } else {
    // Choose space first, then a suitable emoji. Keyword availability must not
    // exclude a side of the page. Cycle side assignments across nearby seeds.
    const regions = [[0, 4], [4, 9], [9, 13]];
    const topSide = (seed & 1) ^ 1;
    const bottomSide = topSide ^ ((seed >>> 1) & 1);
    const middleSide = topSide === bottomSide ? 1 - topSide : Math.floor(random() * 2);
    const sides = [topSide, middleSide, bottomSide];
    const used = new Set<string>();
    regions.forEach(([start, end], region) => {
      const row = start + Math.floor(random() * (end - start));
      const side = sides[region];
      const text = lines[row][side];
      const focus = EMPHASIS[row][side];
      const focusAt = focus ? text.indexOf(focus) : -1;
      const positions = [...text.matchAll(/\s+|$/g)].map(match => match.index!).filter(at =>
        (side === 0 ? text.length - at <= 15 : at <= 13)
        && !(focusAt >= 0 && at > focusAt && at < focusAt + focus.length));
      const at = positions[Math.floor(random() * positions.length)];
      const related = EMOJI_CUES.filter(cue => cue.word.test(text)).flatMap(cue => cue.choices);
      const fallback = ['🍋', '🌼', '🫧', '🦋', '☁️'];
      const preferred = (region === 1 ? ['🌱', '🍃', '🌿'] : related.length ? related : fallback).filter(emoji => !used.has(emoji));
      const choices = preferred.length ? preferred : fallback.filter(emoji => !used.has(emoji));
      const emoji = choices[Math.floor(random() * choices.length)];
      used.add(emoji);
      lines[row][side] = `${text.slice(0, at)} ${emoji}${text.slice(at)}`;
    });
  }
  return { lines };
}

function CopyText({ text }: { text: string }) {
  return <>{text.split(/(\p{Extended_Pictographic}\uFE0F?)/u).map((part, i) =>
    /\p{Extended_Pictographic}/u.test(part)
      ? <tspan key={i} className="column-copy-emoji">{part}</tspan> : part)}</>;
}

function CopyFragment({ copy, emphasis, tone }: { copy: string; emphasis: string; tone: number }) {
  const at = emphasis ? copy.indexOf(emphasis) : -1;
  return <>
    <tspan className={`column-copy-tone-${tone}`}><CopyText text={at < 0 ? copy : copy.slice(0, at)} /></tspan>
    {at >= 0 && <><tspan className="column-copy-focus">{emphasis}</tspan>
      <tspan className={`column-copy-tone-${tone}`}><CopyText text={copy.slice(at + emphasis.length)} /></tspan></>}
  </>;
}

export function ColumnSideCopy({ index, restEdge, copy }: { index: number; restEdge: number; copy: ColumnCopy }) {
  const [left, right] = copy.lines[index];
  return <g className="column-side-copy">
    <g className="column-copy-left" transform={`translate(${-restEdge} 0)`}><text textAnchor="end" dominantBaseline="central">
      <CopyFragment copy={left} emphasis={EMPHASIS[index][0]} tone={TONES[index]} />
    </text></g>
    <g className={`column-copy-right${index % 3 === 1 ? ' column-copy-italic' : ''}`} transform={`translate(${restEdge} 0)`}><text dominantBaseline="central">
      <CopyFragment copy={right} emphasis={EMPHASIS[index][1]} tone={TONES[(index + 5) % TONES.length]} />
    </text></g>
  </g>;
}

export function ColumnMarginCopy({ height, pitch, copy }: { height: number; pitch: number; copy: ColumnCopy }) {
  return <g className="column-side-copy column-margin-copy">{[-2, -1, 13, 14].map((row, i) => <text key={row}
    x={-130 - i * 72} y={height / 2 + (row - 6) * pitch} dominantBaseline="central"
    className={i % 2 ? 'column-copy-italic' : undefined}>
    <tspan className="column-copy-tone-0">{`${copy.lines[(i * 3 + 1) % COPY.length].join(' ')} ${copy.lines[(i * 3 + 2) % COPY.length].join(' ')}`.replace(/\s*\p{Extended_Pictographic}\uFE0F?/gu, '')}</tspan>
  </text>)}</g>;
}
