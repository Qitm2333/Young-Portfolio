import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Columns2, ScanLine } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { PREVIEW_FPS } from '../playground/animation';
import { Detail } from './Detail';
import { PathToggle, useCardClock, useLabPainter } from './Guides';
import { Transport } from './Transport';
import { typeStudy } from './pollinate';
import { lang, l, url, Pose } from './shared';

export const typeCase=typeStudy(lang==='zh');
const {clips}=typeCase;
const duration=Math.max(...clips.map(c=>c.duration));

export function TypeCover({paused}:{paused:boolean}) {
  const preview=useRef<SVGSVGElement>(null);
  useCardClock(paused,(frame,paint)=>{
    paint(preview.current!,clips[0].draw((frame+210)%clips[0].duration));
  });
  return <article data-study="pollinate">
    <a className="study-cover" href={url(typeCase)}>
      <div className="stage"><span>04</span><svg viewBox="0 0 268 268" ref={preview} aria-hidden="true"/></div>
      <div className="study-title"><h3>{typeCase.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Columns2/>2 {l('版临摹','takes')}<span>Pollinate</span></div>
    </a>
    <div className="shortcuts">{clips.map(c=><a key={c.id} href={url(typeCase,c)}>
      <Pose clip={c} frame={96}/>{c.title}<small>{c.duration}f</small>
    </a>)}</div>
  </article>;
}

function Comparison() {
  const paint=useLabPainter();
  const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [onlyLine,isolate]=useState(false), [speed,setSpeed]=useState(1);
  const plates=useRef<SVGSVGElement[]>([]);
  const ruler=useRef<HTMLInputElement>(null), label=useRef<HTMLOutputElement>(null);
  const current=useRef(playing?0:96), last=useRef(0);
  // Start in sync, do not time-stretch the shorter take. Its exit holds
  // until the shared clock wraps, so the two openings never drift apart.
  function display(frame:number) {
    current.current=frame;
    clips.forEach((clip,i)=>{
      const parts=clip.draw(Math.min(frame,clip.duration));
      paint(plates.current[i],onlyLine?parts.filter(p=>p.id===typeCase.isolate.id):parts);
    });
    ruler.current!.value=String(Math.floor(frame));
    ruler.current!.style.setProperty('--at',`${frame/duration*100}%`);
    label.current!.textContent=`${Math.floor(frame)} / ${duration}f`;
  }
  function seek(frame:number) { play(false); display(frame); }
  function step(delta:number) {
    const next=Math.floor(current.current)+delta;
    seek(next<0?duration:next>duration?0:next);
  }
  useLayoutEffect(()=>display(current.current),[paint,onlyLine]);
  useArtClock({active:playing,paused:!playing,reduced:false,initialTime:0,seek:0,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if(playing && delta>0) display((current.current+delta)%duration);
  }});
  return <main className="proofs">
    <div className="em-caption">
      <h2>Pollinate <small> / {l('字标临摹','Wordmark study')}</small></h2>
      <label><input type="checkbox" checked={onlyLine} onChange={e=>isolate(e.target.checked)}/>{typeCase.isolate.label}</label>
      <div className="em-speeds">{[.25,.5,1,2].map(s=><button key={s} onClick={()=>setSpeed(s)} aria-pressed={speed===s}>{s}×</button>)}</div>
    </div>
    <div className="proof-pair">{clips.map((c,i)=><a key={c.id} href={url(typeCase,c)} className="study-cover">
      <div className="specimen"><svg viewBox="0 0 268 268" aria-hidden="true" ref={el=>{if(el) plates.current[i]=el;}}/></div>
      <div className="study-title"><h3>{c.title}</h3><small>{c.duration}f</small><ArrowUpRight/></div>
    </a>)}</div>
    <Transport {...{playing,play,step,seek,label,ruler,duration}} restart={()=>{display(0);play(true);}}/>
  </main>;
}

export function TypeWorkspace({clipId}:{clipId:string|null}) {
  const clip=clips.find(c=>c.id===clipId);
  const header=<header className="lab-top">
    <div><a href={url()}><ArrowLeft/>Motion Lab</a><span>/</span><h1>{typeCase.title} · 04</h1></div>
    <nav><PathToggle/><a href={url(typeCase)} aria-current={!clip?'page':undefined}><Columns2/>{l('同步对照','Compare')}</a>
      <a href={url(typeCase,clip??clips[0])} aria-current={clip?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  return clip?<Detail study={typeCase} clip={clip} header={header}/>:
    <div className="em comparison" data-study={typeCase.id}>{header}<Comparison/></div>;
}
