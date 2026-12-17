import { useLayoutEffect, useRef, useState } from 'react';
import { CodeLine } from '../motion-edition/WeekdayField';
import { useArtClock } from '../inline-notes/useArtClock';
import { Fold, prepareFold, set } from './fold';
import { nightPeriod, lampLevel, printCrown } from './Night';
import { Snow, snowClock } from './Winter';

export const paperLayouts = [
  { id: 'closer', key: 'E', en: 'If / Else', zh: 'If / Else' },
  { id: 'current', key: 'F', en: 'Current', zh: '流动丝带' },
] as const;
type Paper = typeof paperLayouts[number]['id'];
export function isPaper(layout: string): layout is Paper {
  return paperLayouts.some(item => item.id === layout);
}

// Asterisks inside a line mark the small phrases that come forward out of the paper.
type Line = [x: number, before: string, inserts: string[], after: string];
const notes: Line[] = [
  [200, 'another december', ['again', 'at last', 'already'], 'before we knew it'],
  [-310, 'in the morning', ['softly', 'shh…', 'quietly'], 'the first snow fell'],
  [75, 'all the way *home*', [], 'with snow on our sleeves'],
  [255, 'one more song', ['♪ ♫', 'la la la', '♪'], 'on the radio'],
  [-145, 'i kept', ['a light', 'a star', 'a candle'], 'on for you'],
  [355, 'by the window', [], '*waiting* for the last train'],
  [-342, 'under the *tree*', ['🎁', 'a note', 'for you'], 'with your name on it'],
  [85, 'the air smells of', ['cinnamon', 'pine', 'oranges'], 'and *warm* wool'],
  [-15, 'slow down', [], 'just *a little* longer'],
  [304, 'on the doorstep', ['tap tap', 'knock!', 'psst…'], 'someone is here'],
  [-104, 'you made it', ['(っ˘ᵕ˘)っ', '(˶>﹏<˶)', '(づ◡‿◡)づ'], 'just in time'],
  [110, 'a little *merry*', ['Christmas', 'moment', 'magic'], 'to you'],
  [-260, 'we left', [], 'our boots *outside*'],
  [277, 'a cup of', ['cocoa', 'tea', 'joy'], 'in *both* hands'],
  [-239, 'at the table', ['for two', '♡', 'together'], 'one seat kept warm'],
  [0, '*stay* for one more song', [], 'until the fire goes out'],
  [223, 'one last', ['wish', 'dance', 'hug'], 'before midnight'],
  [-210, 'under the stars', ['✳', '☾', '＊'], 'the whole town sleeps'],
  [68, 'we count', [], '*snowflakes* instead of sheep'],
  [330, 'tomorrow', ['again', 'at dawn', 'at six'], 'on the first train'],
  [-108, 'somewhere', ['nearby', 'far away', 'upstairs'], 'the bells begin'],
];
const scenes = [
  { day: 'CHRISTMAS EVE', light: 'on', plan: 'wait for Santa', mood: '(˶>﹏<˶)', time: 'midnight', note: 'one more cookie', verb: 'leave', gift: '🥛' },
  { day: 'CHRISTMAS', light: 'gold', plan: 'open the presents', mood: '(っ˘ᵕ˘)っ', time: 'morning', note: 'five more minutes', verb: 'unwrap', gift: '🎁' },
  { day: 'DECEMBER 26', light: 'low', plan: 'take the train home', mood: '(づ◡‿◡)づ', time: 'dusk', note: 'i missed you', verb: 'send', gift: '💌' },
];

