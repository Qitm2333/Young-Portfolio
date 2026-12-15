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

// A fixed six-stroke asterisk. Only the tiny surrounding points change in brightness.
export function Sparkler() {
  return <g className="sparkler" aria-hidden="true">
    <defs>
      <radialGradient id="starlight">
        <stop stopColor="#ffe9a1" stopOpacity=".46" />
        <stop offset=".18" stopColor="#ffbf31" stopOpacity=".22" />
        <stop offset=".52" stopColor="#ffb300" stopOpacity=".055" />
        <stop offset="1" stopColor="#ffb300" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ray" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#ffcd56" stopOpacity="0" /><stop offset="1" stopColor="#ffd644" stopOpacity=".48" />
      </linearGradient>
    </defs>
    <circle r="109" fill="url(#starlight)" />
    {range(12).map(i => <path key={i} transform={'rotate(' + (i*30 + 14) + ')'}
      d={'M0 -' + (38 + noise(i)*46) + 'L1 0H-1Z'} fill="url(#ray)" />)}
    <g className="sparks" fill="#ffd856">{range(16).map(i => {
      const a = i * 2.4, r = 37 + 55 * noise(i+18);
      return <circle key={i} cx={Math.cos(a)*r} cy={Math.sin(a)*r*.7} r={.7 + noise(i)*1.5} />;
    })}</g>
    <path className="star-core" d="M0-26V26 M-22.52-13L22.52 13 M-22.52 13L22.52-13" stroke="#ffdf62" strokeWidth="8" />
  </g>;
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
