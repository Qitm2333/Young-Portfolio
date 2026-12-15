import type { ReactNode } from 'react';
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

// Reuse the footer's actual asterisk. Only the scattered type moves.
export function Sparkler() {
  return <g className="sparkler" textAnchor="middle" aria-hidden="true">
    <defs>
      <radialGradient id="starlight">
        <stop stopColor="var(--glint)" stopOpacity=".38" />
        <stop offset=".16" stopColor="var(--glint)" stopOpacity=".21" />
        <stop offset=".42" stopColor="var(--glint)" stopOpacity=".07" />
        <stop offset="1" stopColor="var(--glint)" stopOpacity="0" />
      </radialGradient>
      <filter id="glow-near" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4" /></filter>
      <filter id="glow-far" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="13" /></filter>
    </defs>
    <g className="star-light">
      <circle r="108" fill="url(#starlight)" />
      <text y="32" fill="var(--lit)" filter="url(#glow-far)" opacity=".86">*</text>
      <text y="32" fill="var(--glint)" filter="url(#glow-near)" opacity=".68">*</text>
      <text className="star-core" y="32" fill="var(--glint)">*</text>
    </g>
    <g className="sparks">{range(23).map(i => <text key={i} fontSize={11 + noise(i+9) * 15}
      fill={['var(--lit)','var(--glint)','var(--edition-ink)'][i%3]}>*</text>)}</g>

  </g>;
}

// Individual type blocks share the same grid. The sky, roofs and tree line
// overlap like successive impressions on paper, without a raster illustration.
export function Print({ x, y, size, lines, tone }: { x: number; y: number; size: number; lines: string[]; tone: string }) {
  return <g className={tone}>{lines === pine && <text x={x+size*3} y={y} style={{fontSize:size,textAnchor:'middle'}}>*</text>}{lines.map((line,i) => <text key={i} x={x} y={y + i * size * .93} style={{ fontSize: size }}>
    {(lines === pine && !i ? '' : line).split(/([#@*]+)/).map((run,j) => <tspan key={j} className={run.startsWith('#') ? 'window' : run.startsWith('@') ? 'paint' : undefined}>{run}</tspan>)}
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
export const pine = ['    *     ','    /\\     ','   /..\\    ','  /_  _\\   ','   / *\\    ','  / .  \\   ',' /__  __\\  ','  /  . \\   ',' / .  * \\  ','/________\\ ','    ||     '];
export const ridge = ['          .                 /\\               .           ',
 '             /\\            /  \\        /\\                 ',
 '       _    /  \\    /\\   / /\\ \\      /  \\      /\\         ',
 '    /\\/ \\__/ /\\ \\__/  \\_/     \\_\\____/ /\\ \\_  _/  \\___/\\  ',
 '___/           \\   /             \\  /       \\/         \\__'];
// Identical tiles on either side keep the scenery moving as the camera follows the train.
export function Track({ span, speed, children }: { span: number; speed: number; children: ReactNode }) {
  if (!speed) return <>{children}</>;
  return <g data-span={span} data-speed={speed}>
    {[-1,0,1].map(tile => <g key={tile} transform={'translate(' + tile * span + ' 0)'}>{children}</g>)}
  </g>;
}

export function Village({ landscape, children }: { landscape: boolean; children?: ReactNode }) {
  const moving = !!children;
  return <g className="village" transform={landscape ? 'scale(.89)' : undefined} aria-hidden="true">
    <Print x={-351} y={-370} size={31} tone="moon" lines={['  .--.'," /  .’", '|  (  ', ' \\  ’.', '  ‘--’']} />
    <Track span={1163} speed={moving ? 12 : 0}>
      <Print x={-555} y={-183} size={34} tone="ridge" lines={ridge} />
    </Track>
    <Track span={1150} speed={moving ? 32 : 0}>
      <Print x={-565} y={-110} size={16} tone="distant" lines={pine} />
      <Print x={-298} y={-58} size={11} tone="distant" lines={pine} />
      <Print x={275} y={-128} size={14} tone="distant" lines={pine} />
      <Print x={431} y={-127} size={16} tone="distant" lines={pine} />
    </Track>
    <Track span={1140} speed={moving ? 75 : 0}>
      <Print x={-273} y={-78} size={34} tone="cabin" lines={cabin} />
      <Print x={53} y={-233} size={25} tone="smoke" lines={['  ~', '   )','  (', '   ~','    )','    ˚']} />
      <Print x={-482} y={-79} size={34} tone={moving ? 'village-fir' : 'fir'} lines={pine} />
      <Print x={-135} y={235} size={27} tone="trail" lines={['  ˙ ˙','     :  .','          ˙ ˙','             . :','           . ˙','       . ˙','   ˙ .',' .']} />
    </Track>
    {children}
    <Track span={1140} speed={moving ? 75 : 0}>
      <g transform={moving ? 'translate(0 38)' : undefined}>
        {moving && <path fill="var(--edition-paper)" d="M377 -7L421 87H399L445 186H422L489 316H399V350H357V316H267L334 186H311L357 87H335Z" />}
        <Print x={267} y={-12} size={37} tone="fir" lines={pine} />
      </g>
    </Track>
    <Track span={1230} speed={moving ? 160 : 0}>
      <g transform={moving ? 'translate(0 119)' : undefined}>
        <Print x={-551} y={275} size={29} tone="fence" lines={[' | | | | | | | | | | |', '-+-+-+-+-+-+-+-+-+-+-+-', ' | | | | | | | | | | |']} />
      </g>
      <Print x={183} y={moving ? 407 : 375} size={29} tone="fence" lines={[' | | | | | | | | | | |', '-+-+-+-+-+-+-+-+-+-+-+-', ' | | | | | | | | | | |']} />
    </Track>
    {landscape && !moving && <><Print x={-849} y={-125} size={38} tone="fir" lines={pine} /><Print x={606} y={-195} size={46} tone="fir" lines={pine} /></>}
  </g>;
}
