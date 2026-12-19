import { NewBackdrop, NewFront, NewBase, type NewRoute } from './WinterRoutes';
import { Track } from './RailType';
export { Track } from './RailType';
import { ScenicView, ScenicFront, ScenicBase, isExcursion, type Excursion } from './Excursions';
import type { ReactNode } from 'react';
import { foldStrokes, sampleMs, set, type prepareFold } from './fold';
import { CityBuilding as Building, CityPlinth, cityBlocks, skylineBlocks, nearBlocks } from './City';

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

type Axis = { x: number; y: number; dx: number; dy: number };
type Branch = Axis & {
  ribbon?: number; doubleRibbon?: boolean;
  strokes: ReturnType<typeof foldStrokes>;
  delay?: number;
  movingAxis?: (time: number) => Axis;
  movingSide?: number;
};
type StarWind = {
  crown?: { launch: number; chargeMs: number; closes: number[] };
  overprint: boolean;
  foldForce: number;
  period: number; sampleMs: number;
  branches: Branch[];
  orbit?: { x: number; y: number; speed?: (time: number) => number; radial?: (time: number) => number };
};

// Delayed inserts can close after the next phrase has begun, so index the
// stroke relative to its own launch, like prepareFold.
export function paperWind(period: number, orbit?: StarWind['orbit']) {
  const wind: StarWind = { period, orbit, sampleMs, branches: [], foldForce: 2, overprint: true };
  const add = (paint: ReturnType<typeof prepareFold>, axis: Axis | ((time: number) => Axis), movingSide = 0) => {
    const timing = paint.timing.map(t => ({ ...t, open: t.open - paint.delay, close: t.close - paint.delay, contact: t.contact - paint.delay }));
    const strokes = foldStrokes(timing).flatMap(s => Array.from({ length: paint.selectionPeriod / period }, () => s));
    wind.branches.push({ ...(typeof axis === 'function' ? axis(0) : axis), movingSide,
      movingAxis: typeof axis === 'function' ? axis : undefined, delay: paint.delay, strokes });
  };
  return { wind, add };
}

