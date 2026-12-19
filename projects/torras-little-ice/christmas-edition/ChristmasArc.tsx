import { useMemo } from 'react';
import { createArcFlow } from './arcFlow';
import { paperWind } from './Winter';
import { arcCenter, arcSweep, createCurveField, curveAt } from '../motion-edition/curvedField';
import { Fold, prepareFold, set } from './fold';
import { nightPeriod, paintSkylight, prepareInsertLight } from './Night';

// Asterisks inside a line mark the small phrases that come forward out of the paper.
type Line = [before: string, inserts: string[], after: string];
const notes: Line[] = [
  ['another december', ['again', 'at last', 'already'], 'before we knew it'],
  ['in the morning', ['❄️', 'shh…', 'quietly'], 'the first snow fell'],
  ['all the way *home*', [], 'with snow on our sleeves'],
  ['one more song', ['♪ ♫', '🔔', '♪'], 'on the radio'],
  ['i kept', ['a light', 'a star', '🕯️'], 'on for you'],
  ['by the window', [], '*waiting* for the last train'],
  ['under the *tree*', ['🎁', '💌', 'for you'], 'with your name on it'],
  ['the air smells of', ['cinnamon', 'pine', 'oranges'], 'and *warm* wool'],
  ['slow down', [], 'just *a little* longer'],
  ['on the doorstep', ['tap tap', 'knock!', 'psst…'], 'someone is here'],
  ['you made it', ['(っ˘ᵕ˘)っ', '(˶>﹏<˶)', '(づ◡‿◡)づ'], 'just in time'],
  ['a little *merry*', ['Christmas', 'moment', 'magic'], 'to you'],
  ['we left', [], 'our boots *outside*'],
  ['a cup of', ['☕️', 'tea', 'joy'], 'in *both* hands'],
  ['at the table', ['for two', '♡', 'together'], 'one seat kept warm'],
  ['*stay* for one more song', [], 'until the fire goes out'],
  ['one last', ['wish', 'dance', '⭐️'], 'before midnight'],
  ['under the stars', ['✳', '☾', '＊'], 'the whole town sleeps'],
  ['we count', [], '*snowflakes* instead of sheep'],
  ['tomorrow', ['again', 'at dawn', 'at six'], 'on the first train'],
  ['somewhere', ['nearby', 'far away', 'upstairs'], 'the bells begin'],
];
const paperText = [
  'a little snow caught in the folds of your coat. all the way back home.',
  'somewhere between the last train and the first light of morning.',
  'a window left open, a letter folded twice. i remember that winter.',
  'leave the light on. the sound of footsteps grows a little louder.',
  'the stars come out one at a time. the house goes very quiet.',
  'i heard the bells from the kitchen. the cat is fast asleep again.',
  'a red scarf and two warm hands, a tiny paper star in your pocket.',
  'and all through the night the snow kept falling, softly, softly.',
  'december twenty-fourth. a little more room at the table this year.',
];
function copy(i: number) { return paperText[(i + paperText.length * 4) % paperText.length]; }

export function arcLabel(index: number) {
  return notes.map(([l, w, r]) => [l, w[index], r].filter(Boolean).join(' ').replaceAll('*', '')).join(' ');
}

// Match the two red baselines in the original print. Three sets of nine
// rows span both diagonals, including the off-page turnover at each end.
const rowStep = 88, ribbonRows = 9, ribbonStep = rowStep * ribbonRows;
const rows = ribbonRows * 3;
function tracks(width: number, height: number, halo: boolean) {
  let phrase = 0, extra = 0;
  const inserts = notes.filter(([, words]) => words.length);
  const plain = notes.filter(([, words]) => !words.length);
  const field = createCurveField('arc', width, height);
  const base = Math.round(field[0].curve.length / arcSweep);
  const insertCount = field.filter(lane => lane.symbol).length;
  return Array.from({ length: halo ? rows : field.length }, (_, id) => {
    // Continue the score past the old viewport. A row that starts in a
    // corner will eventually cross the whole page, so keep its insert.
    const lane = field[id] ?? field[id - ribbonRows];
    const symbol = halo ? id % 3 !== 1 : lane.symbol;
    const ribbon = symbol && id % ribbonRows === 6;
    // Keep the original gifts on their baselines when filling in the margins.
    const line = symbol ? inserts[(field[id]?.symbol ? phrase++ : insertCount + extra++) % inserts.length]
      : plain[id % plain.length];
    return { ...lane, id, symbol, ribbon, line, base, radius: base + id * rowStep };
  });
}

