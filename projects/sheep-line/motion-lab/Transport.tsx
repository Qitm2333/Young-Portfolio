import React, { useEffect } from 'react';
import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { l } from './shared';

export function Transport({playing,play,step,seek,label,ruler,duration,restart}:{
  playing:boolean; play:(value:boolean)=>void; step:(delta:number)=>void; seek:(frame:number)=>void;
  label:React.RefObject<HTMLOutputElement|null>; ruler:React.RefObject<HTMLInputElement|null>;
  duration:number; restart:()=>void;
}) {
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement) return;
      if(e.code==='Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); play(!playing); }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight') {e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[playing,play,step]);
  return <div className="em-detail">
    <div className="em-buttons">
      <button className="em-icon" aria-label={l('重播','Restart')} onClick={restart}><RotateCcw/></button>
      <button className="em-icon" aria-label={l('上一帧','Previous frame')} onClick={()=>step(-1)}><StepBack/></button>
      <button className="em-icon em-play" aria-label={playing?l('暂停','Pause'):l('播放','Play')} onClick={()=>play(!playing)}>{playing?<Pause/>:<Play/>}</button>
      <button className="em-icon" aria-label={l('下一帧','Next frame')} onClick={()=>step(1)}><StepForward/></button>
      <output ref={label}/>
    </div>
    <input type="range" ref={ruler} aria-label={l('片段逐帧','Clip frame')} min={0} max={duration} onChange={e=>seek(e.target.valueAsNumber)}/>
  </div>;
}
