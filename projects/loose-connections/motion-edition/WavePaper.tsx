import React from 'react';
import { CachedPaper } from '../Print';
import fiber from '../assets/paper-grain.png?inline';
import { PALETTES } from '../score';

const { paper, colors, wash } = PALETTES[0];
const [coral, lemon, mint, blue] = colors;
// Centre and half-height in % of the sheet, ink, density, horizontal cut.
type Band = [number, number, string, number, ('left'|'right'|'shore'|'mirror'|'centre')?];
const bands: Record<PaperId, Band[]> = {
  // Let the washes fade out before they reach the two suspended rings.
  air: [[-5, 34, mint, .24], [105, 34, coral, .19]],
  // Transparent passes over the original printed gradient, not a replacement sheet.
  original: [[0, 23, paper, .42], [12, 15, wash[0], .44], [25, 17, mint, .33], [39, 12, wash[1], .4]],
  tide: [
    [2, 12, mint, .32], [5, 3, blue, .46], [10, 5, coral, .22], [19, 4, mint, .19],
    [38, 9, blue, .12], [54, 13, mint, .2], [58, 9, mint, .55, 'mirror'],
    [65, 8, coral, .62, 'shore'], [64, 1.8, coral, .72], [70, 6, blue, .3, 'mirror'],
    [79, 6, coral, .12], [92, 13, mint, .42], [94, 2.6, blue, .37], [100, 5, lemon, .16],
  ],
  echo: [
    [0, 20, wash[0], .66], [11, 8, coral, .62, 'shore'], [12, 2.4, coral, .56],
    [17, 7, blue, .34, 'mirror'], [23, 6, mint, .22], [33, 3, coral, .13],
    [68, 4, mint, .17], [80, 11, mint, .55, 'mirror'], [87, 2.8, blue, .66],
    [88, 9, blue, .51, 'shore'], [100, 14, wash[0], .46],
  ],
  weave: [
    [1, 17, blue, .61, 'right'], [8, 8, coral, .66, 'left'], [14, 4, mint, .67, 'right'],
    [20, 9, lemon, .17, 'left'], [32, 11, mint, .54, 'left'], [36, 5, blue, .24, 'right'],
    [57, 8, coral, .19, 'left'], [65, 11, wash[0], .7, 'right'], [69, 3, blue, .53, 'left'],
    [80, 6, lemon, .2, 'right'], [87, 12, mint, .61, 'left'], [94, 6, coral, .54, 'right'], [100, 5, blue, .24],
  ],
  mist: [
    [0, 14, mint, .32], [6, 2, mint, .22], [17, 8, blue, .21, 'centre'],
    [25, 15, wash[0], .23, 'shore'], [39, 4, mint, .1], [62, 10, blue, .17, 'centre'],
    [76, 3, mint, .19], [87, 13, coral, .37, 'centre'], [89, 2, coral, .33, 'centre'], [97, 9, blue, .2],
  ],
};

const studies = [
  ['original','Original','原版'], ['tide','Tide','潮汐'], ['echo','Echo','回声'],
  ['weave','Weave','交织'], ['mist','Mist','薄雾'], ['air','Air','留白'],
] as const;
export type PaperId = typeof studies[number][0];
export function initialPaper(): PaperId {
  const id = new URLSearchParams(location.search).get('paper');
  return studies.find(([key]) => key === id)?.[0] ?? 'original';
}

// One deterministic print per study, reused by both the swatch and the stage.
const sheets = new Map<PaperId, {canvas: HTMLCanvasElement; url: string}>();
function sheet(id: PaperId) {
  const cached = sheets.get(id);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 720;
  paintSheet(canvas, id, 0);
  const result = {canvas, url: canvas.toDataURL()};
  sheets.set(id, result);
  return result;
}

type BandMotion = 'spread' | 'sweep';

// Keep the paper grain still. Only the ink density travels along each band.
function bandGradient(ctx: CanvasRenderingContext2D, ink: string, y: number, time: number, motion: BandMotion) {
  const gradient = ctx.createLinearGradient(0,0,ctx.canvas.width,0);
  const mirrored = motion === 'spread';
  const delay = .08 + .009*Math.abs(y-50) + .14*Math.sin(y*.35);
  const travel = (mirrored ? 1.28 : 1.95) * (1 + .055*Math.sin(y*.19));
  const steps = mirrored ? 32 : 64;
  for (let i=0; i<=steps; i++) {
    const r = i/steps;
    // Round the origin so the two halves meet with a flat tangent, not a crease.
    const distance = mirrored ? (Math.hypot(r,.12)-.12)/(Math.hypot(1,.12)-.12) : r;
    const age = Math.max(0,time-delay-travel*distance);
    const wave = .5 - .5*Math.cos(2*Math.PI*age/1.4);
    const envelope = mirrored ? .25 + .75*smooth(r/.46) : 1;
    const density = .16 + .54*wave*envelope;
    const color = ink + Math.round(255*density).toString(16).padStart(2,'0');
    if (mirrored && i) gradient.addColorStop(.5-r/2,color);
    gradient.addColorStop(mirrored ? .5+r/2 : r,color);
  }
  return gradient;
}