// Keep simulation time separate from the flake's lifetime. A flake sitting on
// a ribbon neither ages nor fades; seeking back replays the same landings.
function windFlake(node: Element, i: number, width: number, height: number, starY: number, ink: CanvasRenderingContext2D | null, paper?: CanvasRenderingContext2D | null) {
  const depth = noise(i + 4) ** 2;
  // Snow uses a central SVG baseline. Measure the visible glyph, not its line box.
  const font = getComputedStyle(node);
  const size = parseFloat(font.fontSize);
  const bounds = (node as SVGTextElement).getBBox();
  let foot = size * .34;
  if (ink) {
    ink.font = font.fontSize + ' ' + font.fontFamily;
    const metrics = ink.measureText(node.textContent!);
    foot = bounds.y + metrics.fontBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  }
  foot += 1.2;
  // Current already repaints its type canvas. Stamp the snow onto that same
  // surface instead of relaying another SVG text transform per flake per frame.
  const stamp = paper && document.createElement('canvas');
  if (stamp) {
    stamp.width = stamp.height = 56;
    const sprite = stamp.getContext('2d')!;
    sprite.font = font.fontSize + ' ' + font.fontFamily;
    sprite.fillStyle = sprite.strokeStyle = font.color;
    sprite.textAlign = 'center';
    sprite.textBaseline = 'middle';
    sprite.lineWidth = .38;
    sprite.strokeText(node.textContent!, 28, 28);
    sprite.fillText(node.textContent!, 28, 28);
  }
  let resting: StarWind['branches'][number] | undefined;
  let liftedFrom: typeof resting;
  const life = 5200 + Math.round(3200 * noise(i + 222));
  const offset = Math.floor(noise(i + 184) * life);
  const fall = 24 + 92 * depth;
  const drag = 1.8 + 1.2 * (1 - depth);
  const step = sampleMs;
  // Keep the sustained star jet separate from the longer coasting fold impulses.
  const decay = Math.exp(-drag * step / 1000);
  const paperDecay = Math.exp(-drag * .4 * step / 1000);
  let time = -offset, age = 0, generation = 0, x = 0, y = 0, vx = 0, vy = 0;
  let flowX = 0, flowY = fall, jetX = 0, jetY = 0, orbitPush = 0;
  function spawn(orbit?: StarWind['orbit']) {
    age = vx = vy = jetX = jetY = orbitPush = 0;
    resting = liftedFrom = undefined;
    const seed = i + 137 * generation;
    x = (noise(seed + 57) - .5) * width;
    y = -height / 2 - 12 + noise(seed + 331) ** 1.5 * (height - fall * life / 1550);
    flowX = 0;
    flowY = fall;
    if (orbit) {
      // Start upstream so snow also enters through the left edge of the print.
      const drift = 1.42 * fall * life / 1000;
      x = (noise(seed + 57) - .5) * (width + drift) - drift / 2;
      y = (noise(seed + 331) - .5) * (height + 100) - 50;
    }
  }
  let initialized = false;
  return (ms: number, wind: StarWind) => {
    const damping = wind.overprint ? paperDecay : decay;
    const { crown } = wind;
    if (!initialized || ms < time) {
      initialized = true;
      time = -offset;
      generation = 0;
      spawn(wind.orbit);
    }
    for (; time + step <= ms; time += step) {
      const cycleIndex = Math.floor(Math.max(time, 0) / wind.period);
      const local = Math.max(time, 0) % wind.period;
      const dy = y - starY;
      const radius = Math.hypot(x, dy);
      const wave = crown ? time - crown.launch - radius * .88 : 0;
      let air = 0;
      if (crown && wave > 0 && radius < 920) {
        const cycle = Math.floor(wave / wind.period);
        const phase = wave - cycle * wind.period;
        const close = crown.closes[cycle % crown.closes.length] - crown.launch;
        const release = Math.max(0, Math.min(1, (phase - close) / 780));
        const rise = Math.min(1, phase / 95);
        const burst = 1 + 3.8 * Math.exp(-((phase - 160) ** 2) / 59000);
        const gust = 1 + .19 * Math.sin(phase / 290 + i * .18);
        air = (80 + 215 * depth) * (1 - (radius / 920) ** 2) ** 2 * rise * (1 - release) * burst * gust;
      }
      // A short local intake precedes the travelling wave. Keep the resulting
      // velocity so snow coasts through the change of direction.
      const untilLaunch = crown ? crown.launch - local : 0;
      if (crown && time >= 0 && radius < 245 && untilLaunch > 0 && untilLaunch < crown.chargeMs) {
        air -= (280 + 440 * depth) * (1 - radius / 245) * Math.sin(Math.PI * untilLaunch / crown.chargeMs);
      }
      if (resting) {
        // Only a strong local gust or a moving section of this ribbon can lift it.
        const stroke = resting.strokes[cycleIndex % resting.strokes.length];
        const closing = local >= stroke.close;
        const edge = closing ? stroke.inward : stroke.edge;
        const j = Math.floor((local - (closing ? stroke.close : stroke.open)) / wind.sampleMs);
        const travel = j >= 0 && j + 1 < edge.length ? edge[j + 1] - edge[j] : 0;
        if (air < 180 && Math.abs(travel) < 1.5) continue;
        liftedFrom = resting;
        resting = undefined;
        vx = Math.sign(x) * (wind.foldForce * travel * 2.5 + air * .16);
        vy = -fall - Math.min(90, wind.foldForce * Math.abs(travel) * 3 + air * .13);
      }
      age += step;
      if (age >= life) {
        generation++;
        spawn(wind.orbit);
        continue;
      }
      vx *= damping;
      vy *= damping;
      if (crown) {
        jetX = jetX * decay + (1 - decay) * air * Math.tanh(x / 56);
        jetY = jetY * decay + (1 - decay) * air * .36 * dy / Math.hypot(120, radius);
      }
      // Apply a short impulse near the moving tips. Use the historical row
      // pose at this integration step so seeking reproduces the same gusts.
      if (time >= 0) {
        for (const branch of wind.branches) {
          const elapsed = time - (branch.delay ?? 0);
          if (elapsed < 0) continue;
          const phase = elapsed % wind.period;
          const stroke = branch.strokes[Math.floor(elapsed / wind.period) % branch.strokes.length];
          const closing = phase >= stroke.close;
          const edge = closing ? stroke.inward : stroke.edge;
          const j = Math.floor((phase - (closing ? stroke.close : stroke.open)) / wind.sampleMs);
          if (j < 0 || j + 1 >= edge.length) continue;
          const travel = edge[j + 1] - edge[j];
          if (closing ? travel >= 0 : travel <= 0) continue;
          // Rotate the flake into the fold's frame; the two tips travel along its local x axis.
          const { dx, dy: axisY, x: originX, y: originY } = branch.movingAxis?.(time) ?? branch;
          const scale2 = dx * dx + axisY * axisY;
          const offsetY = ((y - originY) * dx - (x - originX) * axisY) / scale2;
          if (Math.abs(offsetY) >= 126) continue;
          const offsetX = ((x - originX) * dx + (y - originY) * axisY) / scale2;
          const side = branch.movingSide ?? 0;
          const tip = edge[j] + travel / 2;
          const gap = side ? offsetX * side - 2 * tip : Math.abs(offsetX) - tip;
          const reach = 1 - (gap / (closing ? 270 : 216)) ** 2 - (offsetY / 126) ** 2;
          if (reach <= 0) continue;
          // A softer wake follows the retreating tips. Taper at the centre seam
          // so a flake crossing it keeps its momentum after contact.
          const kick = wind.foldForce * travel * (step / wind.sampleMs) * reach ** 2 * (1.75 + 2.75 * depth) * (closing ? .85 : 1);
          const along = side ? 2 * side * kick : kick * (closing ? Math.tanh(offsetX / 65) : Math.sign(offsetX));
          const across = kick * offsetY / 172;
          vx += along * dx - across * axisY;
          vy += along * axisY + across * dx;
        }
      }
      if (wind.orbit) {
        const rx = x - wind.orbit.x, ry = y - wind.orbit.y;
        const radius = Math.max(1, Math.hypot(rx, ry));
        const speed = fall * 1.42 * (wind.orbit.speed?.(time) ?? 1) / radius;
        // Give the radial wind its own inertia. It follows the expanding
        // rings and coasts after they settle, without pulling flakes back.
        const target = (wind.orbit.radial?.(time) ?? 0) * (.72 + .48 * depth);
        const response = 1 - Math.exp(-step / (250 + 200 * depth));
        orbitPush += (target - orbitPush) * response;
        const radial = orbitPush / radius;
        flowX = -ry * speed + rx * radial;
        flowY = rx * speed + ry * radial;
      }
      x += (flowX + vx + jetX) * step / 1000;
      const before = y + foot;
      y += (flowY + vy + jetY) * step / 1000;
      // Catch only a downward crossing of a real, exposed section of red line.
      if (liftedFrom && before > liftedFrom.y + 4) liftedFrom = undefined;
      if (age > 500 && life - age > 1100 && air < 180) {
        for (const branch of wind.branches) {
          if ((!branch.ribbon && !branch.doubleRibbon) || branch === liftedFrom || before >= branch.y || y + foot < branch.y) continue;
          const along = branch.doubleRibbon ? Math.abs(x) : x * branch.ribbon!;
          const stroke = branch.strokes[cycleIndex % branch.strokes.length];
          if ((local >= stroke.open && local < stroke.open + stroke.edge.length * wind.sampleMs) ||
              (local >= stroke.close && local < stroke.close + stroke.inward.length * wind.sampleMs)) continue;
          const opening = local >= stroke.open && local < stroke.close;
          const inner = opening ? stroke.rest : stroke.edge[0];
          if (along < inner + 36 || along > width / 2 - 8 || Math.abs(along - 478) < 20) continue;
          if (Math.abs(vx + jetX) > 155 || noise(i + generation * 43 + branch.y) > (width > height ? .32 : .52)) continue;
          y = branch.y - foot;
          vx = vy = jetX = jetY = 0;
          resting = branch;
          break;
        }
      }
    }
    const dt = resting ? 0 : (ms - time) / 1000;
    const px = x + (flowX + vx + jetX) * dt, py = y + (flowY + vy + jetY) * dt;
    const fade = Math.max(0, Math.min(1, age / 720, (life - age) / 850, (height / 2 - Math.abs(py)) / 60));
    if (paper && stamp) {
      paper.globalAlpha = fade * (.57 + depth * .41) * .78;
      paper.drawImage(stamp, px - 28, py - 28);
      return;
    }
    set(node, 'transform', 'translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ')');
    set(node, 'opacity', (fade * (.57 + depth * .41)).toFixed(2));
  };
}

