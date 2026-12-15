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
  return <g className={tone}>{pineShapes.has(lines) && <text x={x+size*3} y={y} style={{fontSize:size,textAnchor:'middle'}}>*</text>}{lines.map((line,i) => <text key={i} x={x} y={y + i * size * .93} style={{ fontSize: size }}>
    {(pineShapes.has(lines) && !i ? '' : line).split(/([#@*]+)/).map((run,j) => <tspan key={j} className={run.startsWith('#') ? 'window' : run.startsWith('@') ? 'paint' : undefined}>{run}</tspan>)}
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
// Each group of three houses has six fixed snow patterns, one per tree.
// Replace only the interior of a bough, leaving its outline and the centered star intact.
function decoratePine(rows: Record<number, string>) {
  return pine.map((line, i) => rows[i] ? line.replace(/\/.*\\/, '/' + rows[i] + '\\') : line);
}
const snowyPine = decoratePine({ 2: ' .', 4: '. ', 5: '  * ', 7: '.   ', 8: ' *   .' });
const streetTrees = [
  { x: -1140, back: decoratePine({ 2: '* ', 4: '  ', 5: ' . .', 7: '  * ', 8: '.   . ' }),
    front: decoratePine({ 2: ' .', 4: '* ', 5: '   .', 7: ' .  ', 8: '    * ' }) },
  { x: 0, back: pine, front: snowyPine },
  { x: 1140, back: decoratePine({ 2: '  ', 4: ' .', 5: '*   ', 7: '   .', 8: '  * . ' }),
    front: decoratePine({ 2: '. ', 4: ' *', 5: '.  .', 7: '*   ', 8: '   .  ' }) },
];
const pineShapes = new Set(streetTrees.flatMap(tree => [tree.back, tree.front]));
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

const crescent = ["    _.-'","  .'  /"," /   |","|     \\"," \\     `-..'","  `-.__.-'"];
const cloud = ["      .--.","   .-(    )_","  (_________)"];

function TrainSky() {
  return <g className="train-sky">
    <Print x={-353} y={-389} size={23} tone="gold-moon" lines={crescent} />
    <g className="clouds">
      <Track speed={5} span={1420}>
        <Print x={-426} y={-366} size={27} tone="cloud" lines={cloud} />
        <Print x={166} y={-324} size={19} tone="cloud" lines={cloud} />
      </Track>
      <text x={-152} y={-405} style={{ fontSize: 42 }}>*</text>
      <text x={-60} y={-327} style={{ fontSize: 24 }}>*</text>
    </g>
    <text x={285} y={-405} style={{ fontSize: 32 }}>*</text>
    <text x={-141} y={-260} style={{ fontSize: 23 }}>*</text>
  </g>;
}

// Each band sits between two pieces of scenery. Individual flakes have continuous depth
// within that band: the same camera travel moves a nearby flake farther across the page.
const snowBands = {
  hills: { count: 38, near: .44, far: .17, floor: 90, seed: 0 },
  street: { count: 27, near: .98, far: .58, floor: 275, seed: 100 },
  track: { count: 14, near: 1.43, far: 1.08, floor: 364, seed: 200 },
  lens: { count: 8, near: 2.5, far: 1.68, floor: 458, seed: 300 },
};
function SnowField({ band, landscape }: { band: keyof typeof snowBands; landscape: boolean }) {
  const { count, seed, near, far, floor } = snowBands[band];
  return <g className="snowfall" data-band={band} data-floor={floor}>
    {range(landscape ? Math.round(count * 1.5) : count).map(i => {
      const id = seed + i;
      const scale = far + (near - far) * noise(id + 42);
      return <text key={id} data-seed={id} data-scale={scale} style={{ fontSize: (11 + 17 * scale) * (.78 + .4 * noise(id + 65)) }}>
        {flakes[id % flakes.length]}
      </text>;
    })}
  </g>;
}

export function villageWeather(host: Element, landscape: boolean) {
  const span = (landscape ? 1800 : 1080) + 120;
  const top = landscape ? -465 : -490;
  const snow = Array.from(host.querySelectorAll<SVGTextElement>('[data-band] text'), node => {
    const i = Number(node.dataset.seed), scale = Number(node.dataset.scale);
    const height = Number(node.parentElement!.getAttribute('data-floor')) - top;
    const x0 = noise(i + 57), y0 = noise(i + 184), fall = (32 + 21 * noise(i + 382)) * scale;
    const alpha = (.52 + .35 * noise(i + 13)) * Math.min(1, .54 + scale, 1.65 / scale);
    return (t: number, wind: number) => {
      const travel = wind + 12 * Math.sin(i + t * 1.15) + 6 * Math.cos(t * 1.8 + i * .73);
      const x = (fraction(x0 + scale * travel / span) - .5) * span;
      const y = fraction(y0 + t * fall / height) * height;
      const fade = Math.min(1, y / 60, (height - y) / 48);
      const tilt = 26 * Math.sin(t * .94 + i);
      set(node, 'transform', 'translate(' + x.toFixed(1) + ' ' + (top + y).toFixed(1) + ') rotate(' + tilt.toFixed(1) + ')');
      set(node, 'opacity', (alpha * fade).toFixed(2));
    };
  });
  // All three copies of the chimney share a phase so a tile wrap cannot reset the plume.
  const curls = Array.from(host.querySelectorAll('.chimney text'), (node, i) => {
    const phase = (i % 6) / 6;
    return (t: number) => {
      const age = fraction(t / 4.8 + phase);
      const x = age * (-40 + 12 * Math.sin(t * 1.2)) + 9 * Math.sin(age * 10 - t * .7);
      const y = -12 - 153 * age;
      set(node, 'transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + (.7 + .52 * age).toFixed(2) + ')');
      set(node, 'opacity', (Math.min(1, age * 10) * (1 - age ** 2)).toFixed(2));
    };
  });
  return (ms: number) => {
    const t = ms / 1000;
    const wind = -83 * t + 20 * Math.sin(t * .7) + 7 * Math.cos(t * 1.25);
    snow.forEach(paint => paint(t, wind));
    curls.forEach(paint => paint(t));
  };
}

export const bakery = [
  '    _____________',
  '   /____________/|',
  '   | #   #   # | |',
  '   |___________| |',
  '  / / / / / / /| |',
  '  ¯¯¯¯¯¯¯¯¯¯¯¯¯| |',
  '   | ### |@@|  | /',
  '___|_____|__|__|/ ',
];
export const steeple = [
  '     +', '    /|\\', '   /_|_\\', '   | o |', '   |___|______',
  '   |   |\\     \\', '   | # | \\_____\\', '   |   | | # # |', '___|_@_|_|_____|',
];

function extendGround(rows: string[], length: number) {
  return [...rows.slice(0, -1), rows[rows.length - 1].trimEnd() + '_'.repeat(length)];
}
const stationFront = extendGround(steeple, 6);
const shopFront = extendGround(bakery, 5);

function StreetHouses() {
  return <Track span={3420} speed={75}>
    <g transform="translate(-1140 0)">
      <path fill="var(--edition-paper)" d="M-162 205V-17L-137 -51L-112 -17V59H107L133 94V205Z" />
      <Print x={-228} y={-62} size={36} tone="cabin" lines={stationFront} />
    </g>
    <path fill="var(--edition-paper)" d="M-184 106L-102 -23H79V-83H149V-23H188L242 87V208H-161V106Z" />
    <Print x={-273} y={-78} size={34} tone="cabin" lines={cabin} />
    <g className="smoke chimney" transform="translate(115 -88)">
        {['˚', ')', '~', '(', '˚', '~'].map((glyph, i) =>
          <text key={i} style={{ fontSize: 25, textAnchor: 'middle' }}>{glyph}</text>)}
      </g>
    <g transform="translate(1140 0)">
      <path fill="var(--edition-paper)" d="M-142 205V-12L-119 -40H166V168L122 205Z" />
      <Print x={-213} y={-41} size={38} tone="cabin" lines={shopFront} />
    </g>
  </Track>;
}

export function Village({ landscape, children }: { landscape: boolean; children?: ReactNode }) {
  const moving = !!children;
  return <g className="village" transform={landscape ? 'scale(.89)' : undefined} aria-hidden="true">
    {moving ? <TrainSky /> : <Print x={-351} y={-370} size={31} tone="moon" lines={['  .--.'," /  .’", '|  (  ', ' \\  ’.', '  ‘--’']} />}
    <Track span={1163} speed={moving ? 12 : 0}>
      <Print x={-555} y={-183} size={34} tone="ridge" lines={ridge} />
    </Track>
    {moving && <SnowField band="hills" landscape={landscape} />}
    <Track span={1150} speed={moving ? 32 : 0}>
      <Print x={-565} y={-110} size={16} tone="distant" lines={pine} />
      <Print x={-298} y={-58} size={11} tone="distant" lines={snowyPine} />
      <Print x={275} y={-128} size={14} tone="distant" lines={pine} />
      <Print x={431} y={-127} size={16} tone="distant" lines={snowyPine} />
    </Track>
    {moving ? <StreetHouses /> : <>
      <Print x={-273} y={-78} size={34} tone="cabin" lines={cabin} />
      <Print x={53} y={-233} size={25} tone="smoke" lines={['  ~', '   )','  (', '   ~','    )','    ˚']} />
    </>}
    <Track span={3420} speed={moving ? 75 : 0}>
      {(moving ? streetTrees : [streetTrees[1]]).map(tree =>
        <Print key={tree.x} x={tree.x - 482} y={-79} size={34} tone={moving ? 'village-fir' : 'fir'} lines={tree.back} />)}
    </Track>
    <Track span={1140} speed={moving ? 75 : 0}>
      <Print x={-135} y={235} size={27} tone="trail" lines={['  ˙ ˙','     :  .','          ˙ ˙','             . :','           . ˙','       . ˙','   ˙ .',' .']} />
    </Track>
    {moving && <SnowField band="street" landscape={landscape} />}
    {children}
    {moving && <SnowField band="track" landscape={landscape} />}
    <Track span={3420} speed={moving ? 75 : 0}>
      {(moving ? streetTrees : [streetTrees[1]]).map(tree => <g key={tree.x} transform={moving ? 'translate(' + tree.x + ' 38)' : undefined}>
        {moving && <path fill="var(--edition-paper)" d="M377 -7L421 87H399L445 186H422L489 316H399V350H357V316H267L334 186H311L357 87H335Z" />}
        <Print x={267} y={-12} size={37} tone="fir" lines={tree.front} />
      </g>)}
    </Track>
    <Track span={1230} speed={moving ? 160 : 0}>
      <g transform={moving ? 'translate(0 119)' : undefined}>
        <Print x={-551} y={275} size={29} tone="fence" lines={[' | | | | | | | | | | |', '-+-+-+-+-+-+-+-+-+-+-+-', ' | | | | | | | | | | |']} />
      </g>
      <Print x={183} y={moving ? 407 : 375} size={29} tone="fence" lines={[' | | | | | | | | | | |', '-+-+-+-+-+-+-+-+-+-+-+-', ' | | | | | | | | | | |']} />
    </Track>
    {moving && <SnowField band="lens" landscape={landscape} />}
    {landscape && !moving && <><Print x={-849} y={-125} size={38} tone="fir" lines={pine} /><Print x={606} y={-195} size={46} tone="fir" lines={snowyPine} /></>}
  </g>;
}
