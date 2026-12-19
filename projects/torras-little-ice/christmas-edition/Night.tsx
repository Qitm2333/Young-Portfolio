import { faceActionTiming, glyphs, type FaceEntry } from '../playground/Faces';
import { growthFaceClock } from '../motion-edition/growthFaceMotion';
import { Fold, foldStrokes, prepareFold, sampleMs, set } from './fold';

export const nightPeriod = 10500;
export const strands = [
  ['oh', 'look', 'for you', 'a red bow', '(っ˘ᵕ˘)っ a hug', 'a seat by the fire', 'you made it in time', '(˶>﹏<˶) come inside!', 'so glad you are here ♡'],
  ['oh', 'wait', 'a light', 'at our door', '(づ◡‿◡)づ hello', 'the kettle is on', 'one more story...', '(っ˘ᵕ˘)っ stay awhile', 'there is room for you ♡'],
  ['shh', 'hear', 'the bells', 'a soft ring', '(˶>﹏<˶) snow!', 'a single candle', 'a wish for us all', '(っ˘ᵕ˘)っ welcome home', '& a very merry Christmas'],
];
// A single inset word gives the short lines room, as in the paper wish tree.
export const nightStrands = [
  ['oh', 'look', 'a gift', '< open >', '(っ˘ᵕ˘)っ ♡', 'warm socks,', 'a cup of cocoa', '(˶>﹏<˶) for you!', 'and a hug from me'],
  ['a', 'star', 'a wish', '< hush >', '(づ◡‿◡)づ ♡', 'eyes closed,', 'count to three', '(っ˘ᵕ˘)っ now look!', 'snow everywhere! ✧'],
  ['oh', 'hear', 'a bell', 'then two', '(˶>﹏<˶) ♡', '< jingle >', 'down the lane', '(っ˘ᵕ˘)っ come in', 'we saved a seat ♡'],
];
// All three tree studies use nine bracket rows, centered on the same grid.
export const treeRadius = (strands[0].length - 1) / 2;
const printInks = { id: 'print', zh: '套印', en: 'Print', paper: '#fafaf7', ink: '#1d1b19', edge: '#125134', accent: '#e32820', light: '#15482b', snow: '#56846a' } as const;
export const nightPalettes = [
  { id: 'pine', zh: '松针', en: 'Pine', paper: '#102b26', ink: '#e9f4df', edge: '#77c6a4', accent: '#ff9277', light: '#ffe2a1', snow: '#bce4dc' },
  { id: 'halo', zh: '天光', en: 'Halo', paper: '#0c2824', ink: '#f4f4dc', edge: '#86d4ab', accent: '#ff987e', light: '#ffebb3', snow: '#e0efda' },
  { id: 'lake', zh: '冰湖', en: 'Lake', paper: '#192852', ink: '#dce9ff', edge: '#869fef', accent: '#78f1e6', light: '#ffcddd', snow: '#c7e9ff' },
  { id: 'berry', zh: '莓果', en: 'Berry', paper: '#541c35', ink: '#fff0da', edge: '#f68a94', accent: '#ffba75', light: '#ffd7ce', snow: '#ffd9e2' },
  { id: 'frost', zh: '霜白', en: 'Frost', paper: '#f2f0e7', ink: '#183b3b', edge: '#327b69', accent: '#b43a36', light: '#cf9a32', snow: '#76949a' },
  { id: 'blue-hour', zh: '蓝调', en: 'Blue hour', paper: '#172640', ink: '#f1eee4', edge: '#98b8d8', accent: '#e6a879', light: '#f3d58a', snow: '#9fc0d1' },
] as const;
export const printPalettes = [
  printInks,
  { id: 'paper', zh: '纸色', en: 'Paper', paper: '#fafaf7', ink: '#2e4b40', edge: '#58846c', accent: '#b32f39', light: '#a05b12', snow: '#557b8b' },
] as const;

const greetings = [
  ['wishing you a merry Christmas', 'and a little extra snow.'],
  ['a mitten left on the seat', 'a light in the hall.'],
  ['somewhere a kettle sings', 'there is a 🎁 here, just for you.'],
  ['the last train slows down', 'the windows fill with light.'],
  ['a little 🎄 by the window', 'and the smell of orange peel.'],
  ['may you hear the bells', 'before the snow falls.'],
  ['cookies cooling in the kitchen', 'crumbs on the floor.'],
  ['one last jingle for the road 🔔', 'a familiar voice at the door.'],
  ['outside, the street goes still', 'inside, we lose track of time.'],
];

