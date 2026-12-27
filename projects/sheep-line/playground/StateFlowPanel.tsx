import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ArrowRight, Download, Pause, Play, Redo2, RotateCcw, StepBack, StepForward, Undo2 } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { bounded, PREVIEW_FPS } from './animation';
import { advance, begin, cursorInk, departure, edgeInk, loopInk, nextState, period, recipeFor, type Cast, type Cursor, type Edge } from './flowPlayer';
import type { Ink } from './lineFlow';
import { defaultRecipe, direction, styles, tour, transitionClip, type FlowState, type Recipe, type Recipes } from './stateFlow';
import { channels, motionValue } from './idleRig';
import { studies } from './performances';

const names = {idle:{zh:'待机',en:'Idle'},coil:{zh:'卷线',en:'Coil'}};
const icons = { idle:0, glance:102, shake:25, dip:25, frown:17, coil:0 };
const kinds = {gesture:['表情','Gesture'],write:['卷写','Write'],scatter:['拆转','Orbit']};
const frames = (n:number) => `${String(Math.floor(n)).padStart(3,'0')}f`;
function Paths({ ink }: { ink: Ink[] }) {
  return <>{ink.map(s=><path key={s.id} data-render-track={s.id} d={s.d} transform={s.transform}
    className={s.stroke?'idle-stroke':'vector-shape'} strokeWidth={s.stroke} />)}</>;
}
function thumbnail(ink: Ink[]) {
  return <svg aria-hidden="true" viewBox="20 20 228 228" className="study-artboard"><Paths ink={ink}/></svg>;
}

// The art clock publishes one snapshot per paint. Only the SVG and its
// playheads follow every tick; the editor follows changes of shot or beat.
function createPlayhead(initial: Cursor) {
  let current=initial;
  const listeners=new Set<()=>void>();
  return {
    read:()=>current,
    shot:()=>current.edge ?? current.loop.state,
    position:()=>current.edge ? current.elapsed : current.loop.phase,
    subscribe:(notify:()=>void)=>{ listeners.add(notify); return ()=>{listeners.delete(notify);}; },
    seek:(next: Cursor)=>{ current=next; listeners.forEach(notify=>notify()); },
  };
}
type Playhead=ReturnType<typeof createPlayhead>;
function LiveCanvas({head,cast,label}:{head:Playhead;cast:Cast;label:string}) {
  const cursor=useSyncExternalStore(head.subscribe,head.read);
  const {loop,edge,elapsed}=cursor;
  return <svg viewBox="0 0 268 268" className="artboard study-artboard" aria-label={label}
    data-clip={edge?direction(loop.state,edge.to):loop.state} data-preview-frame={edge?elapsed:loop.phase}>
    <circle className="study-disc" cx="132" cy="132" r="122"/><Paths ink={cursorInk(cast,cursor)}/>
  </svg>;
}
function Timeline({head,label,length,inspect,edgeOnly=false}:{head:Playhead;label:string;length:number;inspect:(f:number)=>void;edgeOnly?:boolean}) {
  const frame=useSyncExternalStore(head.subscribe,()=>edgeOnly ? (head.read().edge?Math.round(head.position()):0) : Math.floor(head.position()));
  return <>{!edgeOnly && <output>{frames(frame)} / {length}f</output>}
    <input type="range" aria-label={label} min={0} max={length} value={frame} onChange={e=>inspect(e.target.valueAsNumber)}/></>;
}
function TraceMarker({head,duration}:{head:Playhead;duration:number}) {
  const position=useSyncExternalStore(head.subscribe,head.position);
  return <i style={{left:`${position/duration*100}%`}}/>;
}

