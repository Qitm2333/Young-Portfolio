import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, GalleryHorizontal, Repeat2, ScanLine } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { cycle, PREVIEW_FPS } from '../playground/animation';
import { Detail } from './Detail';
import { PathToggle, useCardClock, useLabPainter } from './Guides';
import { Transport } from './Transport';
import { lang, l, Pose, url } from './shared';
import { explorations, locateGesture, type Exploration } from './explorations';

export const experiments=explorations(lang==='zh');
export function ExplorationCovers({paused}:{paused:boolean}) {
  const cards=useRef<SVGSVGElement[]>([]);
  useCardClock(paused,(f,paint)=>experiments.forEach((s,i)=>{
    const {clip,local}=locateGesture(s,s.offset+f);
    paint(cards.current[i],clip.draw(local));
  }));
  return <>{experiments.map((s,i)=><article className="gesture-cover" data-study={s.id} key={s.id}>
    <a className="study-cover" href={url(s)}>
      <div className="stage"><span>{s.number}</span><svg viewBox="0 0 268 268" ref={el=>{if(el)cards.current[i]=el;}} aria-hidden="true"/></div>
      <div className="study-title"><h3>{s.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Repeat2/>{s.clips.length} {l('个循环','loops')}<span>{(s.duration/PREVIEW_FPS).toFixed(2)} s</span></div>
    </a>
  </article>)}</>;
}

export function ExplorationWorkspace({study:s,clipId}:{study:Exploration;clipId:string|null}) {
  const clip=s.clips.find(c=>c.id===clipId);
  const header=(index:number)=><header className="lab-top">
    <div><a href={url()}><ArrowLeft/>Motion Lab</a><span>/</span><h1>{s.title} · {s.number}</h1></div>
    <nav><PathToggle/><a href={url(s)} aria-current={!clip?'page':undefined}><GalleryHorizontal/>{l('动作样本','Samples')}</a>
      <a href={url(s,clip??s.clips[index])} aria-current={clip?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  return clip?<Detail study={s} clip={clip} header={header(0)}/>:<Sequence study={s} header={header}/>;
}
function Sequence({study:s,header}:{study:Exploration;header:(index:number)=>React.ReactNode}) {
  const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [grid,setGrid]=useState(false),[speed,setSpeed]=useState(1),[index,setIndex]=useState(0);
  const paint=useLabPainter(),hero=useRef<SVGSVGElement>(null),tiles=useRef<SVGSVGElement[]>([]);
  const list=useRef<HTMLDivElement>(null);
  const current=useRef(playing?0:s.clips[0].cover),last=useRef(0);
  const ruler=useRef<HTMLInputElement>(null),label=useRef<HTMLOutputElement>(null);
  // In the sheet each drawing holds its own hero pose until its neighbour
  // catches up. Sequence mode always uses the unaltered local clock.
  const duration=grid?Math.max(...s.clips.map(c=>c.duration)):s.duration;
  function display(frame:number) {
    current.current=frame;
    if(grid) s.clips.forEach((c,i)=>paint(tiles.current[i],c.draw((Math.min(c.duration,frame)+c.cover)%c.duration)));
    else {
      const {i,local,clip}=locateGesture(s,frame);
      if(i!==index)setIndex(i);
      paint(hero.current!,clip.draw(local));
    }
    ruler.current!.value=String(Math.floor(frame));
    ruler.current!.style.setProperty('--at',`${frame/duration*100}%`);
    label.current!.textContent=`${Math.floor(frame)} / ${duration}f`;
  }
  function mode(sheet:boolean) {
    if(sheet===grid) return;
    current.current=sheet?0:s.starts[index]+(playing?0:s.clips[index].cover);
    setGrid(sheet);
  }
  function seek(f:number){play(false);display(f);}
  useLayoutEffect(()=>display(current.current),[grid,paint]);
  useLayoutEffect(()=>{
    const strip=list.current,item=strip?.children[index] as HTMLElement|undefined;
    if(!strip||!item||strip.scrollWidth<=strip.clientWidth) return;
    const edge=item.offsetLeft-strip.scrollLeft;
    if(edge<0||edge+item.offsetWidth>strip.clientWidth) strip.scrollLeft=item.offsetLeft;
  },[grid,index]);
  useArtClock({active:playing,paused:!playing,reduced:false,initialTime:0,seek:0,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if(playing && delta>0)display(cycle(current.current+delta,duration));
  }});
  return <div className="em gesture-edition" data-study={s.id}>
    {header(index)}
    <main className="gesture-work">
      <div className="em-caption">
        <div className="em-switch"><button aria-pressed={!grid} onClick={()=>mode(false)}>{l('连播','Sequence')}</button>
          <button aria-pressed={grid} onClick={()=>mode(true)}>{l('并排看','Sheet')}</button></div>
        <div className="em-speeds">{[.25,.5,1,2].map(n=><button key={n} aria-pressed={n===speed} onClick={()=>setSpeed(n)}>{n}×</button>)}</div>
      </div>
      {grid?<div className="gesture-sheet">{s.clips.map((c,i)=><a key={c.id} href={url(s,c)}>
        <svg ref={el=>{if(el)tiles.current[i]=el;}} viewBox="0 46 268 176" aria-hidden="true"/><span>{c.title}<ArrowUpRight/></span>
      </a>)}</div>:<div className="gesture-reel">
        <a href={url(s,s.clips[index])} aria-label={s.clips[index].title}><svg ref={hero} viewBox="0 46 268 176" aria-hidden="true"/></a>
        <div className="poster-list" ref={list}>{s.clips.map((c,i)=><button key={c.id} aria-pressed={i===index}
          onClick={()=>display(s.starts[i]+(playing?0:c.cover))}><Pose clip={c} frame={c.cover}/>{c.title}<small>{c.duration}f</small></button>)}
          <a href={url(s,s.clips[index])}>{l('拆解当前动作','Inspect current')}<ArrowUpRight/></a>
        </div>
      </div>}
      <Transport {...{playing,play,seek,label,ruler,duration}} step={d=>seek(cycle(Math.floor(current.current)+d,duration))}
        restart={()=>{display(0);play(true);}}/>
    </main>
  </div>;
}