export function ChristmasArc({ width, height, halo }: { width: number; height: number; halo: boolean }) {
  const lanes = useMemo(() => tracks(width, height, halo), [width, height, halo]);
  return <g className="christmas-arc" aria-hidden="true">
    <defs>{['curve-lane', 'curve-lane curve-italic'].map(style =>
      <g key={style} className={style}><text>m<tspan className="curve-copy-focus">m</tspan></text></g>
    )}</defs>
    {lanes.map(({ id, curve, ribbon, line: [, words], symbol, italic }) => {
      return <g key={id} className={'curve-lane' + (italic ? ' curve-italic' : '')}>
        {ribbon && <g className="thread">
          <path className="ribbon" d={curve.path} />
          {[0, 1, 2, 3].map(k => <path className="cross" key={k} d="M-18 -18L18 18M18 -18L-18 18M0 -34V34" />)}
        </g>}
        {symbol && <>
          <g className="arc-slot"><g id={'arc-gift-' + id} className={italic ? 'arc-insert arc-slant' : 'arc-insert'}>
            <Fold gift delay={id * 1417 % 6600} tone={id % 3 === 0 ? 'red-type' : ''}>
              {words.map((word, k) => <text key={k} textAnchor="middle" dominantBaseline="central" className={/\p{Extended_Pictographic}/u.test(word) ? 'arc-emoji' : 'arc-word'}>{word}</text>)}
            </Fold>
          </g></g>
          <use className="arc-slot" href={'#arc-gift-' + id} />
          {halo && <use className="arc-slot" href={'#arc-gift-' + id} />}
        </>}
      </g>;
    })}
  </g>;
}

