import React, {useLayoutEffect, useMemo, useState} from 'react';
import {Pause, Play, RotateCcw, Sparkles} from 'lucide-react';
import {STRAND_FONTS, STRAND_ACCENTS, strandTextStyle, type StrandFont, type StrandAccent} from '../strands/fonts';
import type {Shape} from '../score';
import {glyph} from './duetGlyph';
import {lineMotion, plates, type Line} from './typePlates';
import {slider, StudioBoard, useStudio, type Language} from './Studio';

type Plate = typeof plates[number];
const balances = ['type','mixed','symbol'] as const;
type Settings = {tempo:number; balance:typeof balances[number]; font:StrandFont; accent:StrandAccent; size:number; scale:number; lines:string[]};
const initial = (plate:Plate): Settings => ({tempo:1,balance:'mixed',font:plate.font,accent:'allura',size:100,scale:100,lines:plate.lines.map(l=>l.text)});
const shapes: Shape[] = ['flower','disc','bean','star','arch','clover','disc','spark'];
const inks=[0,1,2,3,1,0,3,2];

function typeStyle(line:Line, text:string, s:Settings, size:number) {
  const style=strandTextStyle({text,script:line.voice==='script'},size,s.font,s.accent);
  if (line.voice==='roman') return {...style,fontFamily:'"LC Serif", serif',fontWeight:300,fontStyle:'normal',fontSize:size};
  return style;
}

function pathFor(d:string) {
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',d);
  return path;
}

function TypesetLine({d, line, index, plate, settings}: {d:string;line:Line;index:number;plate:Plate;settings:Settings}) {
  const path=useMemo(()=>pathFor(d),[d]);
  const length=path.getTotalLength();
  const text=settings.lines[index].trim();
  const id='typeset-'+plate.id+'-'+index;
  const [width,measure]=useState(0);
  const ref=React.useRef<SVGTextElement>(null);
  const mixed=settings.balance==='mixed';
  const symbols=settings.balance==='symbol';
  const substitute=mixed && plate.id==='ligature' && line.voice!=='script' ? text.search(/o/i) : -1;
  const parts=substitute<0 ? [text] : [text.slice(0,substitute),text.slice(substitute+1)];
  const style=typeStyle(line,text,settings,100);
  // Measure the actual face at a fixed size. Refit when a webfont replaces its fallback.
  useLayoutEffect(()=>{
    const node=ref.current!;
    const update=()=>measure(node.getComputedTextLength());
    const observer=new ResizeObserver(update);
    observer.observe(node); update();
    return ()=>observer.disconnect();
  },[text,settings.font,settings.accent,substitute]);
  const markScale=settings.scale/100;
  const replacement=substitute>=0 ? 60*markScale : 0;
  const mark=mixed && line.marks ? Math.min(75,line.size*.85)*markScale : 0;
  const available=length-mark*1.35-10;
  const factor=Math.min(line.size*settings.size/100,available*100/Math.max(1,width+replacement))/100;
  const start=5+(available-(width+replacement)*factor)*line.anchor;
  const offset=mark && index%2===0 ? mark*1.35 : 0;
  const script=typeStyle(line,text,settings,100*factor);
  function ornament(distance:number, size:number, seed:number, lift:number, shape?:Shape) {
    const p=path.getPointAtLength(distance);
    const a=path.getPointAtLength(distance-1), b=path.getPointAtLength(distance+1);
    const angle=Math.atan2(b.y-a.y,b.x-a.x);
    const at={x:p.x+lift*Math.sin(angle),y:p.y-lift*Math.cos(angle)};
    return <React.Fragment key={seed}>{glyph({shape:shape??shapes[seed%shapes.length],color:inks[seed%inks.length],size:1},at,size/76,angle*180/Math.PI)}</React.Fragment>;
  }
  const symbolRun=symbols && (plate.id==='ligature' ? index!==1 : index!==Math.floor(plate.lines.length/2));
  const count=Math.max(3,Math.round(length/Math.min(104,Math.max(44,line.size*1.16))));
  return <g>
    <defs><path id={id} d={d}/></defs>
    <text ref={ref} visibility="hidden" aria-hidden="true" style={style}>{parts.join('')}</text>
    {symbolRun ? Array.from({length:count},(_,j)=>{
      const seed=index*5+j;
      const size=length/count*[.74,.32,.48,.79,.41][seed%5]*markScale;
      return ornament(length*(j+.5)/count,size,seed,0);
    }) : text && <>
      <text textAnchor="start" style={script} opacity={line.tone} fill="#27352f">
        <textPath href={'#'+id} startOffset={start+offset}>{parts[0]}{substitute>=0 && <tspan dx={replacement*factor}>{parts[1]}</tspan>}</textPath>
      </text>
      {mark>0 && ornament(offset ? start+mark*.5 : start+width*factor+mark*.85,mark,index*3,factor*30)}
      {substitute>=0 && <LetterMark prefix={parts[0]} style={style} render={prefix=>
        ornament(start+(prefix+replacement*.5)*factor,replacement*factor*.84,index*3,23*factor,index===0?'flower':'disc')} />}
    </>}
  </g>;
}