type Scene = typeof scenes[number];
function HolidayCode({ wide, index }: { wide: boolean; index: number }) {
  const scene = scenes[index];
  const output = (field: 'mood' | 'gift' | 'snow', delay: number) => <svg className="code-fold" data-output={field} width="66" height="80">
    <g transform="translate(33 40)"><Token words={scenes.map(day => field === 'snow' ? '❄' : day[field])} delay={delay} red={false} /></g>
  </svg>;
  const assign = (key: string, value: keyof Scene, italic = false) => <>
    <span className="weekday-field-name">{key}</span><span className="weekday-assignment"> = </span>
    <span className={'scene-variable ' + (italic ? 'weekday-plans' : 'code-value')}>"{scene[value]}"</span><span className="weekday-syntax">;</span>
  </>;
  const w = wide ? 1440 : 1080, h = wide ? 1080 : 1440;
  return <foreignObject x={-w/2} y={-h/2} width={w} height={h}>
    <div className={'holiday-code is-weekdays' + (wide ? ' format-landscape' : '')}>
      <div className="weekday-paper weekday-program">
        <div className="tiny-tree"><span>{'// snow += '}</span>{output('snow', 560)}<span>{';  // one flake at a time'}</span></div>
      </div>
      <div className="weekday-primary weekday-program">
        <CodeLine before="return;" after="// 23:58"><span className="code-keyword">if</span>{' ('}<span className="weekday-today">today</span>{' === '}<span className="scene-variable code-value">"{scene.day}"</span>{') {'}</CodeLine>
        <CodeLine className="weekday-indent" before="glow();" after={<>// by the <em className="print-aside">window</em></>}>{assign('lights', 'light')}</CodeLine>
        <CodeLine className="weekday-indent weekday-plan-line" before="// later" after="// no rush">{assign('plans', 'plan', true)}</CodeLine>
        <CodeLine className="weekday-indent weekday-mood-line" before="status = idle;" after="// trying to stay awake"><span className="weekday-field-name">mood</span>{' = '}{output('mood', 0)};</CodeLine>
        <CodeLine before="next();" after="// all through the house, not a sound">{'}'}</CodeLine>
      </div>
      <div className="weekday-reply weekday-program">
        <CodeLine before={<>// a little <em className="print-aside">closer</em>, a little warmer</>} after="next();"><span className="code-keyword">else</span>{' {'}</CodeLine>
        <CodeLine before="the lights are still on; the snow settles;" after="// shh">{assign('time', 'time')}</CodeLine>
        <CodeLine before="// in familiar handwriting" after="// dear"><span className="weekday-field-name">say</span>(<span className="scene-variable weekday-take">"{scene.note}"</span>);</CodeLine>
        <CodeLine before={<>a little something <span className="print-aside">under</span> the tree;</>} after="// xo"><span className="scene-variable weekday-action">{scene.verb}</span>{output('gift', 1080)};</CodeLine>
        <CodeLine before="// and all the way home, it snowed" after="return;">{'}'}</CodeLine>
      </div>
    </div>
  </foreignObject>;
}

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
function Token({ words, delay, red }: { words: string[]; delay: number; red: boolean }) {
  return <Fold gift delay={delay} tone={red ? 'red-type' : ''}>
    {words.map((word, i) => <text key={i} textAnchor="middle" dominantBaseline="central">{word}</text>)}
  </Fold>;
}

// Both sides run along one arc. Its tangent at the insertion point is the fold's baseline.
function LineArt({ line, i, y, xScale }: {
  line: Line; i: number; y: number; xScale: number;
}) {
  const [x, , words] = line;
  const ribbon = i === 7 || i === 13;
  const cx = x * xScale;
  const off = cx - 650;
  const rise = Math.sqrt(radius ** 2 - off ** 2);
  const angle = off / rise;
  const cy = y + Math.sqrt(radius ** 2 - 650 ** 2) - rise;
  const delay = (i * 7 % 13) * 258;
  const arcPath = 'M-1680 840 A2100 2100 0 0 1 1680 840';
  return <g className={'paper-line' + (i % 3 === 2 ? ' slant' : '')} transform={'translate(' + cx + ' ' + cy + ') rotate(' + Math.atan(angle) * 180 / Math.PI + ')'}>
    {ribbon && <g className="thread">
      <path d={arcPath} />
      {[-390, 390].map(dx => <path key={dx} transform={'translate(' + dx + ' 36.53) rotate(' + dx / 37 + ')'} d="M-19 -19L19 19 M19 -19L-19 19 M0 -37V37" />)}
    </g>}
    {words.length > 0 && <Token words={words} delay={delay} red={i % 3 !== 1 || i === 11} />}
  </g>;
}

export function paperLabel(layout: Paper, index: number) {
  if (layout === 'closer') return Object.values(scenes[index]).join(' ');
  return notes.map(([, l, w, r]) => [l, w[index], r].join(' ').replaceAll('*', '')).join(' ');
}

// Cache the two runs on either side of a fold once. Their pixels travel on
// the same circle as the SVG ribbon, with no textPath layout during playback.
const radius = 2100;
function curveInk(canvas: HTMLElement, root: HTMLElement, width: number, height: number) {
  canvas.replaceChildren();
  const style = getComputedStyle(root);
  const dark = style.getPropertyValue('--edition-ink').trim();
  const aside = 'color-mix(in srgb, ' + dark + ' 34%, ' + style.getPropertyValue('--edition-paper').trim() + ')';
  const faint = 'color-mix(in srgb, ' + dark + ' 18%, ' + style.getPropertyValue('--edition-paper').trim() + ')';
  const runs: (() => void)[] = [];
  const layers: { gap: number }[] = [];
  const orbitLayers: HTMLDivElement[] = [];
  const scale = Math.min(2, Math.max(1, canvas.clientWidth * window.devicePixelRatio / width));
  const cells = root.querySelectorAll<SVGGElement>('.paper-line');
  notes.forEach(([, before, , after], i) => {
    const layer = { gap: 13 };
    layers.push(layer);
    const orbitLayer = document.createElement('div');
    Object.assign(orbitLayer.style, { position: 'absolute', inset: '0', transformOrigin: '50% 50%', willChange: 'transform' });
    orbitLayers.push(orbitLayer);
    canvas.appendChild(orbitLayer);
    if (cells[i].querySelector('.thread')) return;
    const m = cells[i].transform.baseVal.consolidate()!.matrix;
    const slant = i % 3 === 2;
    for (const side of [-1, 1]) {
      const letters = (side < 0 ? copy(i) + ' ' + before : after + ' ' + copy(i + 3))
        .split('*').flatMap((s, n) => Array.from(s, char => ({ char, focus: n % 2 === 1 })));
      if (side < 0) letters.reverse();
      const advance = 48 * (.6 - .065);
      // Only cache the section that can enter the trim during the drift.
      const length = Math.min(letters.length, Math.ceil((width / 2 - side * m.e + 175) * 1.33 / advance));
      const sweep = length * advance / radius;
      const w = Math.ceil(radius * Math.sin(sweep)) + 80;
      const h = Math.ceil(radius * (1 - Math.cos(sweep))) + 80;
      const strip = document.createElement('canvas');
      strip.width = Math.ceil(w * scale);
      strip.height = Math.ceil(h * scale);
      const ink = strip.getContext('2d')!;
      const origin = side < 0 ? w - 40 : 40;
      ink.scale(scale, scale);
      ink.translate(origin, 40 + radius);
      ink.textAlign = 'center';
      for (const [n, glyph] of letters.slice(0, length).entries()) {
        if (glyph.char === ' ') continue;
        ink.save();
        ink.rotate(side * (n + .5) * advance / radius);
        ink.font = (slant ? 'italic ' : '') + '100 48px "Edition Thin", monospace';
        ink.fillStyle = glyph.focus ? aside : faint;
        ink.fillText(glyph.char, 0, 16 - radius);
        ink.restore();
      }
      // Put the transform origin at the centre of the circle. Only the angle
      // changes, so the browser can composite each strip without repainting it.
      const x = width / 2 + m.e - m.b * radius - origin;
      const y = height / 2 + m.f + m.a * radius - radius - 40;
      Object.assign(strip.style, {
        position: 'absolute', left: 100*x/width + '%', top: 100*y/height + '%',
        width: 100*w/width + '%', height: 100*h/height + '%',
        transformOrigin: 100*origin/w + '% ' + 100*(radius+40)/h + '%',
        willChange: 'transform',
      });
      orbitLayer.appendChild(strip);
      const angle = Math.atan2(m.b, m.a);
      let last = NaN;
      runs.push(() => {
        if (last === layer.gap) return;
        last = layer.gap;
        strip.style.transform = 'rotate(' + (angle + side * last / radius) + 'rad)';
      });
    }
  });
  return { layers, draw(wave: number, angles: number[] = []) {
    canvas.style.transform = 'translate(' + (1.5*wave).toFixed(2) + 'px, ' + (-1.0*wave).toFixed(2) + 'px)';
    orbitLayers.forEach((layer, i) => { layer.style.transform = 'rotate(' + (angles[i] || 0) + 'rad)'; });
    runs.forEach(draw => draw());
  } };
}

function CodeFrame({ wide, next, label }: { wide: boolean; next: () => void; label: string }) {
  const rule = wide ? 405 : 425;
  const greeting = wide ? 486 : 595;
  return <>
    <g className="column-side-copy column-margin-copy" aria-hidden="true">
      {!wide && <>
        <text x="-640" y="-680" dominantBaseline="central">the city sounds a little softer tonight. one by one the windows light up.</text>
        <text x="-680" y="-510" dominantBaseline="central">a little frost on the window, a little light left in the sky.</text>
        <text x="-690" y="510" dominantBaseline="central" className="column-copy-italic">one more chair, one more plate, one more story by the fire.</text>
        <text x="-720" y="680" dominantBaseline="central">and for a moment the whole house listens to the falling snow.</text>
      </>}
      <text x="-88" y={-greeting} textAnchor="end" dominantBaseline="central">a little light left on</text>
      <text x="88" y={-greeting} className="column-copy-italic" dominantBaseline="central">for you, all through winter.</text>
      <text x="-225" y={greeting} textAnchor="end" dominantBaseline="central">from all of us to you,</text>
      <text x="225" y={greeting} className="column-copy-italic" dominantBaseline="central">and all our love, from here.</text>
    </g>
    <g className="greeting" textAnchor="middle" dominantBaseline="central">
      <text className="greeting-year" y={-greeting}>2026</text>
      <text className="sign-off" y={greeting}>Merry Christmas</text>
    </g>
    <g className="strands"><g className="print-rule">
      <path d={`M-740 ${-rule}H-62 M62 ${-rule}H740 M-740 ${rule}H740`} />
      {[-1,1].map(side => <path key={side} transform={`translate(${side * 478} ${side * rule})`} d="M-15 -15L15 15M-15 15L15 -15M0 -37V37" />)}
    </g></g>
    <g className="wish-star star-light" transform={'translate(0 ' + -rule + ')'} tabIndex={0} role="button" aria-label={label}
      onClick={next} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } }}>
      <g className="star-glyph"><text className="star-base" y="32" textAnchor="middle">*</text></g>
      <circle r="52" fill="transparent" />
    </g>
  </>;
}

