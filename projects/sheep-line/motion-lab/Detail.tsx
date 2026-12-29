import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Repeat2, RotateCcw, Route, X } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { PREVIEW_FPS } from '../playground/animation';
import { paintInk } from '../playground/ExpressionMachine';
import { inspectionFrame, retime, type Take, type BreakdownStudy } from './studies';
import { Trajectory, traceLabel, useTrajectory } from './Trajectory';
import { Timing } from './Timing';
import { Transport } from './Transport';
import { useLabPainter } from './Guides';
import { l, url, Pose } from './shared';

export function Detail({study,clip,header,versions,settings,onReset}:{
  study:BreakdownStudy;clip:Take;header:React.ReactNode;versions?:React.ReactNode;settings?:React.ReactNode;onReset?:()=>void;
}) {
  const paintPreview=useLabPainter();
  const {duration,poses,group}=clip;
  const edge=group==='transition';
  const line=group==='reference'||group==='original';
  const groups:Take['group'][]=line?['reference','original']:['loop','transition'];
  const headings={loop:l('循环','Loops'),transition:l('过渡','Transitions'),
    reference:l('临摹研究','Reference'),original:l('原创延展','Original'),...study.headings};
  const inSolo=(id?:string)=>!!id && (id===study.isolate?.id || study.isolate?.also?.includes(id));
  const [playing,play]=useState(true), [speed,setSpeed]=useState(1);
  const [interval,setIntervalIndex]=useState<number|null>(null);
  const [isolated,isolate]=useState(false);
  const [amount,setAmount]=useState(0);
  const [bias,setBias]=useState(0), [ghosts,showGhosts]=useState(false);
  const start=interval===null?0:poses[interval].frame;
  const end=interval===null?duration:poses[interval+1].frame;
  const current=useRef(0), last=useRef(0);
  const selected=useRef<HTMLAnchorElement>(null);
  useLayoutEffect(()=>{ selected.current?.scrollIntoView({block:'nearest',inline:'nearest'}); },[]);
  const preview=useRef<SVGSVGElement>(null), before=useRef<SVGSVGElement>(null), after=useRef<SVGSVGElement>(null);
  const ruler=useRef<HTMLInputElement>(null), label=useRef<HTMLOutputElement>(null);
  const head=useRef<HTMLDivElement>(null);
  const [timing,setTiming]=useState<boolean>(()=>!!clip.timing && new URLSearchParams(location.search).get('view')==='timing');
  const [focus,setFocus]=useState<string>();
  const single=!clip.partTiming && clip.timing ? {title:clip.title,tracks:clip.timing,also:undefined}:undefined;
  const lookup=(id:string)=>clip.partTiming?.[id]??single;
  const part=focus?lookup(focus):undefined;
  const [showTrace,setShowTrace]=useState(true);
  const marker=useRef<SVGGElement>(null);
  const path=useTrajectory(study.id,clip,showTrace?focus:undefined,amount,start,end);
  const matches=(id:string)=>!focus||id===focus||!!part?.also?.includes(id);
  useLayoutEffect(()=>{
    if(!focus) return;
    const clear=(e:KeyboardEvent)=>{if(e.key==='Escape') setFocus(undefined);};
    window.addEventListener('keydown',clear);
    return ()=>window.removeEventListener('keydown',clear);
  },[focus]);
  function select(id?:string) {
    if(id && !lookup(id)) return;
    if(id && !timing) switchView(true);
    if(id && !inSolo(id)) isolate(false);
    setFocus(id);
  }
  function switchView(show:boolean) {
    if(!show) setFocus(undefined);
    setTiming(show);
    const target=new URL(location.href);
    if(show) target.searchParams.set('view','timing'); else target.searchParams.delete('view');
    history.replaceState(history.state,'',target);
  }
  const timingHint=study.version==='posters' && clip.partTiming?.n
    ? l('点字母查看位移和旋转。点线条展开全部运笔轨道。','Select a letter to inspect motion and rotation. Select the stroke for all pen tracks.')
    : study.version==='posters'
    ? l('点线条或小点看轨迹。字母固定，不参与运动。','Select the stroke or dot to trace its path. Lettering stays fixed.')
    : study.id==='pollinate'
    ? l('点画布元素或行名查看细节。实心为设键，空心为自动归位。','Select artwork or a row label. Solid: keyed · Hollow: auto settle.')
    : clip.partTiming ? l('点画布元素单独查看。函数和计算结果不标键。','Select a part on canvas. Functions and computed values have no key markers.')
    : l('点击线条看位移轨迹，拖动图表定位。','Select the line for its motion path. Drag the graph to seek.');
  const marks=useRef<HTMLButtonElement[]>([]);
  // The playhead is local to this inspection. Seeking a pose is exact; a
  // rhythm adjustment affects playback only, not the canonical marks.
  const elapsed=useRef(0);
  function display(frame:number) {
    current.current=frame;
    const draw=(f:number)=>{
      const parts=clip.variation?.draw(f,amount) ?? clip.draw(f);
      return isolated?parts.filter(p=>inSolo(p.id)):parts;
    };
    const svg=preview.current!, ink=draw(frame);
    paintPreview(svg,ink,focus?matches:undefined);
    if(path && marker.current) path.paint(marker.current,ink,frame);
    if(clip.partTiming || single) {
      // paintInk reuses paths by index. Rebind identities as parts enter
      // and leave; never retain an SVG node as the selected object.
      const art=svg.firstElementChild?.localName==='g'?svg.firstElementChild:svg;
      ink.forEach(({id},i)=>{
        const path=art.children[i];
        if(!lookup(id)) path.removeAttribute('data-pick');
        else if(path.getAttribute('data-pick')!==id) path.setAttribute('data-pick',id);
        path.classList.toggle('dimmed',!matches(id));
      });
    }
    if(ghosts) {
      const ghost=(f:number)=>draw(f).filter(p=>matches(p.id));
      paintInk(before.current!,ghost(Math.max(0,frame-3)));
      paintInk(after.current!,ghost(Math.min(duration,frame+3)));
    }
    ruler.current!.value=String(Math.floor(frame));
    ruler.current!.style.setProperty('--at',`${frame/duration*100}%`);
    const shown=playing?Math.floor(frame):Number(frame.toFixed(2));
    label.current!.textContent=`${shown} / ${duration}f`;
    if(head.current) {
      head.current.style.left=`${frame/duration*100}%`;
      return;
    }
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
    const f=(by<0?Math.ceil(current.current):Math.floor(current.current))+by;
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
  useLayoutEffect(()=>display(current.current),[amount,paintPreview,isolated,timing,focus,path,clip]);
  useArtClock({active:playing,paused:!playing,reduced:false,seek:0,initialTime:0,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if(!playing || delta<=0) return;
    elapsed.current+=delta;
    display(start+inspectionFrame(elapsed.current,end-start,bias,interval===null && !edge,speed));
  }});
  return <div className="breakdown em" data-edge={edge} data-lines={line} data-group={group} data-study={study.id} data-version={study.version}>
    {header}
    <div className="detail-work">
      <aside>{versions}{groups.filter(g=>study.clips.some(c=>c.group===g)).map(g=><section key={g}>
        <h2>{g==='transition'?<ArrowRight/>:g==='loop'?<Repeat2/>:null}{headings[g]}</h2>
        {study.clips.filter(c=>c.group===g).map(c=><a href={url(study,c)+(timing?'&view=timing':'')} ref={c===clip?selected:undefined} key={c.id} aria-current={c===clip?'page':undefined}>
          <Pose clip={c} frame={c.poses[Math.floor(c.poses.length/2)].frame}/>
          {c.title}<small>{c.duration}f</small>
        </a>)}
      </section>)}</aside>
      <div className="em-preview" data-edge={edge}>
        <div className="em-caption"><h2>{clip.title}</h2><div className="em-speeds">{[.25,.5,1,2].map(s=><button key={s} onClick={()=>setSpeed(s)} aria-pressed={speed===s}>{s}×</button>)}</div></div>
        <div className="em-stage" data-playing={playing} onPointerDown={clip.partTiming||single?e=>{
          // Pick on press: the ink may have moved by the time of release.
          if(e.isPrimary && e.button===0) select((e.target as Element).getAttribute('data-pick')??undefined);
        }:undefined}><div className="em-disc" data-ink={clip.id}>
          {ghosts && <><svg viewBox="0 0 268 268" ref={before} aria-hidden="true"/><svg viewBox="0 0 268 268" ref={after} aria-hidden="true"/></>}
          <svg viewBox="0 0 268 268" ref={preview} role="img" aria-label={clip.title}/>
          {path && <Trajectory path={path} marker={marker}/>}
        </div></div>
        <Transport {...{playing,play,step,seek,label,ruler,duration}} restart={()=>repeat(interval)}/>
      </div>
      <section className="tuning">
        <h2>{l('预览设置','Preview settings')}</h2>
        {settings}
        {study.isolate && <label><input type="checkbox" checked={isolated} onChange={e=>{
          if(e.target.checked && !inSolo(focus)) setFocus(undefined);
          isolate(e.target.checked);
        }}/>{study.isolate.label}</label>}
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
        <button onClick={()=>{onReset?.();setAmount(0);setBias(0);setSpeed(1);showGhosts(false);isolate(false);setFocus(undefined);}}><RotateCcw/>{l('重置预览','Reset preview')}</button>
        <p>{l('仅在此片段预览，不改变整组。','Preview only. The sequence stays unchanged.')}</p>
      </section>
    </div>
    <section className="story">
      <div className="em-caption">
        {clip.timing?<div className="story-switch">
          <button aria-pressed={!timing} onClick={()=>switchView(false)}>{l('关键姿态','Key poses')}</button>
          <button aria-pressed={timing} onClick={()=>switchView(true)}>{l('时间关系','Timing')}</button>
        </div>:<h2>{l('关键姿态','Key poses')}</h2>}
        {part && <button className="part-focus" aria-label={`${l('取消选择','Clear selection')} ${part.title}`}
          onClick={()=>select()}>{part.title}<X/></button>}
        {part && <button className="trace-toggle" aria-pressed={showTrace} aria-label={l('位移轨迹','Motion path')}
          title={l('显示或隐藏位移轨迹','Show or hide motion path')} onClick={()=>setShowTrace(!showTrace)}><Route/><b>{l('位移轨迹','Motion path')}</b></button>}
        <span>{path?traceLabel(path):interval!==null ? `${poses[interval].title} → ${poses[interval+1].title} · ${end-start}f` :
          part ? l('各行独立缩放。点击空白或按 Esc 查看全部。','Rows scaled separately. Click outside the mark or press Esc to see all.') :
          timing ? timingHint :
          l('点姿态定位，点箭头循环两个姿态之间的动作。','Select a pose to seek, or an arrow to loop the interval.')}</span>
        <button aria-pressed={interval===null} onClick={()=>repeat(null)}><Repeat2/>{l('完整片段','Full clip')}</button>
      </div>
      {timing && clip.timing?<Timing tracks={part?.tracks??clip.timing}
        onSelect={part?undefined:select} {...{duration,start,end,seek,head,amount}}/>:
      <div className="poses">{poses.map((p,i)=><React.Fragment key={p.frame}>
        {i>0 && <button className="between" title={`${poses[i-1].title} → ${p.title}`} aria-label={`${l('循环','Loop')} ${poses[i-1].title} → ${p.title}`}
          aria-pressed={interval===i-1} onClick={()=>repeat(i-1)}><ArrowRight/></button>}
        <button className="mark" ref={el=>{if(el)marks.current[i]=el;}} onClick={()=>seek(p.frame)}>
          <Pose clip={clip} frame={p.frame} amount={amount}/><span>{p.title}</span><small>{p.frame}f</small>
        </button>
      </React.Fragment>)}</div>}
    </section>
  </div>;
}