function LetterMark({prefix,style,render}:{prefix:string;style:React.CSSProperties;render:(width:number)=>React.ReactNode}) {
  const ref=React.useRef<SVGTextElement>(null);
  const [width,set]=useState(0);
  useLayoutEffect(()=>{
    const el=ref.current!;
    const measure=()=>set(el.getComputedTextLength());
    const observer=new ResizeObserver(measure);
    observer.observe(el); measure();
    return ()=>observer.disconnect();
  },[prefix,style.fontFamily]);
  return <><text ref={ref} visibility="hidden" aria-hidden="true" style={style}>{prefix}</text>{render(width)}</>;
}

const PrintedLine=React.memo(TypesetLine);

function MovingPlate({plate,settings,playing}:{plate:Plate;settings:Settings;playing:boolean}) {
  const [time,setTime]=useState(0);
  const tempo=settings.tempo;
  useLayoutEffect(()=>{
    if (!tempo) { setTime(0); return; }
    if (!playing) return;
    let previous=performance.now();
    function tick(now:number) {
      const dt=Math.min(80,Math.max(0,now-previous));
      previous=now;
      setTime(t=>t+dt*tempo/1000);
      frame=requestAnimationFrame(tick);
    }
    let frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing,tempo]);
  return <>{plate.lines.map((line,index)=>(
    <g key={index} transform={lineMotion(plate.id,index,time)}>
      <PrintedLine d={typeof line.d==='function'?line.d(time):line.d} {...{line,index,plate,settings}} />
    </g>
  ))}</>;
}

export default function Typesetting({lang}:{lang:Language}) {
  const [plate,choose]=useState<Plate>(()=>plates.find(p=>p.id===new URLSearchParams(location.search).get('plate'))??plates[0]);
  const [edits,save]=useState<Record<string,Settings>>({});
  const s=edits[plate.id]??initial(plate);
  const update=(patch:Partial<Settings>)=>save(prev=>({...prev,[plate.id]:{...s,...patch}}));
  const {playing,play,board,background,print,setPrint,zh,label}=useStudio(lang,plate.id,'plate','base');
  const toggle=playing ? label('Pause composition','暂停构成') : label('Play composition','播放构成');
  const reset=label('Reset layout','恢复版式');
  const glow=label('Soft light','柔光');
  return <>
    <StudioBoard {...board}>
      <svg className="lc-canvas typeset-print" viewBox="0 0 1080 1440" role="img" aria-label={s.lines.join(' ')}>
        <MovingPlate key={plate.id} plate={plate} settings={s} playing={playing}/>
        {plate.id==='orbit' && <circle cx="540" cy="720" r="9" stroke="currentColor" strokeWidth="1.6" fill="none" />}
      </svg>
    </StudioBoard>
    <aside className="hang-controls">
      <div className="wave-modes hang-scenes" role="group" aria-label={label('Layout','版式')}>
        {plates.map((p,i)=><button key={p.id} aria-pressed={plate===p} onClick={()=>choose(p)}><small>0{i+1}</small>{p[lang]}</button>)}
      </div>
      <section className="strand-type">
        <header className="tools type-tools">
          <h2>{label('Composition','构成')}</h2>
          <button title={toggle} aria-label={toggle} disabled={!s.tempo} onClick={()=>play(!playing)}>{playing && s.tempo ? <Pause/> : <Play/>}</button>
          <button className="lc-soft-light-toggle" aria-pressed={print.softLight} title={glow} onClick={()=>setPrint({...print,softLight:!print.softLight})}><Sparkles/>{glow}</button>
          <button title={reset} aria-label={reset} onClick={()=>update(initial(plate))}><RotateCcw/></button>
        </header>
        <nav className="hang-options type-options" aria-label={label('Balance','图文比例')}>
          {balances.map((b,i)=><button key={b} aria-pressed={s.balance===b} onClick={()=>update({balance:b})}>{(zh?['纯文字','混排','图形为主']:['Type','Mixed','Symbol'])[i]}</button>)}
        </nav>
        {slider(label('Tempo','节奏'),s.tempo,0,2.5,.05,'×',tempo=>update({tempo}))}
        <div>
          <label>{label('Typeface','字体')}<select value={s.font} onChange={e=>update({font:e.target.value as StrandFont})}>
            {STRAND_FONTS.map(f=><option value={f.id} key={f.id}>{zh?f.name:f.en}</option>)}
          </select></label>
          {plate.lines.some(l=>l.voice==='script') && <label>{label('Script','花体')}<select value={s.accent} onChange={e=>update({accent:e.target.value as StrandAccent})}>
            {STRAND_ACCENTS.map(f=><option value={f.id} key={f.id}>{zh?f.name:f.en}</option>)}
          </select></label>}
        </div>
        {slider(label('Type size','字号'),s.size,65,120,1,'%',size=>update({size}))}
        {s.balance!=='type' && slider(label('Symbol size','图形尺寸'),s.scale,55,130,1,'%',scale=>update({scale}))}
        <fieldset className="typeset-lines"><legend>{label('Lines','分行文字')}</legend>
          {s.lines.map((value,index)=><label key={index}><small>0{index+1}</small><input type="text" aria-label={label('Line ','第 ')+(index+1)} value={value} onChange={e=>update({lines:s.lines.map((str,i)=>i===index?e.target.value:str)})} /></label>)}
        </fieldset>
      </section>
      {background}
    </aside>
  </>;
}