function paperClock(root: HTMLElement, layout: Paper, width: number, height: number) {
  const snow = snowClock(root, width, height, 0);
  const canvas = root.querySelector<HTMLElement>('.arc-copy');
  const ink = canvas && curveInk(canvas, root, width, height);
  const greeting = root.querySelector<SVGGElement>('.greeting');
  const star = root.querySelector('.star-glyph');
  const outputs = Array.from(root.querySelectorAll<SVGSVGElement>('.code-fold'), svg => {
    const paint = prepareFold(svg.querySelector<SVGGElement>('.fold')!, 5250, 250, { inertia: svg.dataset.output === 'snow' ? 'inline' : 'one-sided', selectionPeriod: nightPeriod });
    const anchor = svg.querySelector('g')!;
    return (t: number, still: boolean) => {
      const age = t % nightPeriod;
      const cue = paint.timing[Math.floor(t / nightPeriod) % scenes.length];
      if (svg.dataset.output === 'mood' && star && greeting) {
        const crown = printCrown(age - cue.open + 52, age - cue.close, still);
        set(star, 'transform', crown.pose);
        greeting.style.setProperty('--year-on', crown.energy.toFixed(3));
      }
      if (svg.dataset.output === 'gift' && greeting) {
        const light = still ? 1 : lampLevel(age, cue.open + 165, cue.close);
        greeting.style.setProperty('--footer-on', light.toFixed(3));
      }
      const half = paint(t, still) + 12;
      set(svg, 'width', String(half * 2));
      set(anchor, 'transform', 'translate(' + half + ' 40)');
    };
  });
  const lines = Array.from(root.querySelectorAll<SVGGElement>('.paper-line'), (group, i) => {
    const thread = group.querySelector('.thread path');
    const mid = thread ? (thread as SVGPathElement).getTotalLength() / 2 : 0;
    const fold = group.querySelector<SVGGElement>('.fold');
    const paint = fold && prepareFold(fold, nightPeriod, 3150, { inertia: 'overprint' });
    return (t: number, still: boolean) => {
      // Keep the printed composition and red orbit rails anchored. Only the
      // cached type strips travel around the field, all in the same direction.
      if (layout === 'current' && ink) ink.layers[i].gap = 13;
      const gap = paint ? paint(t, still) + 21 : 13;
      if (thread) set(thread, 'stroke-dasharray', [mid - gap, gap * 2, mid - gap, 0].join(' '));
      else if (ink) ink.layers[i].gap = gap;
    };
  });
  return (time: number, still: boolean) => {
    lines.forEach(draw => draw(time, still));
    if (layout === 'current') {
      const wave = still ? 0 : Math.sin(time * Math.PI * 2 / (nightPeriod * 3));
      const angles = lines.map((_, i) => still ? 0 : time * (.00027 + ((i * 7) % 5) * .00001));
      ink?.draw(wave, angles);
    }
    if (layout === 'closer') {
      const local = time % nightPeriod;
      const progress = Math.max(0, Math.min(1, local / 620));
      const mix = progress * progress * (3 - 2 * progress);
      const outgoing = root.querySelector<HTMLElement>('.scene-layer-outgoing .holiday-code');
      const incoming = root.querySelector<HTMLElement>('.scene-layer-incoming .holiday-code');
      // Keep the page, margins and unchanged copy perfectly still. Only
      // scene-dependent words receive the soft Gaussian hand-off.
      if (outgoing) {
        outgoing.querySelectorAll<HTMLElement>('.scene-variable, .code-fold:not([data-output=snow])').forEach(node => {
          node.style.opacity = String(1 - mix);
          node.style.filter = 'blur(' + (5 * mix).toFixed(2) + 'px)';
        });
      }
      if (incoming) {
        incoming.querySelectorAll<HTMLElement>('.scene-variable, .code-fold:not([data-output=snow])').forEach(node => {
          node.style.opacity = String(mix);
          node.style.filter = 'blur(' + (5 * (1 - mix)).toFixed(2) + 'px)';
        });
      }
    }
    outputs.forEach(draw => draw(time, still));
    snow(time);
  };
}

