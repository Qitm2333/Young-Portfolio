import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Archive, ArrowRight, ChevronDown, GitFork, Pause, Play, Repeat2, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { cycle, PREVIEW_FPS } from './animation';
import * as lower from './machinePlayback';
import { initialHead, type Head, type Shot as Segment, type createTransport } from './machineTransport';
import type { Ink } from './lineFlow';

const zh=new URLSearchParams(location.search).get('lang')!=='en';
const l=(cn:string,en:string)=>zh?cn:en;
const names={idle:l('常规','Idle'),brow:l('皱眉','Frown'),orbit:l('零件旋转','Orbit'),shake:l('摇头','Shake')};
const links={idle:l('下压 · 挑眉','Dip & lift'),brow:l('拆散','Release'),orbit:l('重组 · 回弹','Reassemble'),shake:l('回正','Settle')};
const seconds=(n:number)=>`${(n/PREVIEW_FPS).toFixed(2)}s`;
const frame=(n:number)=>String(Math.floor(n+1e-7)).padStart(3,'0')+'f';
// React owns the SVG roots; the art clock owns their paths. Reuse slots in
// paint order, including the 5 ↔ 6 part change during release and reassembly.
export function paintInk(svg:SVGSVGElement|SVGGElement, ink:Ink[]) {
  while (svg.childElementCount>ink.length) svg.lastElementChild!.remove();
  for (const [i,part] of ink.entries()) {
    let path=svg.children[i];
    if (!path) {
      path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('stroke-linecap','round');
      svg.appendChild(path);
    }
    if (path.getAttribute('d')!==part.d) path.setAttribute('d',part.d);
    if (path.getAttribute('transform')!==part.transform) path.setAttribute('transform',part.transform);
    if (part.color) path.setAttribute('color',part.color);
    else if(path.hasAttribute('color')) path.removeAttribute('color');
    const width=String(part.stroke ?? 0);
    if (path.getAttribute('stroke-width')!==width) {
      path.setAttribute('stroke-width',width);
      path.setAttribute('stroke',part.stroke?'currentColor':'none');
      path.setAttribute('fill',part.stroke?'none':'currentColor');
    }
  }
}
function Library() {
  const lang=zh?'zh':'en';
  return <details className="em-library" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false;}}
    onKeyDown={e=>{if(e.key==='Escape') e.currentTarget.open=false;}}>
    <summary><Archive/>{l('历史研究','Previous studies')}<ChevronDown/></summary>
    <div>
      <a href={`?lang=${lang}&study=idle&preview=loop&view=single`}>{l('表情研究','Expression studies')}<small>05</small></a>
      <a href={`?lang=${lang}&study=idle&preview=loop&view=single&flow=1`}>{l('旧版状态流转','Previous flow')}<small>06</small></a>
      <a href={`?lang=${lang}&study=reference`}>{l('右上符号与卷线','Upper symbol & coil')}</a>
      <a href={`?lang=${lang}&study=line`}>{l('单线练习','Line practice')}</a>
    </div>
  </details>;
}
export function ExpressionMachine() {
  return <MachinePlayer {...lower} transport={lower} names={names} links={links}/>;
}