// Cache the four type treatments once. SVG startOffset forces the browser to
// lay out entire text paths, including thousands of letters outside the frame.
const cell = 64, tile = cell * 2;
const alphabet = Array.from(new Set(paperText.join('') + notes.map(([a, , b]) => a + b).join('') + '. '));
function prepareType(sample: SVGTextContentElement) {
  const style = getComputedStyle(sample);
  const atlas = document.createElement('canvas');
  atlas.width = tile * alphabet.length;
  atlas.height = tile;
  const ctx = atlas.getContext('2d')!;
  ctx.scale(tile / cell, tile / cell);
  ctx.font = style.font || [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
  ctx.fillStyle = style.fill;
  ctx.textAlign = 'center';
  const metrics = ctx.measureText('m');
  const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
  const chars = new Map(alphabet.map((char, i) => {
    ctx.fillText(char, (i + .5) * cell, cell / 2 + baseline);
    return [char, { atlas, sx: i * tile }];
  }));
  return { chars, advance: metrics.width + parseFloat(style.letterSpacing) };
}

type PointAt = (distance: number) => ReturnType<typeof curveAt>;
function prepareCopy(root: HTMLElement, width: number, height: number, halo: boolean) {
  const ctx = root.querySelector<HTMLCanvasElement>('.arc-copy')!.getContext('2d')!;
  const fonts = Array.from(root.querySelectorAll<SVGTextElement>('.christmas-arc > defs text'), text => ({
    base: prepareType(text), focus: prepareType(text.querySelector('tspan')!),
  }));
  const laneText = ({ italic, symbol, ribbon, line: [before, , after], focus, id }: ReturnType<typeof tracks>[number]) => {
    const font = fonts[Number(italic)];
    const highlight = (s: string, all: boolean) => all ? '*' + s.replaceAll('*', '') + '*' : s;
    // Text between successive gifts: end of one sentence, a short aside,
    // and the beginning of the next. The seam is inside the wrapped cube.
    const aside = ['snow at dusk', 'a little light', 'one more song', 'all is quiet', 'winter mail'][id % 5];
    const text = symbol ? highlight(after, id % 5 === 4) + '. ' + aside + '. ' + highlight(before, focus)
      : before + ' ' + after + '. ' + copy(id) + ' ';
    // Alternate the emphasis between upright and italic as new rings arrive.
    const accent = halo ? fonts[Math.floor(id / 3) % 2].focus : font.focus;
    const glyphs = text.split('*').flatMap((part, i) => {
      const type = i % 2 ? accent : font.base;
      return Array.from(part, ch => ({
        glyph: ch === ' ' ? null : type.chars.get(ch),
        advance: halo ? type.advance : font.base.advance,
      }));
    });
    const length = glyphs.reduce((sum, item) => sum + item.advance, 0);
    const pitch = ribbon ? 1320 : symbol ? Math.max(1190, length + 220) : length;
    const draw = (start: number, edge: number, first: number, last: number, pointAt: PointAt) => {
      const available = Math.max(1, pitch - 2 * edge);
      const tracking = halo ? Math.min(1, available / length) : available / length;
      const runLength = length * tracking;
      let cursor = start + edge + (available - runLength) / 2;
      for (let i = 0; i < glyphs.length; i++) {
        const item = glyphs[i];
        const advance = item.advance * tracking;
        const origin = cursor + advance / 2;
        if (origin >= first && origin <= last && item.glyph) {
          const { x, y, tx, ty } = pointAt(origin);
          ctx.setTransform(tx, ty, -ty, tx, x, y);
          ctx.drawImage(item.glyph.atlas, item.glyph.sx, 0, tile, tile, -cell / 2, -cell / 2, cell, cell);
        }
        cursor += advance;
      }
    };
    return { pitch, draw };
  };
  return { laneText, clear() { ctx.resetTransform(); ctx.clearRect(0, 0, width, height); } };
}

// The two gift lines and the quieter line between them keep their speed ratios.
function laneSpeed({ id, symbol, ribbon }: ReturnType<typeof tracks>[number]) {
  if (ribbon) return id === 6 ? 1.62 : id === 15 ? .72 : 1.14;
  if (!symbol) return [.46, .69, .54, .82][Math.floor(id / 3) % 4];
  return [1.29, .84, 1.55, .95, 1.38, .76][(Math.floor(id / 3) * 2 + (id % 3 === 2 ? 1 : 0)) % 6];
}
const wrap = (s: number, period: number) => ((s % period) + period) % period;

const omega = 2 * Math.PI / nightPeriod;
// The radial score contains a soft launch, a soft landing, and a real hold.
const arcFlow = createArcFlow(nightPeriod, ribbonStep);
function orbitTime(time: number) {
  const t = Math.max(0, time - 140);
  return time + 1.5 * .5 * (t - Math.sin(omega * t) / omega);
}


export function prepareArc(root: HTMLElement, width: number, height: number) {
  const center = arcCenter(width, height);
  const sky = root.querySelector<HTMLElement>('.pine-skylight');
  const lanes = tracks(width, height, !!sky);
  const { laneText, clear } = prepareCopy(root, width, height, !!sky);
  const firstPoint = lanes[0].curve.points[0];
  const startAngle = Math.atan2(firstPoint.y - center.y, firstPoint.x - center.x);
  const rightAngle = Math.atan2(height - center.y, width - center.x) - startAngle;
  const inner = lanes[0].base - rowStep;
  if (sky) {
    // Keep the background fixed so the radial beats do not read as a camera zoom.
    sky.style.inset = '0';
    sky.style.transform = 'none';
    sky.style.setProperty('--arc-origin', `${100 * center.x / width}% ${100 * center.y / height}%`);
  }
  const lamps: ReturnType<typeof prepareInsertLight>[] = [];
  const { wind, add } = paperWind(nightPeriod, {
    x: center.x - width / 2, y: center.y - height / 2, speed: sky ? time => arcFlow.snow(time).speed : undefined,
    radial: sky ? time => arcFlow.snow(time).radial : undefined,
  });
  const draws = Array.from(root.querySelectorAll<SVGGElement>('.christmas-arc > .curve-lane'), (group, i) => {
    const { curve, anchor, radius } = lanes[i];
    const { pitch, draw } = laneText(lanes[i]);
    const original = curve.length / arcSweep;
    const speed = original * .000019 * laneSpeed(lanes[i]);
    // Anchor distances to the bottom-right ray, beyond every visible point.
    // Anchoring to the path start made expanding marks rotate backwards.
    // Negative offsets from this ray move clockwise as the radius grows.
    const offset = anchor - original * rightAngle;
    const printBounds = sky ? [] : curve.points.flatMap(({ x, y }, j) =>
      x > -48 && x < width + 48 && y > -48 && y < height + 48 ? [curve.lengths[j]] : []);
    const orbit = (time: number) => {
      const ringRadius = sky ? inner + wrap(radius - inner + arcFlow.at(time).distance, rows * rowStep) : original;
      const position = sky ? ringRadius * rightAngle + offset + orbitTime(time) * speed : anchor + time * speed;
      // Intersect the circle with the padded page in the upper right quadrant.
      const first = sky ? ringRadius * (Math.max(-Math.asin(Math.min(1, (center.y + 48) / ringRadius)),
        -Math.acos((-48 - center.x) / ringRadius)) - startAngle) : printBounds[0] ?? 0;
      const last = sky ? ringRadius * (Math.min(-Math.acos(Math.min(1, (width + 48 - center.x) / ringRadius)),
        -Math.asin(Math.min(1, (center.y - height - 48) / ringRadius))) - startAngle) : printBounds.at(-1) ?? 0;
      const start = first - 260 + wrap(position - first + 260, pitch);
      return { r: ringRadius, first, last, start };
    };
    const pointOnRing = (distance: number, r: number) => {
      if (!sky) return curveAt(curve, distance);
      const angle = startAngle + distance / r;
      const tx = -Math.sin(angle), ty = Math.cos(angle);
      return { x: center.x + r * ty, y: center.y - r * tx, tx, ty };
    };
    const place = (node: Element, distance: number, r: number) => {
      const { x, y, tx, ty } = pointOnRing(distance, r);
      set(node, 'transform', 'matrix(' + [tx, ty, -ty, tx, x, y].join(' ') + ')');
    };
    const fold = group.querySelector<SVGGElement>('.fold');
    const paint = fold && prepareFold(fold, nightPeriod, i % 4 === 0 ? 2540 : 980,
      { inertia: 'overprint', singleReveal: true });
    if (sky && fold && paint) lamps.push(prepareInsertLight(fold, paint, nightPeriod));
    const slots = group.querySelectorAll('.arc-slot');
    if (paint) slots.forEach((_, k) => add(paint, time => {
      const { r, start } = orbit(time);
      const { x, y, tx, ty } = pointOnRing(start + k * pitch, r);
      return { x: x - width / 2, y: y - height / 2, dx: tx, dy: ty };
    }));
    const ribbon = group.querySelector('.thread .ribbon');
    const crosses = group.querySelectorAll('.thread .cross');
    return (time: number, still: boolean) => {
      const { r, start, first, last } = orbit(still ? 0 : time);
      const edge = paint ? paint(time, still) + 24 : 0;
      slots.forEach((node, k) => place(node, start + k * pitch, r));
      if (ribbon) {
        // Thread, marks, gaps and gifts share the same radius and origin.
        const scale = r / original;
        if (sky) {
          set(ribbon, 'transform', `matrix(${scale} 0 0 ${scale} ${center.x * (1 - scale)} ${center.y * (1 - scale)})`);
          set(ribbon, 'stroke-width', String(2.2 / scale));
        }
        set(ribbon, 'stroke-dasharray', (pitch - 2 * edge) / scale + ' ' + 2 * edge / scale);
        set(ribbon, 'stroke-dashoffset', String((-start - edge) / scale));
        const crossStart = first + wrap(start - first + pitch / 4, pitch / 2);
        crosses.forEach((node, k) => place(node, crossStart + k * pitch / 2, r));
      } else {
        const pointAt = (distance: number) => pointOnRing(distance, r);
        for (let s = start - pitch; s <= last; s += pitch) draw(s, edge, first, last, pointAt);
      }
    };
  });
  return (time: number, still: boolean) => {
    clear();
    // Keep the broad sweep smooth while individual inserts shimmer inside it.
    if (sky && lamps.length) {
      // Keep a small resting glow in the dark state. The expanding beat
      // still supplies the main lift, while the floor prevents the Halo from
      // disappearing between beats.
      const pulse = still ? 1 : .28 + .72 * arcFlow.glow(time);
      const light = lamps.reduce((sum, lamp) => sum + lamp(time, still), 0) / lamps.length;
      // Let the physical ring speed lead the halo. Insert lights add a quiet
      // secondary response without changing the main acceleration curve.
      paintSkylight(sky, .82 * pulse + .18 * Math.sin(light * Math.PI / 2));
      sky.style.transform = 'none';
    }
    draws.forEach(draw => draw(time, still));
    return wind;
  };
}