// Typeset the whole line once. A transparent span reserves the exact space
// for the moving face, so the letters and the fold never jump with it.
const motions: Record<number, FaceEntry['motion'][]> = {
  4: ['wave', 'wave', 'bounce'],
  7: ['dash', 'wave', 'wave'],
};
export function Verse({ line, row, index, emphasis }: { line: string; row: number; index: number; emphasis?: string }) {
  const parts = line.split(' ');
  const face = parts.find(word => word.includes('('));
  const words = parts.map((word, i) => word === face || word === '<' || word === '>' ? -1 : i).filter(i => i >= 0);
  const focus = emphasis ? parts.indexOf(emphasis) : words[Math.round((words.length - 1) * (.5 + .5 * Math.sin(row * 1.35)))];
  const motion = motions[row]?.[index] ?? 'wave';
  return <g className="verse">
    <text dominantBaseline="central" textAnchor="middle">{parts.map((word, i) => {
      const tone = word === face ? 'expression slot' : i === focus ? (row % 3 === 0 ? 'glint' : 'lit-word') : '';
      return <tspan key={i}>{i ? ' ' : ''}<tspan className={tone}>{word}</tspan></tspan>;
    })}</text>
    {face && <g className="face-characters" data-motion={motion} aria-hidden="true">
      {(motion === 'wave' ? glyphs(face) : [face]).map((glyph, i) =>
        <text key={i} className="expression face-glyph" dominantBaseline="central">{glyph}</text>)}
    </g>}
  </g>;
}

export function prepareFace(verse: SVGGElement) {
  const slot = verse.querySelector<SVGTSpanElement>('.slot');
  if (!slot) return;
  const face = verse.querySelector<SVGGElement>('.face-characters')!;
  const motion = face.dataset.motion as FaceEntry['motion'];
  const timing = faceActionTiming({ id: 'inline', text: slot.textContent!, motion });
  face.style.setProperty('--action-length', `${timing.duration}ms`);
  face.style.setProperty('--action-delay', `${timing.start}ms`);
  let offset = 0;
  const letters = face.querySelectorAll('text');
  letters.forEach(letter => {
    const x = slot.getStartPositionOfChar(offset).x;
    letter.setAttribute('x', String(x));
    letter.style.setProperty('--wave-offset', `${timing.travel * offset / Math.max(2, letters.length - 1)}ms`);
    offset += letter.textContent!.length;
  });
  return (age: number, peak: number, still: boolean) => {
    const end = timing.start + timing.duration + timing.travel;
    const t = still ? end : growthFaceClock(age, peak, timing, motion);
    const delay = `${-Math.round(t)}ms`;
    if (face.style.getPropertyValue('--face-delay') !== delay) face.style.setProperty('--face-delay', delay);
  };
}

