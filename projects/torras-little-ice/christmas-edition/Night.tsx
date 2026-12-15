import { Fold, prepareFold, set } from './fold';

// Angled type forms the crown. Each following line has a code-like accent,
// a literal and punctuation, held together by one moving pair of brackets.
const crown = [' /\\ ', '//\\\\', '///\\\\\\', '////\\\\\\\\'];
export const strands = [
  [...crown, 'let it snow', 'on every roof', 'on every train', 'if you are near', 'come in for a while', 'leave winter outside', 'put the kettle on again', 'save a chair by the fire', 'play that old song for me', 'and if the last train leaves', 'we can stay a little longer', 'until the windows fill with snow', 'until the whole town falls asleep.'],
  [...crown, 'one last stop', 'a light ahead', 'the quiet turn', 'a key in the lock', 'a coat on the hook', 'a pair of slippers', 'a soft familiar sound', 'the smell of cinnamon', 'a cat asleep on the stairs', 'a voice calls from the kitchen', 'the words you came so far to hear', '“welcome home, we saved you a seat.”', 'and just like that, it’s christmas.'],
  [...crown, 'one more wish', 'before we go', 'let it be slow', 'a book on my knee', 'a warm cup of tea', 'your hand in mine', 'the clock on the wall', 'forgetting how to tick', 'for just a little longer', 'and all the snow outside', 'still falling past the window', 'as if we had nowhere else to be', 'as if we had all the time we need.'],
];
const colors = ['#ff337b', '#bbf035', '#f7f3e8', '#32ddf0', '#ffb02d', '#be73ff'];
const syntax = [[0,2,1], [3,2,4], [0,1,1], [3,4,2], [5,2,0], [2,1,3], [0,1,2], [4,4,3]];
function Tokens({ line, row }: { line: string; row: number }) {
  if (row < 4) return <tspan style={{color: '#b5ea36', fill: 'currentColor'}}>{line}</tspan>;
  const words = line.split(' ');
  const palette = syntax[(row-4) % syntax.length];
  return <>{words.map((word, i) => <tspan key={i} style={{ color: colors[palette[Math.floor(3*i/words.length)]], fill: 'currentColor' }}>
    {i > 0 ? ' ' : ''}{word}
  </tspan>)}</>;
}
export function Strands({ pitch }: { pitch: number }) {
  return <g className="strands">
    {strands[0].map((_, i) => <g key={i} className="column-row"
      transform={'translate(0 ' + (i - 8) * pitch + ') scale(' + pitch/83 + ')'}>
      <Fold delay={125 + 85 * i}>{strands.map((copy, j) =>
        <text key={j} dominantBaseline="central" textAnchor="middle"><Tokens line={copy[i]} row={i} /></text>
      )}</Fold>
    </g>)}
  </g>;
}

export function nightClock(stage: HTMLElement, period: number) {
  const rows = Array.from(stage.querySelectorAll<SVGGElement>('.strands .fold'), node => prepareFold(node, period, 1140));
  const points = Array.from(stage.querySelectorAll('.sparks circle'));
  let previous = -1;
  return (time: number, still: boolean) => {
    rows.forEach(frame => frame(time, still));
    const tick = Math.floor(time * .016);
    if (tick === previous) return;
    previous = tick;
    points.forEach((dot, i) => set(dot, 'opacity', (.54 + .36 * Math.sin(i * 2.3 + time / 735)).toFixed(2)));
  };
}
