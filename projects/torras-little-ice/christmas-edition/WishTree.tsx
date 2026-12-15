import { useLayoutEffect, useRef } from 'react';
import { useArtClock } from '../inline-notes/useArtClock';
import { Fold, prepareFold, set } from './fold';

import { Snow, Sparkler, snowClock } from './Winter';

import { Strands, nightClock } from './Night';

export const wishes = [
  ['we', 'wish', 'you a', '< merry >', 'christmas,', '✧(｡•ᴗ•｡)✧', 'warm hands,', 'a full table', '& time together.'],
  ['a', 'star', 'for you,', 'a light', 'in the hall,', '(づ◡‿◡)づ', 'a door ajar,', 'a voice saying', '“welcome home!”'],
  ['oh', 'let', 'it snow,', 'let it all', 'go quiet.', '( ˘ᴗ˘ ) ☾', 'one more song,', 'one more story,', '& five more minutes.'],
];
// Thin fragments move with the edge of each branch, as in Make room.
const surroundings = [
  ['the last train slows down', 'snow settles on the tracks.'],
  ['a mitten left on the seat', 'a hand against the glass.'],
  ['and on the walk home', 'the lights come on, one by one.'],
  ['somewhere a kettle sings', 'someone sets another place.'],
  ['the smell of orange peel', 'pine needles in the hallway.'],
  ['an old song on the radio', 'you know all the words.'],
  ['a small parcel tied in red', 'a name in familiar handwriting.'],
  ['cookies cooling by the window', 'crumbs on the kitchen floor.'],
  ['outside, the street goes still', 'inside, we lose track of time.'],
];
const margins = [
  'the city sounds a little softer tonight. one by one the windows fill with light.',
  'somewhere between the last page and the first snow, december begins again.',
  'a little frost on the window, a little light left in the sky. stay a while.',
  'there is room for one more chair, one more plate, one more story by the fire.',
  'the long way home takes us past the bakery. the streetlights blink goodnight.',
  'and for a moment the whole house listens to the snow falling on the roof.',
];
export const period = 7200;
export function WishTree({ night, landscape, paused, reduced, seek, onWish, next, label }: {
  night: boolean; landscape: boolean; paused: boolean; reduced: boolean; seek: number;
  onWish: (index: number) => void; next: () => void; label: string;
}) {
  const host = useRef<HTMLElement>(null);
  const star = useRef<SVGGElement>(null);
  const pitch = night ? (landscape ? 46 : 54) : (landscape ? 81 : 85);
  const extent = night ? 9 : 5;
  const draw = useRef<(time: number) => void>(() => {});
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek,
    paint: time => draw.current(time), stats: host });

  useLayoutEffect(() => {
    const stage = host.current!;
    const snow = snowClock(stage, landscape ? 1440 : 1080, landscape ? 1080 : 1440, 136);
    const illuminate = night ? nightClock(stage, period) : null;
    const rows = night ? [] : Array.from(stage.querySelectorAll<SVGGElement>('.column-row'), group => {
      return {
        paint: prepareFold(group.querySelector<SVGGElement>('.fold')!, period, 800),
        left: group.querySelector('.left')!, right: group.querySelector('.right')!,
      };
    });
    let last = -1;
    draw.current = time => {
      const index = Math.floor(time / period) % wishes.length;
      stage.dataset.time = String(time);
      if (index !== last) {
        last = index;
        onWish(index);
      }
      snow(time);
      illuminate?.(time, reduced);
      if (!night) {
        const pulse = reduced ? 1 : .96 + .08 * Math.sin(time * Math.PI / 1200);
        set(star.current!, 'transform', 'scale(' + pulse + ')');
      }
      rows.forEach(row => {
        const edge = row.paint(time, reduced) + 24;
        set(row.left, 'transform', 'translate(' + -edge + ' 0)');
        set(row.right, 'transform', 'translate(' + edge + ' 0)');
      });
    };
    draw.current(clock.current);
  }, [clock, onWish, reduced, night, landscape]);

  const width = landscape ? 1440 : 1080;
  const height = landscape ? 1080 : 1440;
  return <section ref={host} className="edition-column">
    <svg className="column-field" viewBox={[-width / 2, -height / 2, width, height].join(' ')}>
      {!night && <g className="column-side-copy column-margin-copy" aria-hidden="true">
        {margins.map((text, i) => <text key={i} x={-850 - (i % 3) * 107} y={(i < 3 ? i - 8 : i + 3) * pitch}
          className={i % 2 ? 'column-copy-italic' : undefined} dominantBaseline="central"><tspan className="column-copy-tone-0">{text}</tspan></text>)}
      </g>}
      {!night && [[-5, 'on this quiet night, make a', 'wish before the sky clears.'],
        [5, 'all the way back, right here', 'at home, where the light is.']].map(([n,left,right]) =>
          <g key={n} className="column-side-copy column-margin-copy" transform={'translate(0 ' + Number(n) * pitch + ')'} aria-hidden="true">
            <text x={-55} textAnchor="end" dominantBaseline="central"><tspan className="column-copy-tone-0">{left}</tspan></text>
            <text x={55} className="column-copy-italic" dominantBaseline="central"><tspan className="column-copy-tone-0">{right}</tspan></text>
          </g>)}
      {!night && <Snow count={62} />}
      <g aria-hidden="true" pointerEvents="none" className="star-art" transform={'translate(0 ' + -extent * pitch + ')'}>
        <g ref={star}>{night ? <Sparkler /> : <path d="M0-34Q3-6 25-23Q8-3 34 0Q8 3 25 23Q3 6 0 34Q-3 6-25 23Q-8 3-34 0Q-8-3-25-23Q-3-6 0-34" fill="currentColor" />}</g>
      </g>
      <g className="wish-star" transform={`translate(0 ${-extent * pitch})`} tabIndex={0} role="button" aria-label={label}
        onClick={next} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } }}>
        <circle r="67" fill="transparent" />
      </g>
      {night ? <Strands pitch={pitch} /> : surroundings.map(([left, right], i) => <g key={i} className={'column-row' + (i === 5 ? ' column-face' : '')}
        transform={`translate(0 ${(i - 4) * pitch})`}>
        <Fold delay={180 + i * 135}>
          {wishes.map((lines, j) => <text key={j} className={i === 4 ? 'branch berry' : 'branch'}
            dominantBaseline="central" textAnchor="middle">{lines[i]}</text>)}
        </Fold>
        <g className="column-side-copy" aria-hidden="true">
          <g className="left"><text dominantBaseline="central" textAnchor="end"><tspan className={i % 3 === 2 ? 'column-copy-tone-1' : 'column-copy-tone-0'}>{left}</tspan></text></g>
          <g className={i % 2 ? 'right' : 'right column-copy-italic'}><text dominantBaseline="central"><tspan className={i % 3 === 1 ? 'column-copy-tone-1' : 'column-copy-tone-0'}>{right}</tspan></text></g>
        </g>
      </g>)}
      {night ? <g className="tree-ending" textAnchor="middle">
        <text y={pitch * 9.5}>||||</text>
        <text y={pitch * 11} style={{fontSize: pitch * .8}}><tspan fill="#abeb44">// </tspan><tspan fill="#ff4178">MERRY </tspan><tspan fill="#49dff8">CHRIST</tspan><tspan fill="#ffb93b">MAS</tspan><tspan fill="#abeb44"> *</tspan></text>
      </g> : <path transform={`translate(0 ${pitch * extent})`} d="M-14-27v54 M0-27v54 M14-27v54" stroke="currentColor" strokeWidth="2.2" />}
    </svg>
  </section>;
}
