import React, { useMemo } from 'react';
import type { TimingTrack } from './studies';
import { l } from './shared';

// Sample the actual function for the stroke. Only the authored times (and
// generated settling keys, shown hollow) get markers. Scale rows separately.
function plot(track:TimingTrack) {
  const {frames,value}=track;
  const [first,last]=track.range??[frames[0],frames.at(-1)!];
  const count=Math.ceil((last-first)*2);
  const samples=Array.from({length:count+1},(_,i)=>value(first+(last-first)*i/count));
  const lo=Math.min(...samples), span=Math.max(...samples)-lo;
  const y=(v:number)=>span?82-64*(v-lo)/span:50;
  return {path:samples.map((v,i)=>`${i?'L':'M'}${i},${y(v)}`).join(''),count,
    first,last,heights:frames.map(f=>y(value(f)))};
}

export function Timing({tracks,duration,start,end,seek,head,onSelect}:{
  tracks:TimingTrack[];duration:number;start:number;end:number;seek:(frame:number)=>void;
  onSelect?:(id:string)=>void;
  head:React.RefObject<HTMLDivElement|null>;
}) {
  const plots=useMemo(()=>tracks.map(plot),[tracks]);
  const at=(f:number)=>`${f/duration*100}%`;
  function scrub(event:React.PointerEvent<HTMLDivElement>) {
    const {left,width}=event.currentTarget.getBoundingClientRect();
    const f=Math.round((event.clientX-left)/width*duration);
    seek(Math.min(duration,Math.max(0,f)));
  }
  return <div className="lab-timing" style={{'--rows':tracks.length} as React.CSSProperties}>
    <div className="track-names">
      <small>{l('动作','Motion')}<span>{l('键','Keys')}</span></small>
      {tracks.map(t=><div key={t.title}>
        {onSelect&&t.part?<button onClick={()=>onSelect(t.part!)}>{t.title}</button>:t.title}
        <small>{t.frames.length||l('函数','Fn')}</small>
      </div>)}
    </div>
    <div className="track-plot" onPointerDown={e=>{
      if(e.button!==0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const key=(e.target as Element).closest<HTMLElement>('[data-key-frame]');
      if(key) seek(Number(key.dataset.keyFrame)); else scrub(e);
    }} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e);}}>
      <div className="track-ruler">
        {Array.from({length:Math.ceil((duration-22)/30)},(_,i)=><small key={i} style={{left:at(i*30)}}>{i*30}</small>)}
        <small style={{right:0}}>{duration}f</small>
      </div>
      {tracks.map(({title,frames,autoEnd},i)=>{
        const {first,last,heights,path,count}=plots[i];
        return <div className="track-row" key={title} data-letter={autoEnd}>
          <svg style={{left:at(first),width:at(last-first)}} viewBox={`0 0 ${count} 100`} preserveAspectRatio="none" aria-hidden="true">
            <path d={path} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>
          </svg>
          {frames.map((f,j)=><i key={f} data-key-frame={f} data-auto={autoEnd&&j===frames.length-1}
            title={`${title} · ${f}f`} style={{left:at(f),top:`${heights[j]}%`}}/>)}
        </div>;
      })}
      {(start>0||end<duration)&&<div className="track-loop" style={{left:at(start),width:at(end-start)}}/>}
      <div className="track-head" ref={head}/>
    </div>
  </div>;
}
