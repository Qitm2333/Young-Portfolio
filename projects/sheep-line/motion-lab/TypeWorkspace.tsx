import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Columns2, LayoutGrid, ScanLine } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { PREVIEW_FPS } from '../playground/animation';
import { Detail } from './Detail';
import { PathToggle, useCardClock, useLabPainter } from './Guides';
import { Transport } from './Transport';
import type { BreakdownStudy } from './studies';
import { gazeStudy } from './gaze';
import { posterStill } from './pollinatePosters';
import { posters, PosterWorkspace } from './PosterWorkspace';
import { typeStudy } from './pollinate';
import { lang, l, url, Pose, shelfNumber, notionNumber, notion } from './shared';

export const typeCase=typeStudy(lang==='zh');
export const gazeCase=gazeStudy(lang==='zh');

export function TypeCover({paused}:{paused:boolean}) {
  const {clips}=typeCase;
  const preview=useRef<SVGSVGElement>(null);
  useCardClock(paused,(frame,paint)=>{
    paint(preview.current!,clips[0].draw((frame+210)%clips[0].duration));
  });
  return <article data-study="pollinate">
    <a className="study-cover" href={url(typeCase)}>
      <div className="stage"><span>{shelfNumber.pollinate}</span><svg viewBox="0 0 268 268" ref={preview} aria-hidden="true"/></div>
      <div className="study-title"><h3>{typeCase.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Columns2/>2 {l('版临摹','takes')}<LayoutGrid/>12 {l('张延展','posters')}<span>Pollinate</span></div>
    </a>
    <div className="shortcuts">{clips.map(c=><a key={c.id} href={url(typeCase,c)}>
      <Pose clip={c} frame={96}/>{c.title}<small>{c.duration}f</small>
    </a>)}<a href={url(posters)}><Pose clip={posters.clips[4]} frame={posterStill()}/>{posters.title}<small>×12</small></a></div>
  </article>;
}

export function GazeCover({paused}:{paused:boolean}) {
  const previews=useRef<SVGSVGElement[]>([]);
  useCardClock(paused,(frame,paint)=>{
    gazeCase.clips.forEach((c,i)=>paint(previews.current[i],c.draw((frame+185)%c.duration)));
  });
  return <article data-study="gaze">
    <a className="study-cover" href={url(gazeCase)}>
      <div className="stage"><span>{notionNumber.gaze}</span>{gazeCase.clips.map((c,i)=><svg key={c.id} viewBox="0 0 268 268"
        ref={el=>{if(el) previews.current[i]=el;}} aria-hidden="true"/>)}</div>
      <div className="study-title"><h3>{gazeCase.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Columns2/>2 {l('组表演','performances')}<span>9.00 s</span></div>
    </a>
    <div className="shortcuts">{gazeCase.clips.map(c=><a key={c.id} href={url(gazeCase,c)}>
      <Pose clip={c} frame={185}/>{c.title}<small>{c.duration}f</small>
    </a>)}</div>
  </article>;
}

function Comparison({study}:{study:BreakdownStudy}) {
  const {clips}=study;
  const duration=Math.max(...clips.map(c=>c.duration));
  const paint=useLabPainter();
  const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [solo,isolate]=useState(false), [speed,setSpeed]=useState(1);
  const plates=useRef<SVGSVGElement[]>([]);
  const ruler=useRef<HTMLInputElement>(null), label=useRef<HTMLOutputElement>(null);
  const current=useRef(playing?0:96), last=useRef(0);
  // Start in sync, do not time-stretch the shorter take. Its exit holds
  // until the shared clock wraps, so the two openings never drift apart.
  function display(frame:number) {
    current.current=frame;
    clips.forEach((clip,i)=>{
      const parts=clip.draw(Math.min(frame,clip.duration));
      paint(plates.current[i],solo?parts.filter(p=>p.id===study.isolate?.id || study.isolate?.also?.includes(p.id)):parts);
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
  useLayoutEffect(()=>display(current.current),[paint,solo]);
  useArtClock({active:playing,paused:!playing,reduced:false,initialTime:0,seek:0,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if(playing && delta>0) display((current.current+delta)%duration);
  }});
  return <main className="proofs">
    <div className="em-caption">
      {study===gazeCase?<h2>Notion AI <small> / {l('视线研究','Gaze study')}</small></h2>:<h2>Pollinate <small> / {l('字标临摹','Wordmark study')}</small></h2>}
      {study.isolate && <label><input type="checkbox" checked={solo} onChange={e=>isolate(e.target.checked)}/>{study.isolate.label}</label>}
      <div className="em-speeds">{[.25,.5,1,2].map(s=><button key={s} onClick={()=>setSpeed(s)} aria-pressed={speed===s}>{s}×</button>)}</div>
    </div>
    <div className="proof-pair">{clips.map((c,i)=><a key={c.id} href={url(study,c)} className="study-cover">
      <div className="specimen" data-ink={c.id}><svg viewBox="0 0 268 268" aria-hidden="true" ref={el=>{if(el) plates.current[i]=el;}}/></div>
      <div className="study-title"><h3>{c.title}</h3><small>{c.duration}f</small><ArrowUpRight/></div>
    </a>)}</div>
    <Transport {...{playing,play,step,seek,label,ruler,duration}} restart={()=>{display(0);play(true);}}/>
  </main>;
}

export function ComparisonWorkspace({study,clipId}:{study:BreakdownStudy;clipId:string|null}) {
  const extended=study===typeCase && new URLSearchParams(location.search).get('version')===posters.version;
  const current=extended?posters:study;
  const {clips}=current;
  const clip=clips.find(c=>c.id===clipId);
  const header=(target=clip??clips[0])=><header className="lab-top">
    <div><a href={study===gazeCase?url(notion):url()}><ArrowLeft/>{study===gazeCase?notion.title:'Motion Lab'}</a><span>/</span><h1>{study.title} · {study===gazeCase?notionNumber.gaze:shelfNumber.pollinate}</h1></div>
    <nav><PathToggle/><a href={url(study)} aria-current={!clip&&!extended?'page':undefined}><Columns2/>{l('同步对照','Compare')}</a>
      {study===typeCase && <a href={url(posters)} aria-current={extended&&!clip?'page':undefined}><LayoutGrid/>{posters.title}</a>}
      <a href={url(current,target)} aria-current={clip?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  if(clip) return <Detail study={current} clip={clip} header={header()}/>;
  if(extended) return <PosterWorkspace header={header}/>;
  return <div className="em comparison" data-study={study.id}>{header()}<Comparison study={study}/></div>;
}
