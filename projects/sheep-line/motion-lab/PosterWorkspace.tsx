import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { cycle, PREVIEW_FPS } from '../playground/animation';
import { useLabPainter } from './Guides';
import { Transport } from './Transport';
import { lang, l, url } from './shared';
import { posterStill, reelFrame, reelPeriod, reelStart, posterStudy, sheetPeriod, sheetFrame } from './pollinatePosters';

export const posters=posterStudy(lang==='zh');
const {clips}=posters;
const stills=clips.map((c,i)=>c.draw(posterStill(i)));

export function PosterWorkspace({header}:{header:(clip:typeof clips[number])=>React.ReactNode}) {
  const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [reel,setReel]=useState(false),[speed,setSpeed]=useState(1),[solo,isolate]=useState(false);
  const [index,choose]=useState(0);
  const duration=reel?reelPeriod:sheetPeriod;
  const paint=useLabPainter();
  const tiles=useRef<SVGSVGElement[]>([]),hero=useRef<SVGSVGElement>(null);
  const current=useRef(0),last=useRef(0);
  const ruler=useRef<HTMLInputElement>(null),label=useRef<HTMLOutputElement>(null);
  function display(frame:number) {
    current.current=frame;
    function render(svg:SVGSVGElement,i:number,f:number) {
      const ink=f===posterStill(i)?stills[i]:clips[i].draw(f);
      paint(svg,solo?ink.filter(p=>p.id==='ribbon'):ink);
    }
    if(reel) {
      const {index:i,frame:local}=reelFrame(frame);
      if(i!==index) choose(i);
      render(hero.current!,i,local);
    } else {
      clips.forEach((_,i)=>render(tiles.current[i],i,sheetFrame(frame,i)));
    }
    ruler.current!.value=String(Math.floor(frame));
    ruler.current!.style.setProperty('--at',`${frame/duration*100}%`);
    label.current!.textContent=`${Math.floor(frame)} / ${duration}f`;
  }
  function seek(frame:number) {play(false);display(frame);}
  function step(delta:number) {
    const next=Math.floor(current.current)+delta;
    seek(next<0?duration:next>duration?0:next);
  }
  function changeMode(next:boolean) {
    if(reel===next) return;
    current.current=next?reelStart(index)+(playing?0:posterStill(index)):0;
    setReel(next);
  }
  useLayoutEffect(()=>display(current.current),[paint,solo,reel]);
  useArtClock({active:playing,paused:!playing,reduced:false,initialTime:0,seek:0,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if(playing && delta>0) display(cycle(current.current+delta,duration));
  }});
  return <div className="em poster-edition" data-study="pollinate">
    {header(clips[reel?index:0])}
    <main className="poster-work">
      <div className="em-caption">
        <h2>Pollinate <small> / {l('海报延展','Poster studies')}</small></h2>
        <div className="em-switch">
          <button aria-pressed={!reel} onClick={()=>changeMode(false)}>{l('整版','Sheet')}</button>
          <button aria-pressed={reel} onClick={()=>changeMode(true)}>{l('连写','Sequence')}</button>
        </div>
        <label><input type="checkbox" checked={solo} onChange={e=>isolate(e.target.checked)}/>{posters.isolate!.label}</label>
        <div className="em-speeds">{[.25,.5,1,2].map(s=><button key={s} onClick={()=>setSpeed(s)} aria-pressed={speed===s}>{s}×</button>)}</div>
      </div>
      {reel?<div className="poster-reel">
        <a className="poster-print" href={url(posters,clips[index])} aria-label={clips[index].title}>
          <svg viewBox="50.25 0 167.5 268" ref={hero} aria-hidden="true"/>
        </a>
        <div className="poster-list">{clips.map((c,i)=><button key={c.id} aria-pressed={i===index}
          onClick={()=>display(reelStart(i)+(playing?0:posterStill(i)))}>{c.title}</button>)}
          <a href={url(posters,clips[index])}>{l('拆解当前动作','Inspect current')}<ArrowUpRight/></a>
        </div>
      </div>:<div className="poster-grid">{clips.map((c,i)=><a key={c.id} className="poster-print" href={url(posters,c)} title={c.title} aria-label={c.title}>
        <svg viewBox="50.25 0 167.5 268" ref={el=>{if(el) tiles.current[i]=el;}} aria-hidden="true"/>
      </a>)}</div>}
      <Transport {...{playing,play,step,seek,label,ruler,duration}} restart={()=>{display(0);play(true);}}/>
    </main>
  </div>;
}