// Two repeats span the page at every offset. Shift the same gradient per row
// to carry the sloping ink edges through the frame without moving the grain.
function weaveGradient(ctx: CanvasRenderingContext2D, ink: string, pitch: number) {
  const gradient = ctx.createLinearGradient(-pitch,0,pitch,0);
  for (let i=0; i<=24; i++) {
    const opacity = .06 + .94*smooth(Math.abs(i%12-6)/6);
    gradient.addColorStop(i/24,ink + Math.round(255*opacity).toString(16).padStart(2,'0'));
  }
  return gradient;
}

function paintSheet(canvas: HTMLCanvasElement, id: PaperId, spread: number, time = 0, motion: BandMotion = 'spread') {
  const {width:w, height:h} = canvas;
  const ctx = canvas.getContext('2d')!;
  ctx.globalAlpha = 1;
  const overlay = id === 'original';
  if (overlay) ctx.clearRect(0, 0, w, h);
  else {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
  }
  const amount = smooth(spread) * smooth(time/.55);
  const weave = id === 'weave' && motion === 'sweep' && amount > 0;
  let seed = 41;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [y, radius, ink, density, cut] of bands[id]) {
    const start = (y-radius)*h/100, half = radius*h/100;
    const moving = !weave && amount > 0 ? bandGradient(ctx,ink,y,time,motion) : null;
    const pitch = w*1.42;
    const ribbon = weave ? weaveGradient(ctx,ink,pitch) : null;
    const offset = weave ? w*(time*.285 + .105*(Math.sin(time*1.21+y*.13)-Math.sin(y*.13))) : 0;
    const emphasis = id === 'air' ? .5 : (.42 + .64*smooth((Math.abs(y-50)-12)/20)) * Math.min(1,.39/density);
    // Bundle neighbouring scanlines into uneven, translucent passes of ink.
    for (let row = 0; row < 2*half;) {
      const rows = 1 + Math.floor(rand()*4);
      const t = (row + rows/2)/half - 1;
      const edge = Math.min(1, Math.abs(t));
      const strength = density * Math.pow(1-edge*edge, 1.6) * (id === 'air' ? 1 : .83+.17*rand());
      if (ribbon) {
        // Consume the same grain samples as the still print, even during the crossfade.
        let end = .5;
        if (cut) {
          rand();
          end += t*.27 + (rand()-.5)*.08;
        }
        const x = (end*w + (cut === 'left' ? .75 : 1.25)*pitch + offset) % pitch;
        ctx.globalAlpha = strength;
        ctx.fillStyle = ribbon;
        ctx.setTransform(1,0,0,1,x,0);
        ctx.fillRect(-x, Math.round(start)+row, w, rows);
        row += rows;
        continue;
      }
      ctx.globalAlpha = strength * (1-.32*amount*emphasis);
      ctx.fillStyle = ink;
      if (cut) {
        // Extend each gradient through its centre, keeping every scanline intact.
        const extension = motion === 'sweep' ? 0 : w * spread * (cut === 'shore' ? .39 : .52);
        const gradient = ctx.createLinearGradient(-extension,0,w+extension,0);
        const clear = ink + '00';
        const extent = .045 + .34 * Math.pow(edge, .65) + rand()*.026;
        if (cut === 'shore' || cut === 'mirror') {
          const outside = cut === 'shore' ? ink : clear;
          const inside = cut === 'shore' ? clear : ink;
          gradient.addColorStop(.46-extent, outside);
          gradient.addColorStop(.54-extent, inside);
          gradient.addColorStop(.46+extent, inside);
          gradient.addColorStop(.54+extent, outside);
        } else if (cut === 'centre') {
          gradient.addColorStop(0, clear); gradient.addColorStop(.5, ink); gradient.addColorStop(1, clear);
        } else {
          const end = .5 + t*.27 + (rand()-.5)*.08;
          gradient.addColorStop(end-.18, cut === 'left' ? ink : clear);
          gradient.addColorStop(end+.18, cut === 'left' ? clear : ink);
        }
        ctx.fillStyle = gradient;
      }
      if (!overlay) ctx.fillRect(0, Math.round(start)+row, w, rows);
      if (moving) {
        ctx.fillStyle = moving;
        ctx.globalAlpha = strength * amount * emphasis;
        ctx.fillRect(0, Math.round(start)+row, w, rows);
      }
      row += rows;
    }
  }
  ctx.globalAlpha = 1;
  if (weave) ctx.resetTransform();
  if (weave && amount < 1) {
    ctx.globalAlpha = 1-amount;
    ctx.drawImage(sheet(id).canvas,0,0);
    ctx.globalAlpha = 1;
  }
}

