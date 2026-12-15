import { set } from './fold';

// Each glyph has a fixed phase so a paused frame is also a reproducible print.
const range = (count: number) => Array.from({ length: count }, (_, i) => i);
const fraction = (x: number) => x - Math.floor(x);
const noise = (i: number) => fraction(Math.sin(i * 43.83 + 7.1) * 17351.34);
const flakes = ['✳︎', '·', '+', '˚', '❄︎', '·', '⁕', '·', '*', '·', '✧'];
export function Snow({ count = 56 }: { count?: number }) {
  return <g className="snowfall" aria-hidden="true">{range(count).map(i =>
    <text key={i} style={{ fontSize: 13 + noise(i + 4) * 24 }}>{flakes[i % flakes.length]}</text>)}
  </g>;
}

export function snowClock(host: Element, width: number, height: number, clearing: number) {
  const snow = Array.from(host.querySelectorAll('.snowfall text'), (node, i) => {
    const x = (noise(i + 57) - .5) * width;
    const offset = noise(i + 184), speed = 17 + noise(i + 382) * 27;
    return (ms: number) => {
      const y = (fraction(offset + ms * speed / (height * 1000)) - .5) * height;
      const drift = x + 19 * Math.sin(i + ms / 1470) + 8 * Math.sin(i * .5 + ms / 845);
      const fade = Math.min(1, (height / 2 - Math.abs(y)) / 62);
      const air = clearing ? Math.min(1, Math.max(.09, (Math.abs(drift) - clearing - y * .12) / 116)) : 1;
      set(node, 'transform', 'translate(' + drift.toFixed(1) + ' ' + y.toFixed(1) + ')');
      set(node, 'opacity', (fade * air * (.46 + .4 * noise(i + 13))).toFixed(2));
    };
  });
  return (time: number) => snow.forEach(paint => paint(time));
}

const sparks = ['·', '⁺', '·', '/', '*', '·', '×', '·', '|', '˚', '·', '˙'];
export function Sparkler() {
  return <g className="sparkler" aria-hidden="true">
    <defs><radialGradient id="ember"><stop stopColor="#fffed0" stopOpacity=".92" />
      <stop offset=".14" stopColor="#ffd342" stopOpacity=".56" />
      <stop offset=".45" stopColor="#ffae14" stopOpacity=".16" />
      <stop offset="1" stopColor="#f79800" stopOpacity="0" /></radialGradient></defs>
    <circle r="99" fill="url(#ember)" />
    <g className="sparks">{range(15).map(i => <text key={i} fontSize={12 + noise(i) * 13}
      fill={['#fffac0','#ffc134','#fff2a4','#ffae39'][i % 4]}>{sparks[i % sparks.length]}</text>)}</g>
    <text className="star-core" x="0" y="-9">*</text>
  </g>;
}
export function sparkClock(host: Element) {
  const jets = Array.from(host.querySelectorAll('.sparks text'), (node, i) => {
    const lifetime = 1150 + noise(i + 41) * 1120;
    return (ms: number) => {
      const phase = noise(i + 24) + ms / lifetime;
      const t = fraction(phase), seed = 123 * Math.floor(phase) + i;
      const angle = noise(seed) * 2 * Math.PI;
      const distance = 12 + (1 - (1 - t) ** 2) * (24 + 68 * noise(seed + 36));
      const x = Math.cos(angle) * distance;
      const streak = i % sparks.length === 8 ? 1 + .26 * (1 - t) : 1;
      const y = Math.sin(angle) * distance + 28 * t * t;
      const alpha = Math.min(1, t * 12) * (1 - t ** 2) * (.84 + .16 * Math.sin(ms / 174 + i));
      set(node, 'opacity', (alpha * (y > 48 && Math.abs(x) < 83 ? .18 : 1)).toFixed(2));
      set(node, 'transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (angle * 180 / Math.PI + 90).toFixed(1) + ') scale(1 ' + streak.toFixed(2) + ')');
    };
  });
  return (time: number) => jets.forEach(paint => paint(time));
}

// Individual type blocks share the same grid. The sky, roofs and tree line
// overlap like successive impressions on paper, without a raster illustration.
export function Print({ x, y, size, lines, tone }: { x: number; y: number; size: number; lines: string[]; tone: string }) {
  return <g className={tone}>{lines.map((line,i) => <text key={i} x={x} y={y + i * size * .93} style={{ fontSize: size }}>
    {line.split(/([#@*]+)/).map((run,j) => <tspan key={j} className={run.startsWith('#') ? 'window' : run.startsWith('@') ? 'paint' : undefined}>{run}</tspan>)}
  </text>)}</g>;
}
export const cabin = [
  '                  __      ',
  '                 |  |     ',
  '        /\\_______|  |__   ',
  '       /  \\            \\  ',
  '      / /\\ \\  .  *  .  \\ ',
  '     / /##\\ \\___________\\',
  '    /_/____\\_\\__________|',
  '     |  __  |  _   _   | ',
  '     | |@@| | |#| |#|  | ',
  '_____|_|@@|_|__________|___',
];
export const pine = ['     *     ','    /\\     ','   /..\\    ','  /_  _\\   ','   / *\\    ','  / .  \\   ',' /__  __\\  ','  /  . \\   ',' / .  * \\  ','/________\\ ','    ||     '];
export const ridge = ['          .                 /\\               .           ',
 '             /\\            /  \\        /\\                 ',
 '       _    /  \\    /\\   / /\\ \\      /  \\      /\\         ',
 '    /\\/ \\__/ /\\ \\__/  \\_/     \\_\\____/ /\\ \\_  _/  \\___/\\  ',
 '___/           \\   /             \\  /       \\/         \\__'];
export function Village({ landscape }: { landscape: boolean }) {
  return <g className="village" transform={landscape ? 'scale(.89)' : undefined} aria-hidden="true">
    <Print x={-351} y={-370} size={31} tone="moon" lines={['  .--.'," /  .’", '|  (  ', ' \\  ’.', '  ‘--’']} />
    <Print x={-555} y={-183} size={34} tone="ridge" lines={ridge} />
    <Print x={-565} y={-110} size={16} tone="distant" lines={pine} />
    <Print x={-298} y={-58} size={11} tone="distant" lines={pine} />
    <Print x={275} y={-128} size={14} tone="distant" lines={pine} />
    <Print x={431} y={-127} size={16} tone="distant" lines={pine} />
    <Print x={-273} y={-78} size={34} tone="cabin" lines={cabin} />
    <Print x={53} y={-233} size={25} tone="smoke" lines={['  ~', '   )','  (', '   ~','    )','    ˚']} />
    <Print x={-482} y={-79} size={34} tone="fir" lines={pine} />
    <Print x={267} y={-12} size={37} tone="fir" lines={pine} />
    <Print x={-551} y={275} size={29} tone="fence" lines={[' | | | | | | | | | | |', '-+-+-+-+-+-+-+-+-+-+-+-', ' | | | | | | | | | | |']} />
    <Print x={183} y={375} size={29} tone="fence" lines={[' | | | | | | | | | | |', '-+-+-+-+-+-+-+-+-+-+-+-', ' | | | | | | | | | | |']} />
    <Print x={-135} y={235} size={27} tone="trail" lines={['  ˙ ˙','     :  .','          ˙ ˙','             . :','           . ˙','       . ˙','   ˙ .',' .']} />
    {landscape && <><Print x={-849} y={-125} size={38} tone="fir" lines={pine} /><Print x={606} y={-195} size={46} tone="fir" lines={pine} /></>}
  </g>;
}