// A gift inscription replaces part of a horizontal rule. Its outside edge
// reels the line in and out, while the printed cross stays on the page.
const rules = [
  { row: 2, side: -1, label: '(っ˘ᵕ˘)っ' },
  { row: 5, side: 1, label: '(˶>﹏<˶)' },
  { row: 7, side: -1, label: '(*´꒳`*)' },
];
// Match Make room's small color glyphs, which travel with the surrounding copy.
export function SeasonalCopy({ text, focus }: { text: string; focus?: string }) {
  const at = focus ? text.indexOf(focus) : -1;
  if (focus && at >= 0) return <>
    <SeasonalCopy text={text.slice(0, at)} />
    <tspan className="print-aside">{focus}</tspan>
    <SeasonalCopy text={text.slice(at + focus.length)} />
  </>;
  return <>{text.split(/(\p{Extended_Pictographic}\uFE0F?)/u).map((part, i) =>
    /\p{Extended_Pictographic}/u.test(part)
      ? <tspan key={i} className="column-copy-emoji">{part}</tspan> : part)}</>;
}
const treeAsides: Record<number, [string?, string?]> = {
  1: [, 'a light'], 3: ['slows down'], 6: [, 'crumbs'], 8: ['still'],
};
const stagger = 165;
export function Strands({ pitch, print }: { pitch: number; print: boolean }) {
  return <g className="strands">
    {rules.map(({ row, side }) => <g key={'rule'+row} className="print-rule" data-row={row}
      transform={`translate(0 ${(row - treeRadius) * pitch}) scale(${side} 1)`} aria-hidden="true">
      <path className="rule-arm" />
      {/* The ribbon crosses its own line, then threads through the leading between adjacent lines. */}
      <path d={`M478 ${-pitch * .64}v${pitch * 1.28}`} />
      <path d="M462 -16l32 32M494 -16l-32 32" />
    </g>)}
    {greetings.map((pair, i) => {
      const rule = rules.find(r => r.row === i);
      return <g key={i} className="column-row" transform={`translate(0 ${(i - treeRadius) * pitch})`}>
        <Fold gift={!print} delay={180 + stagger * i}>{(print ? strands : nightStrands).map((copy, j) => <Verse key={j} line={copy[i]} row={i} index={j} />)}</Fold>
        <g className="column-side-copy" aria-hidden="true">
          {pair.map((text, j) => {
            const ribbon = rule && rule.side === (j ? 1 : -1);
            if (ribbon && !print) return null;
            return <g key={j} className={(j ? 'right' : 'left') + (j && i % 2 === 0 ? ' column-copy-italic' : '')}>
              <text textAnchor={j ? 'start' : 'end'} dominantBaseline="central" className={ribbon ? 'gift-tag' : undefined}>
                <tspan className={ribbon ? undefined : `column-copy-tone-${i % 3 === 2 - j ? 1 : 0}`}>{ribbon ? rule.label : <SeasonalCopy text={text} focus={treeAsides[i]?.[j]} />}</tspan>
              </text>
            </g>;
          })}
        </g>
      </g>;
    })}
  </g>;
}

const ramp = (ms: number, duration: number) => {
  const u = Math.min(1, Math.max(0, ms / duration));
  return u * u * (3 - 2 * u);
};
const starRise = 800, starFall = 900;
const chargeMs = 240;

// Lead the first fold by just enough for the expanding star to cross its resting size.
function starPose(elapsed: number, fade: number) {
  const t = Math.max(0, elapsed);
  const charge = ramp(elapsed + chargeMs, chargeMs);
  const release = ramp(t, 138);
  // Keep a fixed pivot. Only the opening kick decays; the tremor lasts until lights-out.
  const wave = Math.max(0, t - 138);
  const kick = Math.exp(-wave / 170) * Math.sin(wave / 38);
  const drive = fade * ramp(t - 48, 108);
  const phase = wave / 24 + .48 * Math.sin(wave / 107);
  const tremor = Math.sin(phase) + .32 * Math.sin(wave / 15);
  const scale = 1 + fade * (-.10 * charge + .18 * release + .018 * kick) + .013 * drive * tremor;
  const flex = drive * (.016 * Math.cos(phase) + .005 * Math.sin(wave / 19));
  const turn = fade * (-.8 * charge + .8 * release + .9 * kick) + 1.65 * drive * tremor;
  return `rotate(${turn.toFixed(2)}) scale(${(scale + flex).toFixed(4)} ${(scale - flex).toFixed(4)})`;
}
const fadeMs = 360;
export const lampLevel = (age: number, on: number, off: number) =>
  ramp(age - on, fadeMs) * (1 - ramp(age - off, fadeMs));

// Reconstruct each flight from its launch time so seeking and looping give the same sky.
function prepareSpark(node: Element, i: number, pitch: number) {
  const interval = 695 + i * 61 % 211;
  const first = i < 8 ? i * 9 : 95 + (i * 197 % 590);
  return (age: number, close: number) => {
    const flight = Math.floor((age - first) / interval);
    const birth = first + flight * interval;
    if (flight < 0 || birth >= close) {
      set(node, 'opacity', '0');
      return;
    }
    const t = (age - birth) / interval;
    const angle = i * 2.39996 + .31 * Math.sin(i * 19 + flight * 3) + flight * 1.17;
    const opening = flight === 0 && i < 8;
    const reach = (125 + (i * 47 + flight * 31) % 104) * (opening ? 1.3 : 1);
    const r = reach * t * (1.36 - .36 * t);
    const x = Math.cos(angle) * r, y = Math.sin(angle) * r;
    // Fade flights aimed at the year or the first branch before they reach the type.
    const margin = y < 0 && pitch > 82 ? 108 : 37;
    const clear = 1 - ramp(Math.abs(y) - margin, 26) * (1 - ramp(Math.abs(x) - 55, 46));
    const light = ramp(t, .13) * (1 - ramp(t - .46, .54));
    set(node, 'transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')');
    set(node, 'opacity', (light * clear).toFixed(3));
  };
}