function SpreadWash({id, open, playing, motion, clipTime, speed = 1}: {id: PaperId; open: boolean; playing: boolean; motion: BandMotion; clipTime?: number; speed?: number}) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const spring = React.useRef({ position: Number(open), velocity: 0, time: 0 });
  React.useLayoutEffect(() => {
    const state = spring.current;
    const goal = Number(open);
    if (clipTime !== undefined) {
      if (playing && !matchMedia('(prefers-reduced-motion: reduce)').matches) state.time = clipTime * speed;
      paintSheet(canvas.current!, id, goal, state.time, motion);
      return;
    }
    const rate = open ? 5.7 : 6.6;
    let last = performance.now(), request = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      state.time = 0;
      state.position = goal;
      state.velocity = 0;
    }
    function draw(now: number) {
      // Critical damping keeps the speed continuous on a mid-gesture reversal.
      const dt = Math.max(0, now-last)/1000;
      last = now;
      const offset = state.position-goal;
      const slope = state.velocity + rate*offset;
      const decay = Math.exp(-rate*dt);
      state.position = goal + (offset + slope*dt)*decay;
      state.velocity = (state.velocity - rate*slope*dt)*decay;
      if (Math.abs(state.position-goal) < .0005 && Math.abs(state.velocity) < .004) {
        state.position = goal;
        state.velocity = 0;
      }
      if (!reduced && playing) state.time += dt * speed;
      if (!state.position) state.time = 0;
      paintSheet(canvas.current!, id, state.position, state.time, motion);
      if (state.position !== goal || state.velocity !== 0 || (!reduced && open && playing)) {
        request = requestAnimationFrame(draw);
      }
    }
    draw(last);
    return () => cancelAnimationFrame(request);
  }, [id,open,playing,motion,speed,clipTime]);
  return <foreignObject width="1080" height="1440">
    <canvas ref={canvas} width="540" height="720" style={{display:'block',width:'100%',height:'100%'}} />
  </foreignObject>;
}

function MovingWash({id, open}: {id: PaperId; open: boolean}) {
  // Feather the inner edge of each moving print over a faint stationary wash.
  // The gradient is curved so the area around the strand clears first.
  return <g className="moving-wash" data-open={open}>
    <defs>
      <image id="wash-print" href={sheet(id).url} width="1080" height="1440" />
      <radialGradient id="wash-feather" cx=".95" cy=".5" r=".68"
        gradientTransform="translate(0 .5) scale(1 2.25) translate(0 -.5)">
        <stop offset=".39" stopColor="white" stopOpacity="0" />
        <stop offset=".66" stopColor="white" stopOpacity=".5" />
        <stop offset=".94" stopColor="white" />
      </radialGradient>
      <mask id="wash-edge" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="1440">
        <rect width="1080" height="1440" fill="url(#wash-feather)" />
      </mask>
    </defs>
    <rect width="1080" height="1440" fill={paper} />
    <use href="#wash-print" opacity=".22" />
    {[false, true].map(right => <g key={String(right)} transform={right ? 'translate(1080 0) scale(-1 1)' : undefined}>
      <g className="wash-half" mask="url(#wash-edge)">
        <use href="#wash-print" transform={right ? 'translate(1080 0) scale(-1 1)' : undefined} />
      </g>
    </g>)}
  </g>;
}

const motions = [
  ['base', 'Original', '原版'], ['bloom', 'Gust', '气浪'],
  ['current', 'Current', '交错'], ['margin', 'Margins', '退潮'],
  ['spread', 'Spread', '扩散'], ['sweep', 'Sweep', '横流'],
] as const;
export type Wash = typeof motions[number][0];
export function initialWash(): Wash {
  const name = new URLSearchParams(location.search).get('wash');
  return motions.find(([id]) => id === name)?.[0] ?? 'base';
}

