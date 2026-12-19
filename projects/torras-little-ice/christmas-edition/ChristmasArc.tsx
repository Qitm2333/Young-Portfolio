import { useMemo } from 'react';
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

// Use the actual Off the page baselines, including its off-page centre and rhythm.
function tracks(width: number, height: number) {
  let phrase = 0;
  const inserts = notes.filter(([, words]) => words.length);
  const plain = notes.filter(([, words]) => !words.length);
  return createCurveField('arc', width, height).map(lane => ({
    ...lane, ribbon: lane.symbol && (lane.id === 6 || lane.id === 15),
    line: lane.symbol ? inserts[phrase++ % inserts.length] : plain[lane.id % plain.length],
  }));
}

export function ChristmasArc({ width, height }: { width: number; height: number }) {
  const lanes = useMemo(() => tracks(width, height), [width, height]);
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

function prepareCopy(root: HTMLElement, width: number, height: number) {
  const ctx = root.querySelector<HTMLCanvasElement>('.arc-copy')!.getContext('2d')!;
  const fonts = Array.from(root.querySelectorAll<SVGTextElement>('.christmas-arc > defs text'), text => ({
    base: prepareType(text), focus: prepareType(text.querySelector('tspan')!),
  }));
  const laneText = ({ curve, italic, symbol, ribbon, line: [before, , after], focus, id }: ReturnType<typeof tracks>[number]) => {
    const font = fonts[Number(italic)];
    const highlight = (s: string, all: boolean) => all ? '*' + s.replaceAll('*', '') + '*' : s;
    // Text between successive gifts: end of one sentence, a short aside,
    // and the beginning of the next. The seam is inside the wrapped cube.
    const aside = ['snow at dusk', 'a little light', 'one more song', 'all is quiet', 'winter mail'][id % 5];
    const text = symbol ? highlight(after, id % 5 === 4) + '. ' + aside + '. ' + highlight(before, focus)
      : before + ' ' + after + '. ' + copy(id) + ' ';
    const glyphs = text.split('*').flatMap((part, i) => {
      const type = i % 2 ? font.focus : font.base;
      return Array.from(part, ch => ch === ' ' ? null : type.chars.get(ch));
    });
    const visible = curve.points.flatMap(({ x, y }, i) =>
      x > -48 && x < width + 48 && y > -48 && y < height + 48 ? [curve.lengths[i]] : []);
    const first = visible[0] ?? 0, last = visible.at(-1) ?? 0;
    const length = glyphs.length * font.base.advance;
    const pitch = ribbon ? 1320 : symbol ? Math.max(1190, length + 220) : length;
    const draw = (start: number, edge: number) => {
      const step = (pitch - 2 * edge) / glyphs.length;
      const origin = start + edge + step / 2;
      const from = Math.max(0, Math.ceil((first - origin) / step));
      const to = Math.min(glyphs.length - 1, Math.floor((last - origin) / step));
      for (let i = from; i <= to; i++) {
        const glyph = glyphs[i];
        if (!glyph) continue;
        const { x, y, tx, ty } = curveAt(curve, origin + i * step);
        ctx.setTransform(tx, ty, -ty, tx, x, y);
        ctx.drawImage(glyph.atlas, glyph.sx, 0, tile, tile, -cell / 2, -cell / 2, cell, cell);
      }
    };
    return { first, last, pitch, draw };
  };
  return { laneText, clear() { ctx.resetTransform(); ctx.clearRect(0, 0, width, height); } };
}

// Score the lanes in groups of three: two gift lines and a quiet line of
// paper type. Each run keeps one speed through folds and off-screen wraps.
function laneSpeed({ id, symbol, ribbon }: ReturnType<typeof tracks>[number]) {
  if (ribbon) return id === 6 ? 1.62 : .72;
  if (!symbol) return [.46, .69, .54, .82][Math.floor(id / 3) % 4];
  return [1.29, .84, 1.55, .95, 1.38, .76][(Math.floor(id / 3) * 2 + (id % 3 === 2 ? 1 : 0)) % 6];
}
const wrap = (s: number, period: number) => ((s % period) + period) % period;

export function prepareArc(root: HTMLElement, width: number, height: number) {
  const lanes = tracks(width, height);
  const { laneText, clear } = prepareCopy(root, width, height);
  const center = arcCenter(width, height);
  const sky = root.querySelector<HTMLElement>('.pine-skylight');
  // Match the off-page centre of the type paths, including in landscape.
  sky?.style.setProperty('--arc-origin', `${100 * center.x / width}% ${100 * center.y / height}%`);
  const lamps: ReturnType<typeof prepareInsertLight>[] = [];
  const { wind, add } = paperWind(nightPeriod, { x: center.x - width / 2, y: center.y - height / 2 });
  const draws = Array.from(root.querySelectorAll<SVGGElement>('.christmas-arc > .curve-lane'), (group, i) => {
    const { curve, anchor } = lanes[i];
    const { first, last, pitch, draw } = laneText(lanes[i]);
    const speed = (curve.length / arcSweep) * .000019 * laneSpeed(lanes[i]);
    const place = (node: Element, distance: number) => {
      const { x, y, tx, ty } = curveAt(curve, distance);
      set(node, 'transform', 'matrix(' + [tx, ty, -ty, tx, x, y].join(' ') + ')');
    };
    const fold = group.querySelector<SVGGElement>('.fold');
    const paint = fold && prepareFold(fold, nightPeriod, i % 4 === 0 ? 2540 : 980,
      { inertia: 'overprint', singleReveal: true });
    if (sky && fold && paint) lamps.push(prepareInsertLight(fold, paint, nightPeriod));
    const slots = group.querySelectorAll('.arc-slot');
    const slotStart = (time: number) => first - 260 + wrap(anchor + time * speed - first + 260, pitch);
    if (paint) slots.forEach((_, k) => add(paint, time => {
      const { x, y, tx, ty } = curveAt(curve, slotStart(time) + k * pitch);
      return { x: x - width / 2, y: y - height / 2, dx: tx, dy: ty };
    }));
    const thread = group.querySelector('.thread .ribbon');
    const crosses = group.querySelectorAll('.thread .cross');
    return (time: number, still: boolean) => {
      const position = anchor + (still ? 0 : time * speed);
      const edge = paint ? paint(time, still) + 24 : 0;
      // Recycle only beyond the edge of the artwork, never during a reveal.
      const start = slotStart(still ? 0 : time);
      slots.forEach((node, k) => place(node, start + k * pitch));
      if (thread) {
        set(thread, 'stroke-dasharray', (pitch - 2 * edge) + ' ' + 2 * edge);
        set(thread, 'stroke-dashoffset', String(-start - edge));
        const crossStart = first + wrap(position - first + pitch / 4, pitch / 2);
        crosses.forEach((node, k) => place(node, crossStart + k * pitch / 2));
      } else {
        for (let s = start - pitch; s <= last; s += pitch) draw(s, edge);
      }
    };
  });
  return (time: number, still: boolean) => {
    clear();
    // Current has no crown. The open lanes light the sky together instead.
    if (sky && lamps.length) {
      const light = lamps.reduce((sum, lamp) => sum + lamp(time, still), 0) / lamps.length;
      paintSkylight(sky, Math.sin(light * Math.PI / 2));
    }
    draws.forEach(draw => draw(time, still));
    return wind;
  };
}