type Study<S extends string> = {
  states:readonly S[]; shots:Segment<S>[]; periods:Record<S,number>;
  names:Record<S,string>; links:Record<S,string>;
  transport:ReturnType<typeof createTransport<S>>;
  shotDrawing:(shot:Segment<S>,frame:number,pickup?:number)=>Ink[];
  upper?:boolean;
  header?:(shot:Segment<S>)=>React.ReactNode;
  edgePreview?:(shot:Segment<S>)=>React.ReactNode;
  sequenceLabel?:(shot:Segment<S>)=>string;
  graphHint?:string;
  paintPreview?:typeof paintInk;
};
export function MachinePlayer<State extends string>({states,shots,periods,names,links,transport,shotDrawing,upper,header,edgePreview,sequenceLabel,graphHint,paintPreview=paintInk}:Study<State>) {
  type Shot=Segment<State>;
  const {advanceHead,audition,current,seekLocal,setSolo,locate,previewPhase,totalFrames}=transport;
  const title=({from,to}:Shot)=>to ? `${names[from]} → ${names[to]}` : names[from];
  const heading=l('表情状态机','Expression machine')+(upper?' 2':'');
  const head=useRef(initialHead);
  const [{shot,solo},select]=useState({shot:shots[0],solo:false});
  const [playing,play]=useState(true);
  const [speed,setSpeed]=useState(1);
  const last=useRef(0), lastThumbnail=useRef(-Infinity), stats=useRef<HTMLDivElement>(null);
  const preview=useRef<SVGSVGElement>(null);
  const thumbnails=useRef<SVGSVGElement[]>([]), bars=useRef<HTMLElement[]>([]);
  const dots=useRef<HTMLElement[]>([]), playhead=useRef<HTMLElement>(null);
  const clip=useRef<HTMLInputElement>(null), sequence=useRef<HTMLInputElement>(null);
  const counter=useRef<HTMLOutputElement>(null), elapsed=useRef<HTMLSpanElement>(null);

  // Playback, seeking and outgoing transitions all read the same fractional
  // position. Only a new segment or mode needs a React tree update.
  function display(next:Head, now=performance.now()) {
    const previous=current(head.current);
    const {shot:s,local,length}=current(next);
    const segmentChanged=previous.shot!==s;
    if (segmentChanged || head.current.solo!==next.solo) select({shot:s,solo:next.solo});
    head.current=next;
    const art=shotDrawing(s,local,next.pickup);
    paintPreview(preview.current!,art);
    states.forEach((id,i)=>{
      const node=shots[2*i], phase=previewPhase(next,node);
      // Keep the selected loop frame-accurate; the small off-stage loops
      // only need 20 Hz. This avoids four extra path builds on most RAFs.
      if (s===node || segmentChanged || now-lastThumbnail.current>=50)
        paintInk(thumbnails.current[i],s===node?art:shotDrawing(node,phase));
      bars.current[i].style.transform=`scaleX(${phase/periods[id]})`;
    });
    if (segmentChanged || now-lastThumbnail.current>=50) lastThumbnail.current=now;
    const progress=`${local/length*100}%`;
    if (s.to) {
      const i=states.indexOf(s.from);
      dots.current[i].style[!upper && i%2?'top':'left']=progress;
    }
    const detail=clip.current!, ruler=sequence.current!;
    if (detail.max!==String(length-1)) detail.max=String(length-1);
    detail.value=String(Math.floor(local+1e-7));
    detail.style.setProperty('--at',progress);
    ruler.value=String(Math.floor(next.time));
    ruler.setAttribute('aria-valuetext',`${title(s)} ${frame(local)}`);
    playhead.current!.style.left=`${next.time/totalFrames*100}%`;
    const count=`${frame(local)} / ${frame(length)}`;
    if (counter.current!.textContent!==count) counter.current!.textContent=count;
    const time=seconds(next.solo?local:next.time);
    if (elapsed.current!.textContent!==time) elapsed.current!.textContent=time;
  }
  useLayoutEffect(()=>display(head.current),[paintPreview]);
  useArtClock({active:playing,paused:!playing,reduced:false,initialTime:0,seek:0,stats,paint:ms=>{
    const delta=(ms-last.current)*PREVIEW_FPS*speed/1000;
    last.current=ms;
    if (playing && delta>0) display(advanceHead(head.current,delta),ms);
  }});
  function step(by:number) {
    play(false);
    const h=head.current;
    const {shot:s,local:f}=current(h);
    if (h.solo && !s.to) return display(seekLocal(h,Math.floor(f+1e-7)+by));
    if (h.solo && s.to && by<0 && f<1) {
      const source=locate(s.start-1).shot;
      return display(seekLocal({...initialHead,solo:true,time:source.start},Math.floor(h.pickup ?? source.length)-1));
    }
    const time=cycle(Math.floor(h.time)+by,totalFrames);
    display({...h,time,pickup:locate(time).shot===s?h.pickup:undefined});
  }
  function restart() {
    const h=head.current;
    display(h.solo?{...h,time:current(h).shot.start}:initialHead);
    play(true);
  }
  useEffect(()=>{
    document.documentElement.lang=zh?'zh-CN':'en';
    if (!header) document.title=l('羊线 · ','Sheep Line · ')+heading;
    const key=(e:KeyboardEvent)=>{
      if(e.altKey || e.metaKey || e.ctrlKey || (e.target instanceof HTMLElement && e.target.closest('summary'))) return;
      if(e.code==='Space') {
        e.preventDefault(); play(p=>!p);
      } else if(!(e.target instanceof HTMLInputElement) && (e.key==='ArrowLeft'||e.key==='ArrowRight')) {
        e.preventDefault(); step(e.key==='ArrowLeft'?-1:1);
      }
    };
    window.addEventListener('keydown',key); return ()=>window.removeEventListener('keydown',key);
  },[paintPreview]);
  function choose(s:Shot) {display(audition(head.current,s));play(true);}
  function mode(solo:boolean) {display(setSolo(head.current,solo));play(true);}
  const icon=(label:string,onClick:()=>void,child:React.ReactNode,kind='')=><button className={`em-icon ${kind}`} onClick={onClick} aria-label={label} title={label}>{child}</button>;
  function node(id:State,i:number) {
    const s=shots[2*i],active=shot===s;
    return <button key={id} className={`em-node em-${id}`} aria-pressed={active} data-source={shot.to && shot.from===id} data-target={shot.to===id}
      aria-label={`${l('循环','Loop')} ${names[id]}`} onClick={()=>choose(s)}>
      <span className="em-index">0{i+1}</span><Repeat2/>
      <svg ref={el=>{if(el) thumbnails.current[i]=el;}} viewBox="0 0 268 268" aria-hidden="true"/>
      <span className="em-name">{names[id]}<small>{seconds(periods[id])}</small></span>
      <i ref={el=>{if(el) bars.current[i]=el;}}/>
    </button>;
  }
  function link(id:State,i:number) {
    const s=shots[2*i+1], active=shot===s;
    return <React.Fragment key={`link-${id}`}><button className={`em-edge em-edge-${i}`} aria-label={`${l('播放过渡','Play link')} ${title(s)}`}
      aria-pressed={active} onClick={()=>choose(s)} title={`${title(s)} · ${links[id]}`}>
      <span className="em-wire"><i hidden={!active} ref={el=>{if(el) dots.current[i]=el;}}/></span><b>{links[id]}<small>{s.length}f</small></b>
    </button>{edgePreview && <div className={`em-edge-${i} em-key`}>{edgePreview(s)}</div>}</React.Fragment>;
  }
  return <div className={upper?'em em2':'em'} ref={stats}>
    {header ? header(shot) : <div className="em-top"><div><GitFork/><span>{l('动作研究','Motion study')}</span><em>/</em><h1>{heading}</h1></div>
      <div className="em-top-actions"><a href={`?lang=${zh?'zh':'en'}&study=${upper?'machine':'machine2'}`}>{upper?l('左下状态机','Lower machine'):l('右上状态机 2','Upper machine 2')} →</a><Library/></div>
    </div>}
    <div className="em-work">
      <div className="em-map">
        <div className="em-caption"><h2>{l('状态关系','State graph')}</h2><small>{l(`${states.length} 个循环 · ${states.length} 条过渡`,`${states.length} loops · ${states.length} links`)}</small></div>
        <div className="em-network" role="group" aria-label={l('状态图','Graph')}>{states.map(node)}{states.map(link)}</div>
        <p>{graphHint ?? l('点节点单独循环，点箭头播放过渡并停留在目标循环。','Select a node to loop it, or an arrow to transition into its destination loop.')}</p>
      </div>
      <div className="em-preview" data-edge={!!shot.to}>
        <div className="em-caption"><h2>{l('实时预览','Live preview')}</h2><div className="em-speeds">{[.25,.5,1,2].map(s=><button key={s} onClick={()=>setSpeed(s)} aria-pressed={speed===s}>{s}×</button>)}</div></div>
        <div className="em-stage"><div className="em-disc"><svg ref={preview} viewBox="0 0 268 268" role="img" aria-label={l('表情预览','Expression preview')}/></div></div>
        <div className="em-detail"><div className="em-readout"><span>{shot.to?<ArrowRight/>:<Repeat2/>}{shot.to?l('过渡','Link'):l('循环','Loop')}</span>
          <strong>{title(shot)}</strong>{shot.to && <small>{links[shot.from]}</small>}<output ref={counter}/></div>
          <input type="range" min={0} ref={clip} aria-label={l('当前段逐帧','Current clip frame')}
            onChange={e=>{play(false);display(seekLocal(head.current,e.target.valueAsNumber));}}/>
        </div>
      </div>
    </div>
    <div className="em-bottom">
      <div className="em-controls">
        <div className="em-buttons">
          {icon(l('从头播放','Restart'),restart,<RotateCcw/>)}
          {icon(l('上一帧','Previous frame'),()=>step(-1),<StepBack/>)}
          {icon(playing?l('暂停','Pause'):l('播放','Play'),()=>play(!playing),playing?<Pause/>:<Play/>,'em-play')}
          {icon(l('下一帧','Next frame'),()=>step(1),<StepForward/>)}
          <output><span ref={elapsed}/> <em>/</em> {seconds(solo?(shot.to?shot.length:periods[shot.from]):totalFrames)}</output>
        </div>
        <div className="em-switch"><button aria-pressed={!solo} onClick={()=>mode(false)}>{l('整组连播','Sequence')}</button>
          <button aria-pressed={solo} onClick={()=>mode(true)}>{l('单独循环','Solo loop')}</button></div>
      </div>
      <div className="em-sequence">
        {shots.map((s,i)=><span key={s.start} style={{flex:s.length}} data-edge={!!s.to} data-active={s===shot}>
          {s.to?<><ArrowRight/>{sequenceLabel && <b>{sequenceLabel(s)}</b>}</>:<><Repeat2/><b>{s.from==='orbit'?l('旋转','Orbit'):names[s.from]}</b><small>0{i/2+1}</small></>}</span>)}
        <i ref={playhead}/>
        <input type="range" aria-label={l('整组时间轴','Sequence playhead')} min={0} max={totalFrames-1} ref={sequence}
          onChange={e=>{play(false);display({...initialHead,time:e.target.valueAsNumber});}}/>
      </div>
      <div className="em-credit"><small>BUCK / Notion AI · {upper?l('右上符号临摹研究','Upper symbol study'):l('左下符号临摹研究','Lower symbol study')}</small><small>{l('空格 播放 / 暂停　← → 逐帧','Space Play / Pause　← → Step')}　·　60 fps</small></div>
    </div>
  </div>;
}
