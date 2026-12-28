import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, Repeat2, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { PREVIEW_FPS } from '../playground/animation';
import { paintInk } from '../playground/ExpressionMachine';
import { inspectionFrame, retime, type Take, type BreakdownStudy } from './studies';
import { useLabPainter } from './Guides';
import { l, url, Pose } from './shared';

export function Detail({study,clip,header}:{study:BreakdownStudy;clip:Take;header:React.ReactNode}) {
  const paintPreview=useLabPainter();
  const {duration,poses,group}=clip;
  const edge=group==='transition';
  const line=group==='reference'||group==='original';
  const groups:Take['group'][]=line?['reference','original']:['loop','transition'];
  const headings={loop:l('循环','Loops'),transition:l('过渡','Transitions'),
    reference:l('临摹研究','Reference'),original:l('原创延展','Original')};
  const [playing,play]=useState(true), [speed,setSpeed]=useState(1);
  const [interval,setIntervalIndex]=useState<number|null>(null);
  const [amount,setAmount]=useState(0);
  const [bias,setBias]=useState(0), [ghosts,showGhosts]=useState(false);
  const start=interval===null?0:poses[interval].frame;
  const end=interval===null?duration:poses[interval+1].frame;
  const current=useRef(0), last=useRef(0);
  const selected=useRef<HTMLAnchorElement>(null);
  useLayoutEffect(()=>{ selected.current?.scrollIntoView({block:'nearest',inline:'nearest'}); },[]);
  const preview=useRef<SVGSVGElement>(null), before=useRef<SVGSVGElement>(null), after=useRef<SVGSVGElement>(null);
  const ruler=useRef<HTMLInputElement>(null), label=useRef<HTMLOutputElement>(null);
  const marks=useRef<HTMLButtonElement[]>([]);
  // The playhead is local to this inspection. Seeking a pose is exact; a
  // rhythm adjustment affects playback only, not the canonical marks.
  const elapsed=useRef(0);
  function display(frame:number) {
    current.current=frame;
    const draw=(f:number)=>clip.variation?.draw(f,amount) ?? clip.draw(f);
    paintPreview(preview.current!,draw(frame));
    if(ghosts) {
      paintInk(before.current!,draw(Math.max(0,frame-3)));
      paintInk(after.current!,draw(Math.min(duration,frame+3)));
    }
    ruler.current!.value=String(Math.floor(frame));
    ruler.current!.style.setProperty('--at',`${frame/duration*100}%`);
    label.current!.textContent=`${Math.floor(frame)} / ${duration}f`;
    poses.forEach((p,i)=>{
      const active=frame>=p.frame && (!poses[i+1] || frame<poses[i+1].frame);
      const mark=marks.current[i];
      if(mark.getAttribute('aria-current')!==String(active)) mark.setAttribute('aria-current',String(active));
    });
  }
  function seek(f:number) {
    play(false);
    if(f<start || f>end) setIntervalIndex(null);
    display(f);
  }
  function repeat(i:number|null) {
    elapsed.current=0; setIntervalIndex(i); display(i===null?0:poses[i].frame); play(true);
  }
  function step(by:number) {
    const f=Math.floor(current.current)+by;
    seek(f<start?end:f>end?start:f);
  }
  useLayoutEffect(()=>{
    // Invert the monotone time map once after scrubbing, so play resumes
    // on the visible pose even with a non-zero timing adjustment.
    let a=0,b=end-start;
    for(let i=0;i<32;i++) {
      const mid=(a+b)/2;
      if(retime(mid,end-start,bias)<current.current-start) a=mid; else b=mid;
    }
    elapsed.current=b;
    display(current.current);
  },[start,end,bias,ghosts,playing,speed]);
  useLayoutEffect(()=>display(current.current),[amount,paintPreview]);
  useArtClock({active:playing,paused:!playing,reduced:false,seek:0,initialTime:0,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if(!playing || delta<=0) return;
    elapsed.current+=delta;
    display(start+inspectionFrame(elapsed.current,end-start,bias,interval===null && !edge,speed));
  }});
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement) return;
      if(e.code==='Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); play(p=>!p); }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight') {e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[start,end,ghosts,amount,paintPreview]);
  return <div className="breakdown em" data-edge={edge} data-lines={line} data-group={group}>
    {header}
    <div className="detail-work">
      <aside>{groups.map(g=><section key={g}>
        <h2>{g==='transition'?<ArrowRight/>:g==='loop'?<Repeat2/>:null}{headings[g]}</h2>
        {study.clips.filter(c=>c.group===g).map(c=><a href={url(study,c)} ref={c===clip?selected:undefined} key={c.id} aria-current={c===clip?'page':undefined}>
          <Pose clip={c} frame={c.poses[Math.floor(c.poses.length/2)].frame}/>
          {c.title}<small>{c.duration}f</small>
        </a>)}
      </section>)}</aside>
      <div className="em-preview" data-edge={edge}>
        <div className="em-caption"><h2>{clip.title}</h2><div className="em-speeds">{[.25,.5,1,2].map(s=><button key={s} onClick={()=>setSpeed(s)} aria-pressed={speed===s}>{s}×</button>)}</div></div>
        <div className="em-stage"><div className="em-disc" data-ink={clip.id}>
          {ghosts && <><svg viewBox="0 0 268 268" ref={before} aria-hidden="true"/><svg viewBox="0 0 268 268" ref={after} aria-hidden="true"/></>}
          <svg viewBox="0 0 268 268" ref={preview} role="img" aria-label={clip.title}/>
        </div></div>
        <div className="em-detail">
          <div className="em-buttons">
            <button className="em-icon" aria-label={l('重播','Restart')} onClick={()=>repeat(interval)}><RotateCcw/></button>
            <button className="em-icon" aria-label={l('上一帧','Previous frame')} onClick={()=>step(-1)}><StepBack/></button>
            <button className="em-icon em-play" aria-label={playing?l('暂停','Pause'):l('播放','Play')} onClick={()=>play(!playing)}>{playing?<Pause/>:<Play/>}</button>
            <button className="em-icon" aria-label={l('下一帧','Next frame')} onClick={()=>step(1)}><StepForward/></button>
            <output ref={label}/>
          </div>
          <input type="range" ref={ruler} aria-label={l('片段逐帧','Clip frame')} min={0} max={duration} onChange={e=>seek(e.target.valueAsNumber)}/>
        </div>
      </div>
      <section className="tuning">
        <h2>{l('预览设置','Preview settings')}</h2>
        <label><input type="checkbox" checked={ghosts} onChange={e=>showGhosts(e.target.checked)}/>{l('前后叠影','Onion skin')}<small>±3f</small></label>
        <div className="timing">
          <label htmlFor="bias">{l('节奏重心','Timing bias')}<output>{bias>0?'+':''}{bias}</output></label>
          <input type="range" min={-100} max={100} id="bias" value={bias} onChange={e=>setBias(e.target.valueAsNumber)}/>
          <div><small>{l('先慢后快','Slow start')}</small><small>{l('先快后慢','Fast start')}</small></div>
        </div>
        {clip.variation && <div className="timing">
          <label htmlFor="amount">{clip.variation.label}<output>{amount>0?'+':''}{amount}</output></label>
          <input type="range" min={-100} max={100} id="amount" value={amount} onChange={e=>setAmount(e.target.valueAsNumber)}/>
        </div>}
        <button onClick={()=>{setAmount(0);setBias(0);setSpeed(1);showGhosts(false);}}><RotateCcw/>{l('重置预览','Reset preview')}</button>
        <p>{l('仅在此片段预览，不改变整组。','Preview only. The sequence stays unchanged.')}</p>
      </section>
    </div>
    <section className="story">
      <div className="em-caption"><h2>{l('关键姿态','Key poses')}</h2>
        <span>{interval===null?l('点姿态定位，点箭头循环两个姿态之间的动作。','Select a pose to seek, or an arrow to loop the interval.'):
          `${poses[interval].title} → ${poses[interval+1].title} · ${end-start}f`}</span>
        <button aria-pressed={interval===null} onClick={()=>repeat(null)}><Repeat2/>{l('完整片段','Full clip')}</button>
      </div>
      <div className="poses">{poses.map((p,i)=><React.Fragment key={p.frame}>
        {i>0 && <button className="between" title={`${poses[i-1].title} → ${p.title}`} aria-label={`${l('循环','Loop')} ${poses[i-1].title} → ${p.title}`}
          aria-pressed={interval===i-1} onClick={()=>repeat(i-1)}><ArrowRight/></button>}
        <button className="mark" ref={el=>{if(el)marks.current[i]=el;}} onClick={()=>seek(p.frame)}>
          <Pose clip={clip} frame={p.frame} amount={amount}/><span>{p.title}</span><small>{p.frame}f</small>
        </button>
      </React.Fragment>)}</div>
    </section>
  </div>;
}