export function snowClock(host: Element, width: number, height: number, clearing: number, starY?: number) {
  const ink = starY === undefined ? null : document.createElement('canvas').getContext('2d');
  const paper = host.querySelector<HTMLCanvasElement>('.arc-copy')?.getContext('2d');
  const snow = Array.from(host.querySelectorAll('.snowfall text'), (node, i) => {
    const flight = starY === undefined ? null : windFlake(node, i, width, height, starY, ink, paper);
    const x = (noise(i + 57) - .5) * width;
    const offset = noise(i + 184);
    const speed = 17 + noise(i + 382) * 27;
    const alpha = .46 + .4 * noise(i + 13);
    return (ms: number, star?: StarWind) => {
      if (flight && star) return flight(ms, star);
      const y = (fraction(offset + ms * speed / (height * 1000)) - .5) * height;
      const drift = x + 19 * Math.sin(i + ms / 1470) + 8 * Math.sin(i * .5 + ms / 845);
      const fade = Math.min(1, (height / 2 - Math.abs(y)) / 62);
      const air = clearing ? Math.min(1, Math.max(.09, (Math.abs(drift) - clearing - y * .12) / 116)) : 1;
      set(node, 'transform', 'translate(' + drift.toFixed(1) + ' ' + y.toFixed(1) + ')');
      set(node, 'opacity', (fade * air * alpha).toFixed(2));
    };
  });
  const layer = host.querySelector<SVGGElement>('.snowfall');
  return (time: number, star?: StarWind) => {
    if (paper && layer) set(layer, 'visibility', star ? 'hidden' : 'visible');
    if (paper && star) {
      paper.save();
      paper.setTransform(1, 0, 0, 1, width / 2, height / 2);
    }
    snow.forEach(paint => paint(time, star));
    if (paper && star) paper.restore();
  };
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
      <g className="star-radiance">
        <g className="frost-rays" fill="var(--glint)">
          {range(10).map(i => <path key={i} transform={`rotate(${i * 36})`} d={i % 5 === 0 ? 'M-1 -33L0 -54L1 -33Z' : 'M-1 -34L0 -82L1 -34Z'} />)}
        </g>
        <circle r="108" fill="url(#starlight)" />
        <circle className="lit-aura" r="137" fill="url(#starlight)" opacity="0" />
        <circle className="opening-halo" r="66" opacity="0" fill="url(#starlight)" />
        <text y="32" fill="var(--lit)" filter="url(#glow-far)" opacity=".86">*</text>
        <text y="32" fill="var(--glint)" filter="url(#glow-near)" opacity=".68">*</text>
      </g>
      <g className="star-glyph">
        <text className="star-base" y="32" fill="var(--glint)">*</text>
        <text className="star-core" y="32" opacity="0" fill="var(--glint)">*</text>
      </g>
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

export type TrainScene = 'village' | 'fireworks' | 'harbor' | 'city' | NewRoute | Excursion;
// Repeated units stay within one camera width, even between two stations.
const ferry = [
  '          |>', '      ____|___', '     | # # # |__', '  ___|_______|__|___',
  '  \\   o   o   o   /', '~~~\\_____________/~~~~',
];
const viaduct = [
  '____________________',
  '==+==============+==',
  ' /|\\            /|\\ ',
  '/ | \\__________/ | \\',
  '  ||            ||  ',
  ' _||_          _||_ ',
];
function Harbor() {
  return <g className="moving-backdrop backdrop-harbor">
    <Track span={1188} speed={11}>
      <Print x={-594} y={-105} size={18} tone="coast" lines={[
        '         __                       _/\\_                 __',
        '   __..-´  \\___           ___..--´    \\___       __..-´  \\__',
        '~~´             \\_________/               \\_____..´        \\______',
      ]} />
    </Track>
    <Track span={1360} speed={29}>
      <g data-bob="1"><Print x={-275} y={-135} size={34} tone="ship" lines={ferry} /></g>
      <Print x={373} y={-120} size={20} tone="ship distant-ship" lines={['    |>', ' ___|__', ' \\____/~~']} />
      <Print x={-610} y={55} size={21} tone="harbor-wave" lines={[
        '    ~~~    ~             ~~~~~~                       ~~~~~   ~~        ~~',
        '                 ~~               ~~~       ~~~~                ~~~~~~                       ~~~',
      ]} />
    </Track>
    <Track span={1200} speed={63}>
      {[-600, -300, 0, 300].map(x => <Print key={x} x={x} y={102} size={25} tone="harbor-bridge" lines={viaduct} />)}
    </Track>
  </g>;
}

function Firework({ x, y, size = 1, phase }: { x: number; y: number; size?: number; phase: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`} className="ascii-firework" data-phase={phase}>
    <text className="firework-rocket">*</text>
    {range(30).map(i => <text key={i} className="firework-spark" data-ray={i}>
      {['*', '+', '·', '*', '˚'][i % 5]}
    </text>)}
  </g>;
}

export function fireworksClock(host: Element) {
  const displays = Array.from(host.querySelectorAll<SVGGElement>('.ascii-firework'), display => {
    const phase = Number(display.dataset.phase);
    const rocket = display.querySelector('.firework-rocket')!;
    const sparks = Array.from(display.querySelectorAll<SVGTextElement>('.firework-spark'), spark => {
      const i = Number(spark.dataset.ray), angle = (i % 15) * Math.PI * 2 / 15 + (i > 14 ? .11 : 0);
      return { spark, dx: Math.cos(angle), dy: Math.sin(angle), radius: i > 14 ? 50 : 92 + noise(i) * 21 };
    });
    return (time: number, still: boolean) => {
      const t = still ? .47 : fraction(time / 5400 + phase);
      set(rocket, 'transform', `translate(${8 * Math.sin(t * 9)} ${220 * (1 - Math.min(1, t / .23))})`);
      set(rocket, 'opacity', t < .23 ? String(Math.sin(t / .23 * Math.PI)) : '0');
      const age = Math.max(0, Math.min(1, (t - .23) / .65));
      const expansion = 1 - Math.pow(1 - age, 2.4);
      const alpha = t < .23 || t > .88 ? 0 : Math.min(1, age * 14) * Math.pow(1 - age, .8);
      sparks.forEach(({spark, dx, dy, radius}) => {
        const r = 5 + radius * expansion;
        set(spark, 'transform', `translate(${(dx * r).toFixed(2)} ${(dy * r + age * age * 46).toFixed(2)})`);
        set(spark, 'opacity', alpha.toFixed(3));
      });
    };
  });
  return (time: number, still: boolean) => displays.forEach(paint => paint(time, still));
}

function Station() {
  return <g className="moving-backdrop backdrop-fireworks">
    <Track span={1160} speed={15}>
      <Firework x={-62} y={-210} size={1.04} phase={0} />
      <Firework x={382} y={-204} size={.64} phase={.32} />
      <Firework x={-452} y={-190} size={.48} phase={.61} />
    </Track>
    <Track span={1450} speed={56}>
      <Print x={-466} y={-87} size={30} tone="station" lines={steeple} />
      <Print x={152} y={-11} size={24} tone="station" lines={bakery} />
      <Print x={609} y={-30} size={27} tone="station" lines={['    ___', '   /___\\', '   | # |', '   |___|', '   | # |', '   |   |', '___|___|___']} />
    </Track>
    <Track span={1152} speed={84}>
      <Print x={-576} y={142} size={24} tone="platform" lines={['_'.repeat(80), '---+------------'.repeat(5), '   |            '.repeat(5)]} />
      <Print x={-100} y={81} size={30} tone="station-detail" lines={[' .--------.', ' |________|', '_|_|____|_|_']} />
    </Track>
  </g>;
}

function City() {
  const span = 3180, speed = 48;
  return <g className="moving-backdrop backdrop-city">
    <defs>
      <mask id="city-middle-cut" maskUnits="userSpaceOnUse" x="-2600" y="-1000" width="5200" height="2200">
        <rect x="-2600" y="-1000" width="5200" height="2200" fill="white" />
        <Track span={span} speed={speed}>{cityBlocks.map(block => <g key={block.x}>
          <Building block={block} solid /><CityPlinth block={block} solid />
        </g>)}</Track>
      </mask>
      <mask id="city-sky-cut" maskUnits="userSpaceOnUse" x="-2600" y="-1000" width="5200" height="2200">
        <rect x="-2600" y="-1000" width="5200" height="2200" fill="white" />
        <Track span={span} speed={16}>{skylineBlocks.map(block => <Building key={block.x} block={block} solid />)}</Track>
      </mask>
    </defs>
    <g mask="url(#city-middle-cut)" className="city-skyline">
      <g mask="url(#city-sky-cut)">
        <TrainSky />
        <Track span={1163} speed={6}>
          <Print x={-555} y={-230} size={34} tone="ridge" lines={ridge} />
        </Track>
      </g>
      <Track span={span} speed={16}>
        {skylineBlocks.map(block => <Building key={block.x} block={block} />)}
      </Track>
    </g>
    <Track span={span} speed={speed}>
      {cityBlocks.map(block => <g key={block.x}>
        <Building block={block} /><CityPlinth block={block} />
      </g>)}
      <Print x={-1625} y={222} size={17} tone="street-edge" lines={[
        '_'.repeat(312),
        '   .     .      .         .     .        .    .       .        .        .         .         .       '.repeat(3),
      ]} />
    </Track>
    <Track span={1200} speed={85}>
      {[-600, -200, 200].map(x => <Print key={x} x={x} y={246} size={24} tone="urban-viaduct" lines={[
        '____________________________', '==+====================+====', '  |                    |', ' /|\\                  /|\\', '/ | \\                / | \\',
      ]} />)}
    </Track>
  </g>;
}

function MovingBackdrop({ scene }: { scene: Exclude<TrainScene, 'village'> }) {
  if (scene === 'fireworks') return <Station />;
  if (scene === 'harbor') return <Harbor />;
  if (scene === 'city') return <City />;
  if (isExcursion(scene)) return <ScenicView scene={scene}><TrainSky /></ScenicView>;
  return <NewBackdrop scene={scene}><TrainSky /></NewBackdrop>;
}

const platformCanopy = ['       ___________________', '      /__________________/|', '      `------------------´|', '        |             |  |', '        |             |  |', '        |             |  |', '        |             |  |', '        |             |  |', '        |             |  |', '        |             |  |', '     ___|_____________|__|___'];
function SceneForeground({ scene, solid = false }: { scene: Exclude<TrainScene, 'village'>; solid?: boolean }) {
  if (scene === 'city') return <Track span={2440} speed={115}>
    <g className="near-buildings">{nearBlocks.map(block => <Building key={block.x} block={block} solid={solid} />)}</g>
  </Track>;
  if (scene === 'harbor') return <Track span={1840} speed={122}>
    {solid ? <g fill="black"><path d="M249 51h42v363h-42Z M170 397h160v96H170Z" /><path d="M-460 365h126v105h-126Z" /></g> : <>
      <Print x={131} y={40} size={32} tone="harbor-crane" lines={[
        '      +--------------+------', '     /|\\  /|\\  /|\\  /|  |', '    /_|_\\/_|_\\/_|_\\/_|  |',
        '      | |            |  |', '      | |            |  J', '      | |            |', '      | |', '      | |', '      | |', '    __|_|__',
      ]} />
      <Print x={170} y={402} size={30} tone="port-crates" lines={[' .------._____', ' | / / /|# # |', '_|/_/_/_|____|___']} />
      <Print x={-460} y={370} size={27} tone="port-crates" lines={[' .-------.', ' | / / / |', '_|_______|___']} />
    </>}
  </Track>;
  if (isExcursion(scene)) return <ScenicFront scene={scene} solid={solid} />;
  if (scene !== 'fireworks') return <NewFront scene={scene} solid={solid} />;
  return <Track span={1840} speed={116}>
    {solid ? <g fill="black"><path d="M251 -41h362v75H251Z M274 30h12v221h-12Z M543 30h12v221h-12Z" /><path d="M298 230h109v52H298Z M-376 170h20v210h-20Z" /></g> : <>
      <Print x={118} y={-40} size={32} tone="station-canopy" lines={platformCanopy} />
      <Print x={276} y={232} size={26} tone="station-sign" lines={[' .------.', ' |  02  |', ' `------´']} />
      <Print x={-410} y={168} size={29} tone="signal-post" lines={[' .-.', ' |#|', ' |_|', '  |', '  |', '  |', '  |', '  |', '__|__']} />
    </>}
  </Track>;
}

function SceneRailings({ scene }: { scene: Exclude<TrainScene, 'village'> }) {
  if (isExcursion(scene)) return <ScenicBase scene={scene} />;
  if (scene !== 'city' && scene !== 'harbor' && scene !== 'fireworks') return <NewBase scene={scene} />;
  return <Track span={1200} speed={164}>
    {scene === 'city' ? range(3).map(i => <Print key={i} x={-600 + i * 400} y={382} size={28} tone="near-viaduct" lines={[
      '========================', '      /|      |\\', '     / |      | \\', '    /  |      |  \\',
    ]} />) : scene === 'harbor' ? <Print x={-600} y={458} size={25} tone="quay-edge" lines={[
      '_'.repeat(80), '   ||       ||       ||       ||       ||       ||       ||', '~~~||~~~~~~~||~~~~~~~||~~~~~~~||~~~~~~~||~~~~~~~||~~~~~~~||~~~',
    ]} /> : <Print x={-600} y={450} size={25} tone="platform-edge" lines={[
      '----  ----  ----  ----  ----  ----  ----  ----  ----  ----  ----  ----  ----  ----', '_'.repeat(80),
    ]} />}
  </Track>;
}

function Journey({ scene, landscape, children }: { scene: Exclude<TrainScene, 'village'>; landscape: boolean; children: ReactNode }) {
  const behindFront = !['harbor', 'fireworks'].includes(scene);
  return <g clipPath="url(#journey-scene-window)">
    <defs>
      <clipPath id="journey-scene-window"><rect x="-1040" y="-468" width="2080" height="978" /></clipPath>
      <mask id="journey-front-cut" maskUnits="userSpaceOnUse" x="-2600" y="-1000" width="5200" height="2200">
      <rect x="-2600" y="-1000" width="5200" height="2200" fill="white" />
      <g fill="black"><SceneForeground scene={scene} solid /></g>
    </mask></defs>
    <g mask="url(#journey-front-cut)">
      {(scene === 'harbor' || scene === 'fireworks') && <TrainSky />}
      <SnowField band="hills" landscape={landscape} />
      <MovingBackdrop scene={scene} />
      <SnowField band="street" landscape={landscape} />
      {children}
      {behindFront && <SceneRailings scene={scene} />}
      <SnowField band="track" landscape={landscape} />
    </g>
    <SceneForeground scene={scene} />
    {!behindFront && <SceneRailings scene={scene} />}
    <SnowField band="lens" landscape={landscape} />
  </g>;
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
      <Print x={-228} y={-62} size={36} tone="cabin" lines={stationFront} />
    </g>
    <Print x={-273} y={-78} size={34} tone="cabin" lines={cabin} />
    <g className="smoke chimney" transform="translate(115 -88)">
        {['˚', ')', '~', '(', '˚', '~'].map((glyph, i) =>
          <text key={i} style={{ fontSize: 25, textAnchor: 'middle' }}>{glyph}</text>)}
      </g>
    <g transform="translate(1140 0)">
      <Print x={-213} y={-41} size={38} tone="cabin" lines={shopFront} />
    </g>
  </Track>;
}

export function Village({ landscape, children, scene = 'village' }: { landscape: boolean; children?: ReactNode; scene?: TrainScene }) {
  const moving = !!children;
  if (moving && scene !== 'village') return <g className="village" transform={landscape ? 'scale(.89)' : undefined} aria-hidden="true">
    <Journey scene={scene} landscape={landscape}>{children}</Journey>
  </g>;
  return <g className="village" transform={landscape ? 'scale(.89)' : undefined} aria-hidden="true">
    {moving && <defs><mask id="village-front-cut" maskUnits="userSpaceOnUse" x="-2600" y="-1000" width="5200" height="2200">
      <rect x="-2600" y="-1000" width="5200" height="2200" fill="white" />
      <Track span={3420} speed={75}>{streetTrees.map(tree => <g key={tree.x} transform={'translate(' + tree.x + ' 38)'}>
        <path fill="black" d="M377 -7L421 87H399L445 186H422L489 316H399V350H357V316H267L334 186H311L357 87H335Z" />
      </g>)}</Track>
    </mask>
    <mask id="village-house-cut" maskUnits="userSpaceOnUse" x="-1100" y="-820" width="2200" height="1640">
      <rect x="-1100" y="-820" width="2200" height="1640" fill="white" />
      <Track span={3420} speed={75}>
        <path fill="black" transform="translate(-1140 0)" d="M-162 205V-17L-137 -51L-112 -17V59H107L133 94V205Z" />
        <path fill="black" transform="translate(0 0)" d="M-184 106L-102 -23H79V-83H149V-23H188L242 87V208H-161V106Z" />
        <path fill="black" transform="translate(1140 0)" d="M-142 205V-12L-119 -40H166V168L122 205Z" />
      </Track>
    </mask></defs>}
    <g mask={moving ? 'url(#village-front-cut)' : undefined}>
    <g mask={moving ? 'url(#village-house-cut)' : undefined}>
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
    </g>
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
    </g>
    <Track span={3420} speed={moving ? 75 : 0}>
      {(moving ? streetTrees : [streetTrees[1]]).map(tree => <g key={tree.x} transform={moving ? 'translate(' + tree.x + ' 38)' : undefined}>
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