type Props = {
  cast: Cast; recipes: Recipes; initial: FlowState; phase: number; zh: boolean; saved: boolean;
  close: () => void; save: (recipes: Recipes) => void; checkpoint: () => void; download: () => void;
  undo?: () => void; redo?: () => void;
};
export function StateFlowPanel({cast,recipes,initial,phase,zh,saved,close,save,checkpoint,download,undo,redo}: Props) {
  const l=(cn:string,en:string)=>zh?cn:en;
  const label=(state:FlowState)=> (state==='idle'||state==='coil'?names[state]:studies[state].name)[zh?'zh':'en'];
  const [head]=useState(()=>createPlayhead({loop:{state:initial,phase},elapsed:0}));
  const setCursor=head.seek;
  const [selected,setSelected]=useState<FlowState>(nextState(initial));
  const [playing,setPlaying]=useState(true);
  const [auto,setAuto]=useState(false);
  const [speed,setSpeed]=useState(1);
  const previous=useRef(0);
  const stats=useRef<HTMLElement>(null);
  useSyncExternalStore<Cursor|Edge|FlowState>(head.subscribe,playing ? head.shot : head.read);
  const cursor=head.read();
  const {loop,edge,last}=cursor, active=loop.state;
  const to=edge?.to ?? (auto || selected===active ? nextState(active) : selected);
  const id=direction(active,to), recipe=edge?.recipe ?? recipeFor(recipes,active,to);
  const {style,duration}=recipe;
  const transition=transitionClip(id);
  const length=edge?duration:period(active);
  // A single cursor owns loop phase, edge time and overshoot. Pause, speed
  // changes and scrubbing never reinterpret the accumulated clock.
  useArtClock({stats,active:playing,paused:!playing,reduced:false,seek:0,initialTime:0,paint:ms=>{
    const delta=(ms-previous.current)*PREVIEW_FPS/1000*speed;
    previous.current=ms;
    if (playing && delta>0) setCursor(advance(head.read(),delta,auto,recipes));
  }});
  const nodes=useMemo(()=>Object.fromEntries(tour.map(state=>[state,thumbnail(loopInk(cast,{state,phase:icons[state]}))])),[cast]);
  const beats=useMemo(()=>{
    if (style==='gesture') {
      const labels=transition.direction==='shake-to-dip' ? ['Fall','Settle','Lift','Blink','Bow'] : ['Catch','Prepare','Accent','Recoil','Land'];
      return transition.phases.map((p,i)=>({t:p.frame/transition.duration,name:l(p.label,labels[i])}));
    }
    const list=style==='scatter' ? ['蓄力','拆开','翻转','重组','落稳'] : active==='coil' ? ['卷动','收笔','折回','睁眼','落稳'] : to==='coil' ? ['压缩','起笔','绕行','卷入','书写'] : ['起笔','成环','卷动','收笔','重组'];
    return list.map((name,i)=>({t:i/4,name:l(name,(style==='scatter'?['Prepare','Split','Orbit','Rejoin','Land']:['Catch','Bend','Coil','Fold','Land'])[i])}));
  },[active,to,style,transition,zh]);
  // Keep the strip steady during a loop. After a trigger it shows that exact
  // take, including any per-direction retiming and the chosen source phase.
  const stripPhase = edge || !playing ? loop.phase : auto ? departure[active] : icons[active];
  const beat=useSyncExternalStore(head.subscribe,()=>head.read().edge
    ? beats.reduce((index,b,i)=>Math.round(b.t*duration)<=head.position()?i:index,-1) : -1);
  const storyboard=useMemo(()=>{
    const shot={source:{state:active,phase:stripPhase},to,recipe};
    return beats.map(({t})=>thumbnail(edgeInk(cast,shot,Math.round(t*duration))));
  },[beats,cast,stripPhase,active,to,style,duration,recipe.strength,recipe.travel,recipe.ease]);
  const traces=useMemo(()=>transition.tracks.map(track=>{
    const height=Math.max(...track.keys.map(k=>Math.abs(k.value)),1);
    const path=Array.from({length:81},(_,i)=>`${i?'L':'M'}${i} ${9-5*recipe.strength*motionValue(track.keys,i*transition.duration/80)/height}`).join(' ');
    return <div key={track.id}><span>{channels[track.id].name[zh?'zh':'en']}</span>
      <svg viewBox="0 0 80 18" preserveAspectRatio="none"><path d="M0 9H80" stroke="#dce1d9"/>
        <path d={path} stroke={track.color} strokeWidth="1.25" fill="none" vectorEffect="non-scaling-stroke"/></svg></div>;
  }),[transition,zh,recipe.strength]);
  const inspect = (frame:number) => {
    setPlaying(false);setAuto(false);setSelected(to);
    const f=bounded(Math.round(frame),0,length);
    setCursor(edge?{...cursor,elapsed:f}:{...cursor,loop:{state:active,phase:f},elapsed:0});
  };
  function start(target:FlowState) {
    if(edge || target===active) return;
    setCursor(begin(head.read().loop,target,recipes));setSelected(target);setPlaying(true);
  }
  function revisit(e:Edge) {
    setCursor({loop:e.source,edge:e,elapsed:0});setSelected(e.to);setAuto(false);setPlaying(true);
  }
  function change(next:Recipe) {
    if (edge && playing) return;
    save({...recipes,[id]:next});
    if (edge) setCursor({...cursor,edge:{...edge,recipe:next},elapsed:cursor.elapsed/duration*next.duration});
  }
  function inspectEdge(f:number) {
    const c=edge?cursor:begin(head.read().loop,to,recipes);
    setAuto(false); setPlaying(false); setSelected(to); setCursor({...c,elapsed:f});
  }
  function leaveEdge() {
    setAuto(false);setPlaying(false);setCursor({loop,elapsed:0});
  }
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if ((e.target as HTMLElement).matches('input,select,textarea,[contenteditable=true]')) return;
      if(e.code==='Space') setPlaying(p=>!p);
      else if(e.code==='ArrowLeft'||e.code==='ArrowRight') inspect(head.position()+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?10:1));
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  const locked=!!edge && playing;
  function slider(key:'duration'|'strength'|'travel',name:string,min:number,max:number,step:number) {
    return <label>{name}<input type="range" min={min} max={max} step={step} value={recipe[key]} aria-label={name}
      disabled={locked} onPointerDown={checkpoint} onKeyDown={e=>{if(!e.repeat)checkpoint();}}
      onChange={e=>change({...recipe,[key]:e.target.valueAsNumber})}/><output>{key==='duration'?`${duration}f`:`${Math.round(recipe[key]*100)}%`}</output></label>;
  }
  const route=`${label(active)} → ${label(to)}`;
  const status=edge ? route : auto ? `${label(active)} · ${departure[active]}f → ${label(to)}` : `${label(active)} · ${l('循环','Loop')}`;
  return <div className="layout study-layout flow-layout">
    <aside className="sidebar study-sidebar flow-sidebar">
      <button className="flow-back" onClick={close}><ArrowLeft/>{l('返回表演编辑','Back to clips')}</button>
      <div className="row"><h1>{l('状态流转','State flow')}</h1><button className="tour-toggle" aria-pressed={auto} onClick={()=>{setAuto(!auto); setSelected(nextState(active)); if(!auto)setPlaying(true);}}>{l('整组连播','Play all')}</button></div>
      <div className="flow-map" aria-label={l('状态关系','States')}>
        {tour.map(state=><button key={state} className="flow-node" data-role={state===active?'active':state===to?'target':''} aria-pressed={state===to}
          disabled={!!edge} aria-label={`${label(state)} ${period(state)}f`} onClick={()=>{setAuto(false);if(state!==active)setSelected(state);}}>
          {nodes[state]}<b>{label(state)}</b><small>{period(state)}f</small>
        </button>)}
      </div>
      <div className="flow-route"><span>{label(active)}</span><ArrowRight/><span>{label(to)}</span></div>
      <button className="flow-primary" disabled={locked} onClick={()=>edge?setPlaying(true):start(to)}><Play/>{edge ? l('继续过渡','Resume transition') : l('播放过渡','Play transition')}</button>
      {edge ? <button className="flow-replay" onClick={leaveEdge}>{l('回到触发帧','Back to trigger')}</button> : <button className="flow-replay" disabled={!last} onClick={()=>last && revisit(last)}><RotateCcw/> {last?`${l('重播','Replay')} ${label(last.source.state)} → ${label(last.to)}`:l('重播上次过渡','Replay last transition')}</button>}
      <section className="flow-design">
        <div className="row"><h2>{l('过渡动效设计','Transition design')}</h2><button className="icon" aria-label={l('重置此方向','Reset this direction')} disabled={locked} onClick={()=>{checkpoint();change(defaultRecipe(active,to));}}><RotateCcw/></button></div>
        <div className="flow-styles">{styles.map(mode=><button key={mode} disabled={locked||((active==='coil'||to==='coil')&&mode!=='write')} aria-pressed={mode===style} onClick={()=>{checkpoint();change({...recipe,...defaultRecipe(active,to,mode),strength:recipe.strength,ease:recipe.ease,travel:recipe.travel});}}>{kinds[mode][zh?0:1]}</button>)}</div>
        {slider('duration',l('过渡时长','Duration'),24,144,1)}
        {slider('strength',l('表情强度','Gesture'),0,1.5,.05)}
        {style!=='gesture' && slider('travel',style==='write'?l('卷写行程','Travel'):l('拆开幅度','Spread'),.25,1.5,.05)}
        <label>{l('基础接入','Blend')}<select disabled={locked} value={recipe.ease} onChange={e=>{checkpoint();change({...recipe,ease:e.target.value as Recipe['ease']});}}><option value="smooth">{l('平滑融合','Ease')}</option><option value="linear">{l('匀速融合','Linear')}</option></select></label>
        <p>{l('仅修改这条方向。点下方的阶段可停帧调整。','Edits apply to this direction. Select a beat to pause.')}</p>
        <details className="flow-traces"><summary>{l('表情附加轨道','Gesture offsets')}</summary>
          <div>{traces}{edge && <TraceMarker head={head} duration={duration}/>}</div>
        </details>
      </section>
      <footer className="study-footer"><div className="row"><small>{saved?l('已保存在本机','Saved locally'):l('未保存','Not saved')}</small><button className="icon" aria-label={l('保存项目 JSON','Save project JSON')} onClick={download}><Download/></button></div></footer>
    </aside>
    <main ref={stats} className="study-main flow-main">
      <header className="meta row"><span>{status}</span><div className="row speeds">{[.25,.5,1,2].map(s=><button key={s} aria-pressed={s===speed} onClick={()=>setSpeed(s)}>{s}×</button>)}
        <button className="icon" disabled={!undo||!!edge} aria-label={l('撤销','Undo')} onClick={undo}><Undo2/></button><button className="icon" disabled={!redo||!!edge} aria-label={l('重做','Redo')} onClick={redo}><Redo2/></button></div></header>
      <LiveCanvas head={head} cast={cast} label={l('矢量动画画布','Vector animation canvas')}/>
      <div className="flow-transport">
        <button aria-label={l('上一帧','Previous frame')} onClick={()=>inspect(head.position()-1)}><StepBack/></button>
        <button aria-label={playing?l('暂停预览','Pause'):l('继续预览','Play')} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button>
        <button aria-label={l('下一帧','Next frame')} onClick={()=>inspect(head.position()+1)}><StepForward/></button>
        <Timeline head={head} length={length} inspect={inspect} label={l('当前时间','Playhead')}/>
      </div>
      <div className="row flow-caption"><b>{route} · {kinds[style][zh?0:1]}</b><small>{duration}f · {(duration/PREVIEW_FPS).toFixed(2)}s</small></div>
      <div className="flow-beats">{beats.map(({t,name},i)=>{
        const f=Math.round(t*duration);
        return <button key={i} aria-pressed={i===beat} onClick={()=>inspectEdge(f)}>{storyboard[i]}{name}<small>{f}f</small></button>;
      })}</div>
      <div className="flow-scrub"><Timeline head={head} length={duration} inspect={inspectEdge} label={l('过渡逐帧','Transition frame')} edgeOnly/></div>
      <div className="study-credit row"><span>BUCK / Notion AI · {l('临摹研究，非原创发布素材','Reconstruction study')}</span><span>{auto?l('整组连播','Play all'):l('空格播放 · ← → 逐帧','Space to play · ← → step')}</span></div>
    </main>
  </div>;
}
