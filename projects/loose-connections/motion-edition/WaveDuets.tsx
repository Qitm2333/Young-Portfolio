import React, {useLayoutEffect, useRef, useState} from 'react';
import Canopy from './Canopy';
import {glyph} from './duetGlyph';
import {ORIGINAL, PALETTES, smoothPath} from '../score';
import {atDistance, cordSegments, pathLengths, type PhraseSlot, type Point} from '../strands/phrase-layout';
import {Tools, printDefaults} from './Board';
import {slider, StudioBoard, useStudio, type Language} from './Studio';
import {advanceFlow, advanceSpan, exciteFlow, stillFlow, waveFrame} from './waveMotion';

type Study = 'canopy' | 'counterflow';
const defaults = {
  counterflow: {tempo: .95, amplitude: 198, wavelength: .82, wind: 0, rate: 1.4},
};
type Settings = typeof defaults.counterflow;
type Frame = ReturnType<typeof waveFrame>;
const {ink,colors} = PALETTES[0];
const smooth = (t: number) => { const x = Math.max(0,Math.min(t,1)); return x*x*(3-2*x); };
const degrees = 180 / Math.PI;

function pins(radius: number) {
  return <><circle cx={-radius} r={13} fill={colors[0]} /><circle cx={radius} r={9} fill={colors[2]} /></>;
}

const motifs = ORIGINAL.flatMap(s => s.pieces);
function counterflow(frame: Frame, travel: number, span: number) {
  const points = Array.from({length:161},(_,i) => {
    const p = frame.point(i/160);
    return {x:(p.x-500)*1.45,y:p.y-106};
  });
  // Reflection preserves arc length, so both streams can share one distance table.
  const lengths = pathLengths(points), total = lengths.at(-1)!;
  const cords = [], marks = [], words = [], windows = [];
  const streams = [1,-1].map(side => {
    const path = side === 1 ? points : points.map(p => ({x:p.x,y:-p.y}));
    const sample = (distance:number) => atDistance(path,lengths,distance);
    const offset = side === 1 ? 0 : .72;
    const phase = ((side*travel + offset)%1+1)%1;
    return {side,path,sample,phase,word:sample(phase*total)};
  });
  for (const {side,path,sample,phase} of streams) {
    const other = streams[side===1?1:0].word;
    const gaps: PhraseSlot[] = [];
    for (let i=0;i<12;i++) {
      const u = (i/12+phase)%1;
      const distance = u*total, at = sample(distance);
      const separation = Math.hypot(at.x-other.x,at.y-other.y);
      const size = smooth(Math.min(u,1-u)*9);
      const a = sample(distance-36), b = sample(distance+36);
      const angle = Math.atan2(b.y-a.y,b.x-a.x)*degrees;
      const key = side+':'+i;
      if (i===0) {
        const textSize = size*(side===1 ? 1 : smooth((separation-75)/88));
        const width = 76*textSize;
        gaps.push({kind:'text',index:i,at:distance,start:distance-width,end:distance+width,size});
        const transform = `translate(${at.x} ${at.y}) rotate(${49+62*Math.tanh((angle-49)/70)}) scale(${textSize})`;
        words.push(<text key={key} transform={transform} y={19} className="word-pendant" fill={ink}>{side===1?'you':'me'}</text>);
        windows.push(<ellipse key={key} transform={transform} rx={74} ry={46} />);
      } else {
        const piece = motifs[(i*5+(side===1?0:7))%motifs.length];
        // At a crossing the rear stream threads through as bare cord, not cropped paper.
        const clearance = side===1 ? 1 : smooth((Math.abs(at.y)-10)/70);
        const scale = (.25+piece.size*1.1)*size*clearance*smooth((separation-65)/48);
        marks.push(<React.Fragment key={key}>{glyph(piece,at,scale,angle+i*21)}</React.Fragment>);
      }
    }
    cords.push(...cordSegments(path,lengths,gaps).map((part,i) =>
      <path key={side+':'+i} d={smoothPath(part)} fill="none" strokeWidth={2} stroke={ink} />));
  }
  return <g transform="translate(540 720) rotate(-49)">
    <g transform={`scale(${span})`}>
      <defs><mask id="passing" maskUnits="userSpaceOnUse" x={-800} y={-500} width={1600} height={1000}>
        <rect x={-800} y={-500} width={1600} height={1000} fill="white" />
        <g fill="black">{windows}</g>
      </mask></defs>
      <g mask="url(#passing)">{cords}{marks}</g>
      {words}
    </g>
    {pins(428*1.45*span)}
  </g>;
}