export function PaperPrint({ layout, landscape, paused, reduced, seek, onWish, next, label }: {
  layout: Paper; landscape: boolean; paused: boolean; reduced: boolean; seek: number; onWish: (i: number) => void; next: () => void; label: string;
}) {
  const initialScene = Math.floor(seek / nightPeriod) % scenes.length;
  const [scene, setScene] = useState({ from: initialScene, to: initialScene });
  const host = useRef<HTMLElement>(null);
  const width = landscape ? 1440 : 1080, height = landscape ? 1080 : 1440;
  const draw = useRef<(t: number) => void>(() => {});
  const clock = useArtClock({ active: true, paused, reduced, seek, initialTime: seek,
    paint: time => draw.current(time), stats: host });
  useLayoutEffect(() => {
    const root = host.current!;
    const paint = paperClock(root, layout, width, height);
    let previous = Math.floor(seek / nightPeriod) % scenes.length;
    draw.current = time => {
      root.dataset.time = String(time);
      const index = Math.floor(time / nightPeriod) % scenes.length;
      if (index !== previous) {
        const from = previous;
        previous = index;
        setScene({ from, to: index });
        onWish(index);
      }
      paint(time, reduced);
    };
    draw.current(clock.current);
  }, [layout, width, height, reduced, clock, onWish]);
  return <section ref={host} className="edition-column">
    {layout === 'current' && <div aria-hidden="true" className="arc-copy" />}
    <svg className="column-field paper-print" viewBox={[-width/2, -height/2, width, height].join(' ')}>
      <Snow count={layout === 'closer' ? 98 : 38} />
      {layout === 'closer' && <CodeFrame wide={landscape} next={next} label={label} />}
      <g className="drift" pointerEvents="none">
        {layout === 'closer' ? <>
          <g className="scene-layer-outgoing"><HolidayCode index={scene.from} wide={landscape} /></g>
          <g className="scene-layer-incoming"><HolidayCode index={scene.to} wide={landscape} /></g>
        </> : notes.map((line, i) => <LineArt key={i} i={i} line={line} xScale={landscape ? 1.3 : 1}
          y={(i - 10) * 98} />)}
      </g>
    </svg>
  </section>;
}