export function WashPicker({value, onChange, lang, paperId}: {value: Wash; onChange: (id: Wash) => void; lang: 'zh'|'en'; paperId: PaperId}) {
  const options = paperId === 'original' ? motions.filter(([id]) => id === 'base' || id === 'spread' || id === 'sweep') : motions;
  return <div className="wash-picker" role="group" aria-label={lang === 'en' ? 'Paper motion' : '背景动效'}>
    {options.map(([id,en,zh]) => <button key={id} aria-pressed={id===value} onClick={()=>onChange(id)}
      title={id === 'spread' ? (lang === 'zh' ? '从中心向两侧扩散' : 'Center outward')
        : id === 'sweep' ? (lang === 'zh' ? '从左向右流动' : 'Left to right') : undefined}>
      {lang === 'en' ? en : zh}
    </button>)}
  </div>;
}

function smooth(t: number) {
  const x = Math.max(0, Math.min(1,t));
  return x*x*(3-2*x);
}

// One path per pigment pass. Its upper and lower contours have different phases,
// so moving crests gather the ink and the wake opens it out again.
export function drawBandWaves(canvas: HTMLCanvasElement, id: PaperId, phase: number, opening: number) {
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  const tau = 2*Math.PI;
  const samples = 112;
  const mid = new Float32Array(samples+1);
  const half = new Float32Array(samples+1);
  ctx.fillStyle = paper;
  ctx.fillRect(0,0,width,height);
  bands[id].forEach(([y,radius,ink,density,cut],i) => {
    const base = y*height/100;
    const side = y < 50 ? -1 : 1;
    const lag = .053*i + (side > 0 ? .09 : 0);
    const strength = (.24 + .76*smooth((density-.12)/.42)) * (Math.abs(y-50)<20 ? .64 : 1);
    const depth = height*radius/100;
    for (let j=0; j<=samples; j++) {
      const u = 2*j/samples-1;
      const r = Math.sqrt(u*u+.012)-.11;
      const travel = tau*(r*(.95+.12*Math.cos(i*1.7))-phase+lag);
      const envelope = smooth((opening-.42*r)/.58);
      const gust = envelope*(1+1.8*(1-envelope));
      const carrier = Math.sin(travel) + .21*Math.sin(2*travel+.64);
      const swell = Math.cos(travel-.65);
      const waist = cut === 'mirror' ? .24 + .94*smooth((1-Math.abs(u))/.73)
        : cut === 'shore' ? .26+.82*smooth(Math.abs(u)/.54) : 1;
      mid[j] = base + side*strength*gust*height*.037*carrier;
      half[j] = depth*waist*(1 + .38*strength*envelope*swell);
    }
    const tint = ctx.createLinearGradient(0,0,width,0);
    const values = cut === 'left' ? [1,.78,0] : cut === 'right' ? [0,.78,1]
      : cut === 'mirror' || cut === 'centre' ? [0,1,0] : cut === 'shore' ? [1,.12,1] : [1,1,1];
    values.forEach((v,k)=>tint.addColorStop(k/2,ink+Math.round(255*v).toString(16).padStart(2,'0')));
    ctx.fillStyle = tint;
    // Translucent nested contours give the ink a soft edge without an image filter.
    const passes = Math.min(24, Math.ceil(depth*.48));
    for (let n=passes; n>0; n--) {
      const t = n/passes;
      const outer = (1-t*t)**1.6, inner = (1-((n-1)/passes)**2)**1.6;
      ctx.globalAlpha = density*(inner-outer)/(1-density*outer);
      ctx.beginPath();
      for (let j=0; j<=samples; j++) ctx.lineTo(j*width/samples,mid[j]-t*half[j]);
      for (let j=samples; j>=0; j--) ctx.lineTo(j*width/samples,mid[j]+t*half[j]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

// Keep the original scanlines and pigment. Alter where the ink settles, never the grain.
function printMotion(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, id: PaperId, wash: Wash, phase: number) {
  const {width:w, height:h} = source;
  ctx.fillStyle = paper;
  ctx.fillRect(0,0,w,h);
  if (!phase) { ctx.drawImage(source,0,0); return; }
  const p = smooth(phase);
  if (wash === 'margin') {
    // Fold the colour towards the margins, compressing the outermost passes first.
    const edge = (v: number) => Math.round(h*(v - .076*p*Math.sin(2*Math.PI*v)));
    let top = 0;
    for (let y=0; y<h; y++) {
      const bottom = edge((y+1)/h);
      if (bottom > top) ctx.drawImage(source,0,y,w,1,0,top,w,bottom-top);
      top = bottom;
    }
    return;
  }
  ctx.drawImage(source,0,0);
  ctx.globalAlpha = .54*p;
  ctx.fillStyle = paper;
  ctx.fillRect(0,0,w,h);
  ctx.globalAlpha = 1;
  bandsForMotion(ctx, id, phase);
}

function bandsForMotion(ctx: CanvasRenderingContext2D, id: PaperId, phase: number) {
  const {width:w,height:h} = ctx.canvas;
  const ramp = (x:number, r:number, ink:string) => {
    const g = ctx.createLinearGradient(x-r,0,x+r,0);
    for (const [offset,opacity] of [[0,'00'],[.22,'4a'],[.5,'ff'],[.78,'4a'],[1,'00']] as const) {
      g.addColorStop(offset,ink+opacity);
    }
    ctx.fillStyle = g;
  };
  bands[id].forEach(([y,radius,ink,density],i) => {
    const t = smooth((phase-.15*Math.abs(y-50)/50)/.85);
    const strength = density * t * (Math.abs(y-50)<21 ? .28 : .72);
    const height = radius*h/100;
    const direction = ((i%2===0) !== (y>50)) ? 1 : -1;
    for (let j=-18; j<=18; j++) {
      const u = j/18;
      const line = y*h/100+u*height;
      const feather = (1-u*u)**2;
      ctx.globalAlpha = strength * feather;
      const current = .5 + direction*(.74*(t-.5) + .23*u + .11*Math.sin(4*t+i));
      ramp(w*current,w*(.68-.25*u*u),ink);
      ctx.fillRect(0,line,w,height/18+.4);
    }
  });
  ctx.globalAlpha = 1;
}

function InkStudy({id, wash, open}: {id: PaperId; wash: Wash; open: boolean}) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const phase = React.useRef(Number(open));
  React.useLayoutEffect(() => {
    const target = canvas.current!;
    const ctx = target.getContext('2d')!;
    const source = sheet(id).canvas;
    const goal = Number(open);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) phase.current = goal;
    let request = 0, last = performance.now();
    function draw(now: number) {
      const dt = Math.max(0,now-last)/(open ? 1080 : 860);
      last = now;
      const p = phase.current = open ? Math.min(1,phase.current+dt) : Math.max(0,phase.current-dt);
      printMotion(ctx,source,id,wash,p);
      const blur = p+2.6*Math.sin(Math.PI*p);
      target.style.filter = blur<.01 ? 'none' : 'blur('+blur+'px)';
      if (p!==goal) request = requestAnimationFrame(draw);
    }
    draw(last);
    return () => cancelAnimationFrame(request);
  }, [id,wash,open]);
  return <foreignObject width="1080" height="1440">
    <canvas ref={canvas} width="540" height="720" style={{display:'block',width:'100%',height:'100%'}} />
  </foreignObject>;
}

export function WavePaper({id, open, wash, playing, waveCanvas, clipTime, speed}: {id: PaperId; open?: boolean; wash: Wash; playing: boolean; waveCanvas?: React.Ref<HTMLCanvasElement>; clipTime?: number; speed?: number}) {
  const flow = open !== undefined && (wash === 'spread' || wash === 'sweep')
    ? <SpreadWash clipTime={clipTime} id={id} open={open} playing={playing} motion={wash} speed={speed} /> : null;
  if (id === 'original') return <>
    <CachedPaper width={1080} height={1440} palette={PALETTES[0]} softLight={false} />
    {flow}
  </>;
  return <g aria-hidden="true" pointerEvents="none">
    {open === undefined ? <image href={sheet(id).url} width="1080" height="1440" /> :
      flow ?? (wash === 'base' ? <MovingWash id={id} open={open} /> :
      wash === 'bloom' ? <foreignObject width="1080" height="1440">
        <canvas ref={waveCanvas} width="540" height="720" style={{display:'block',width:'100%',height:'100%'}} />
      </foreignObject> : <InkStudy id={id} wash={wash} open={open} />)}
    <image href={fiber} width="1080" height="1440" preserveAspectRatio="xMidYMid slice" opacity=".09" style={{mixBlendMode:'multiply'}} />
  </g>;
}

export function PaperPicker({value, onChange, lang, includeAir = false}: {value: PaperId; onChange: (id: PaperId) => void; lang: 'zh'|'en'; includeAir?: boolean}) {
  return <div className="paper-picker" role="group" aria-label={lang === 'en' ? 'Background' : '背景'}>
    {studies.filter(([id]) => includeAir || id !== 'air').map(([id,en,zh]) => <button key={id} aria-pressed={value===id} onClick={()=>onChange(id)}>
      <span style={{backgroundImage: id === 'original' ? 'linear-gradient('+wash.join(',')+', '+paper+' 65%)' : 'url('+sheet(id).url+')'}} />
      {lang === 'en' ? en : zh}
    </button>)}
  </div>;
}