function createDuet() {
  let travel = .11, progress = .06, impulse = stillFlow, opened = true;
  let spring = {span:1,velocity:0};
  return (dt:number, settings:Settings, open:boolean, playing:boolean) => {
    const {tempo,amplitude,wavelength,rate} = settings;
    if (open!==opened) {
      impulse = playing ? exciteFlow(impulse,tempo*.16) : stillFlow;
      opened = open;
    }
    spring = playing ? advanceSpan(spring.span,spring.velocity,open,dt) : {span:Number(open),velocity:0};
    const {span} = spring;
    if (!span) return <g transform="translate(540 720)">{pins(0)}</g>;
    const motion = advanceFlow(impulse,dt,open,1050);
    impulse = motion;
    const step = dt*tempo/8 + motion.markStep;
    progress += step;
    travel += step*rate;
    const wave = waveFrame('flow',progress+motion.lead,amplitude*(1+motion.lift),wavelength,1,1,motion.stretch);
    return counterflow(wave,travel,span);
  };
}

function Duet({settings,open,playing}: {settings:Settings;open:boolean;playing:boolean}) {
  const [draw] = useState(createDuet);
  const [frame,setFrame] = useState<React.ReactNode>(null);
  const options = useRef(settings);
  useLayoutEffect(() => {options.current = settings; if (!playing) setFrame(draw(0,settings,open,false));},[settings,playing,open,draw]);
  useLayoutEffect(() => {
    if (!playing) return;
    let id = 0, last = performance.now();
    function animate(now:number) {
      const dt = Math.max(0,Math.min(.05,(now-last)/1000));
      last = now;
      setFrame(draw(dt,options.current,open,true));
      id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  },[draw,playing,open]);
  return frame;
}

export default function WaveDuets({lang,study}: {lang:Language;study:Study}) {
  return study==='canopy' ? <Canopy lang={lang} /> : <Counterflow lang={lang} />;
}

function Counterflow({lang}: {lang:Language}) {
  const {tools,board,background,playing,label,setPrint} = useStudio(lang,'counterflow','study');
  const [settings,set] = useState(defaults.counterflow);
  const [open,toggle] = useState(true), [revision,reset] = useState(0);
  const action = open ? label('Close','收起') : label('Open','拉开');
  const tap = () => toggle(value => !value);
  return <>
    <StudioBoard {...board}>
      <svg className="lc-canvas duet" viewBox="0 0 1080 1440" onClick={tap} role="img"
        aria-label={label('Counterflow','交织')}>
        <Duet key={revision} {...{settings,open,playing}} />
      </svg>
    </StudioBoard>
    <aside className="hang-controls">{background}
      <section>
        <Tools {...tools} onReset={() => {set(defaults.counterflow); toggle(true); reset(revision+1); setPrint(printDefaults);}}>
          <button className="flow-toggle" onClick={tap} aria-expanded={open}>{action}</button>
        </Tools>
        {slider(label('Tempo','节奏'),settings.tempo,.2,2.5,.05,'×',tempo=>set({...settings,tempo}))}
        {slider(label('Amplitude','振幅'),settings.amplitude,20,240,1,'',amplitude=>set({...settings,amplitude}))}
        {slider(label('Wavelength','波长'),settings.wavelength,.55,1.5,.01,'',wavelength=>set({...settings,wavelength}))}
        {slider(label('Strand speed','穿行速度'),settings.rate,0,3,.1,'×',rate=>set({...settings,rate}))}
      </section>
    </aside>
  </>;
}
