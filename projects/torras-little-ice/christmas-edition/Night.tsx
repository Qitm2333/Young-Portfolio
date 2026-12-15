import { Fold, prepareFold, set } from './fold';
import { sparkClock } from './Winter';

// Each strand is one uninterrupted text run. The bracket clips the light
// and the letters at the same edge, even during the spring overshoot.
export const strands = [
  ['a', 'wish', 'for you', 'on this', 'quiet night', 'a window lit', 'a kettle on', '✧(｡•ᴗ•｡)✧', 'one extra chair', 'two cups of tea', 'a little more time', 'one song on repeat', 'a light along the way', 'a door still open for you', 'and all the people you love', 'together under the same roof', 'we wish you a merry christmas.'],
  ['a', 'star', 'above', 'the roofs', 'a slow train', 'in the snow', 'one last stop', '(づ◡‿◡)づ', 'the familiar turn', 'a key in the lock', 'a coat on the hook', 'the smell of cinnamon', 'a pair of slippers waiting', 'a cat asleep on the stairs', 'then a voice from the kitchen', 'the words you came so far to hear', '“welcome home, we saved you a seat.”'],
  ['oh', 'let', 'it snow', 'let it all', 'go quiet', 'just for now', 'stay a while', '( ˘ᴗ˘ ) ☾', 'one more story', 'one last cookie', 'one more little wish', 'for a slower morning', 'and a longer afternoon', 'a book open on your knee', 'a warm hand wrapped in yours', 'the whole world hushed in white', 'and just five more minutes of this.'],
];
const bulbs = ['#ffe478', '#ff9271', '#ff537b', '#cb8cff', '#64dfff', '#58e9ac', '#b8ed62', '#ffe478'];
export function Strands({ pitch }: { pitch: number }) {
  return <g className="strands">
    <defs><linearGradient id="wire" gradientUnits="userSpaceOnUse" x1="0" x2="745" spreadMethod="repeat">
      {bulbs.map((color, i) => <stop key={i} offset={i/(bulbs.length-1)} stopColor={color} />)}
    </linearGradient></defs>
    {strands[0].map((_, i) => <g key={i} className={'column-row' + (i === 7 ? ' column-face' : '')}
      transform={'translate(0 ' + (i - 8) * pitch + ') scale(' + pitch/83 + ')'}>
      <defs><linearGradient id={'wire-' + i} href="#wire" gradientTransform={'translate(' + (i*96) + ' 0)'} /></defs>
      <Fold delay={125 + 85 * i}>{strands.map((copy, j) =>
        <text key={j} dominantBaseline="central" textAnchor="middle" style={{ fill: 'url(#wire-' + i + ')' }}>{copy[i]}</text>
      )}</Fold>
    </g>)}
  </g>;
}

export function nightClock(stage: HTMLElement, period: number) {
  const sparkle = sparkClock(stage);
  const paint = Array.from(stage.querySelectorAll<SVGGElement>('.strands .fold'), node => prepareFold(node, period, 1140));
  const wires = Array.from(stage.querySelectorAll('linearGradient[href="#wire"]'));
  let previous = -1;
  return (time: number, still: boolean) => {
    paint.forEach(frame => frame(time, still));
    // Sample decoration at 24 fps independently of the full-rate cube motion.
    const tick = Math.floor(time * .024);
    if (tick === previous) return;
    previous = tick;
    sparkle(time);
    const offset = (time * .104) % 745;
    wires.forEach((node, i) => set(node, 'gradientTransform', 'translate(' + (i*96 - offset).toFixed(1) + ' 0)'));
  };
}