export function printCrown(elapsed: number, closingAge: number, still: boolean) {
  const fade = 1 - ramp(closingAge, starFall);
  const scale = 1 + fade * (-.1 * ramp(elapsed + chargeMs, chargeMs) + .2 * ramp(elapsed, 175));
  return {
    pose: still ? 'scale(1)' : 'scale(' + scale.toFixed(3) + ')',
    energy: still ? 1 : ramp(elapsed + chargeMs, starRise) * fade,
  };
}

export function nightClock(stage: HTMLElement, period: number, pitch: number, printInks: boolean) {
  const footerLight = stage.querySelector('.greeting-light .sign-off');
  const yearLight = stage.querySelector('.year-light');
  const skylight = stage.querySelector<HTMLElement>('.pine-skylight');
  const greeting = stage.querySelector<SVGGElement>('.greeting');
  const crown = stage.querySelector('.star-light');
  const glyph = crown?.querySelector('.star-glyph');
  const core = crown?.querySelector('.star-core');
  const radiance = crown?.querySelector('.star-radiance');
  const halo = crown?.querySelector('.opening-halo');
  const aura = crown?.querySelector('.lit-aura');
  const trunk = stage.querySelector('.tree-trunk');
  const groups = Array.from(stage.querySelectorAll<SVGGElement>('.strands .column-row'));
  const rows = groups.map((row, i) => {
    // Read the print's local axis once, before any of the moving type is positioned.
    const axis = row.transform.baseVal.consolidate()!.matrix;
    const faces = Array.from(row.querySelectorAll<SVGGElement>('.verse'), prepareFace);
    const fold = row.querySelector<SVGGElement>('.fold')!;
    const text = fold.querySelector('.fold-content')!;
    const pair = fold.querySelector('.fold-pair')!;
    const frame = prepareFold(fold, period, 3970, {
      inertia: printInks ? 'overprint' : undefined,
      animate: (index, age, peak, still) => faces[index]?.(age, peak, still),
    });
    const left = row.querySelector('.left'), right = row.querySelector('.right');
    const rule = stage.querySelector(`.print-rule[data-row="${i}"]`);
    const arm = rule?.querySelector('.rule-arm');
    const spool = row.querySelector<SVGGElement>('[data-spool]');
    const rest = row.querySelector('.staff-rest');
    const strand = spool?.querySelector('.strand');
    const span = Number(spool?.dataset.spool), offset = Number(spool?.dataset.x);
    const tag = row.querySelector<SVGTextElement>('.gift-tag');
    const inset = tag ? tag.getComputedTextLength() + 16 : 0;
    const accents = row.querySelectorAll('.letter-voice');
    const draw = (time: number, still: boolean, wish: number) => {
      if (footerLight) {
        // The clip briefly opens again as the brackets rotate. Fade the copy
        // through the first inward turn so it cannot flash back into view.
        const { open, close, contact } = frame.timing[wish];
        const age = time % period;
        const visible = still ? 1 : 1 - ramp(age - close, (contact - close) / 3);
        const lit = still ? 1 : ramp(age - open - stagger, fadeMs) * visible;
        // Tint the fine outline only as the rotating halves turn upright.
        const rise = age - open - 290;
        const tint = still ? 0 : ramp(rise, stagger) * (1 - ramp(rise - stagger, fadeMs));
        set(pair, 'stroke', tint > 0
          ? 'color-mix(in srgb, var(--fold-gold) ' + (tint * 100).toFixed(1) + '%, currentColor)'
          : 'currentColor');
        accents.forEach(node => set(node, 'opacity', (.46 + .54 * lit).toFixed(2)));
        const level = (lit * 100).toFixed(0) + '%';
        if (fold.style.getPropertyValue('--lit-level') !== level) {
          fold.style.setProperty('--lit-level', level);
          fold.style.setProperty('--ink-width', (1.35 * lit).toFixed(3));
        }
        set(text, 'opacity', (visible * (.64 + .36 * lit)).toFixed(3));
      }
      const edge = frame(time, still) + 24;
      if (left) set(left, 'transform', `translate(${-edge} 0)`);
      if (right) set(right, 'transform', `translate(${edge} 0)`);
      if (rest) {
        set(rest, 'x', String(-edge));
        set(rest, 'width', String(2 * edge));
      }
      if (strand) set(strand, 'd', 'M' + (-span-offset) + ' 0H' + -edge + ' M' + edge + ' 0H' + (span-offset));
      if (arm) set(arm, 'd', 'M' + (edge + inset) + ' 0H750');

    };
    const ribbon = rule ? rules.find(r => r.row === i)?.side : undefined;
    return { draw, timing: frame.timing, axis, ribbon };
  });
  // Only the first outward and inward strokes move air, not the spring rebound.
  // Follow the first opening and closing strokes, not the DOM's decorative order.
  const ordered = [...rows].sort((a, b) => a.timing[0].open - b.timing[0].open);
  const firstRow = ordered[0], lastRow = ordered[ordered.length - 1];
  const wind = {
    period, sampleMs, chargeMs, starWind: !printInks, foldForce: printInks ? 2 : 1,
    launch: firstRow.timing[0].open - 52,
    closes: firstRow.timing.map(row => row.close),
    branches: footerLight ? rows.map(({ timing, axis, ribbon }) => ({
      x: axis.e, y: axis.f, dx: axis.a, dy: axis.b, ribbon,
      strokes: foldStrokes(timing),
    })) : [],
  };
  const sparks = Array.from(stage.querySelectorAll('.sparks text'), (node, i) => prepareSpark(node, i, pitch));
  return (time: number, still: boolean) => {
    const wish = Math.floor(time / period) % rows[0].timing.length;
    rows.forEach(row => row.draw(time, still, wish));
    if (!footerLight) return;
    const age = time % period;
    const coastAt = firstRow.timing[wish].close;
    const last = lastRow.timing[wish];
    const greetingAt = last.open + stagger;
    const elapsed = age - wind.launch;
    const fade = 1 - ramp(age - coastAt, starFall);
    const energy = still ? 1 : ramp(elapsed + chargeMs, starRise) * fade;
    const flightTime = still ? 2800 : elapsed;
    sparks.forEach(frame => frame(flightTime, coastAt - wind.launch));
    if (yearLight) set(yearLight, 'opacity', energy.toFixed(3));
    if (skylight) {
      const daylight = still ? 1 : ramp(elapsed + chargeMs, 1850) * (1 - ramp(age - coastAt, 2150));
      const opacity = (.52 + .48 * daylight).toFixed(3);
      if (skylight.style.opacity !== opacity) skylight.style.opacity = opacity;
    }
    if (glyph) {
      // The printed asterisk stays centered and follows the first fold without tremor.
      const pose = printInks ? printCrown(elapsed, age - coastAt, still).pose : starPose(elapsed, fade);
      set(glyph, 'transform', still ? 'scale(1)' : pose);
    }
    // Concentrate light in the type first. The halo trails the overshoot;
    // neither it nor particles already in flight inherit the glyph's recoil.
    const charge = ramp(elapsed + chargeMs, chargeMs);
    const flash = charge * (1 - ramp(elapsed - 90, 450));
    if (core) set(core, 'opacity', Math.max(energy, flash).toFixed(3));
    if (radiance) {
      const spread = 1 - .38 * charge * (1 - ramp(elapsed, 200));
      set(radiance, 'transform', `scale(${still ? 1 : spread.toFixed(3)})`);
      set(radiance, 'opacity', Math.max(energy, .65 * flash).toFixed(3));
    }
    if (aura) set(aura, 'opacity', (.08 + .78 * energy).toFixed(2));
    if (halo) {
      set(halo, 'r', (36 + 181 * ramp(elapsed - 30, 720)).toFixed(1));
      set(halo, 'opacity', still ? '0' : (ramp(elapsed, 135) * (1 - ramp(elapsed - 200, 1450))).toFixed(3));
    }
    const light = still ? 1 : lampLevel(age, greetingAt, last.close);
    if (trunk) set(trunk, 'stroke', 'color-mix(in srgb, var(--glint) ' + (light * 92).toFixed(0) + '%, currentColor)');
    set(footerLight, 'opacity', light.toFixed(3));
    greeting?.style.setProperty('--year-on', energy.toFixed(3));
    greeting?.style.setProperty('--footer-on', light.toFixed(3));
    return wind;
  };
}
