import React from 'react';
import { ArrowLeftRight, Play, RotateCcw } from 'lucide-react';
import type { FlowDirection, FlowEase, FlowState, TransitionClip } from './stateFlow';

type Props = {
  active: FlowState; transitioning: boolean; target: FlowState | null; direction: FlowDirection; clip: TransitionClip;
  progress: number; duration: number; ease: FlowEase; strength: number; playing: boolean;
  setDuration: (value: number) => void; setEase: (value: FlowEase) => void; setStrength: (value: number) => void;
  transition: (target: FlowState) => void; selectDirection: (direction: FlowDirection) => void; toggle: () => void; reset: () => void;
};
const labels: Record<FlowState,string> = { idle:'待机', glance:'侧目' };
const directionLabels: Record<FlowDirection,string> = { 'idle-to-glance':'待机 → 侧目', 'glance-to-idle':'侧目 → 待机' };
function StateFlowPanelView(p: Props) {
  const next = p.active === 'idle' ? 'glance' : 'idle';
  const selectedIsRunning = p.transitioning && p.direction === (p.active === 'idle' ? 'idle-to-glance' : 'glance-to-idle');
  return <section className="state-flow-panel" aria-label="状态机与过渡设计">
    <div className="row"><h2>状态流转</h2><button className="flow-reset" onClick={p.reset}><RotateCcw size={13}/>重置</button></div>
    <p className="edit-hint">状态负责循环停留；连线负责一段独立的过渡表演。</p>
    <div className="flow-map" aria-label="状态关系">
      <button className={`flow-node ${p.active==='idle'?'is-active':''}`} onClick={() => p.selectDirection('idle-to-glance')}><b>待机</b><small>循环 · 120f</small></button>
      <div className="flow-edges">
        <button className={p.direction==='idle-to-glance'?'is-selected':''} onClick={() => p.selectDirection('idle-to-glance')}>进入 · {p.duration}f</button>
        <ArrowLeftRight size={17}/>
        <button className={p.direction==='glance-to-idle'?'is-selected':''} onClick={() => p.selectDirection('glance-to-idle')}>返回 · {p.duration}f</button>
      </div>
      <button className={`flow-node ${p.active==='glance'?'is-active':''}`} onClick={() => p.selectDirection('glance-to-idle')}><b>侧目</b><small>循环 · 170f</small></button>
    </div>
    <div className="flow-state-status">
      <span className="flow-live-dot" data-live={p.playing}/>
      <b>{p.transitioning ? `${labels[p.active]} → ${labels[p.target!]}` : `${labels[p.active]}循环中`}</b>
      <small>{p.transitioning ? `过渡 ${Math.round(p.progress * 100)}%` : '持续采样当前状态'}</small>
    </div>

    <div className="transition-designer">
      <div className="row"><h3>过渡动效设计</h3><span className="flow-clip-name">{p.clip.name}</span></div>
      <div className="transition-direction-tabs" role="tablist" aria-label="过渡方向">
        {(Object.entries(directionLabels) as [FlowDirection,string][]).map(([id,label]) => <button key={id} role="tab" aria-selected={p.direction===id} onClick={() => p.selectDirection(id)}>{label}</button>)}
      </div>
      <div className="transition-ruler">
        {p.clip.phases.map(phase => <div key={phase.frame} style={{left:`${phase.frame / p.clip.duration * 100}%`}}><i/><small>{phase.label}</small></div>)}
        {selectedIsRunning && <em style={{left:`${p.progress * 100}%`}}/>}
      </div>
      <div className="transition-tracks" aria-label="过渡动作轨道">
        {p.clip.tracks.map(track => <div className="transition-track" key={track.id}>
          <span className="transition-track-name"><i style={{background:track.color}}/>{track.name}</span>
          <div className="transition-track-line">{track.keys.map((key, i) => <b key={i} style={{left:`${key.frame / p.clip.duration * 100}%`, bottom:`${18 + Math.min(55, Math.abs(key.value) * .45)}%`}} title={`${key.value}`}/>)}</div>
          <small>{track.keys.length} keys</small>
        </div>)}
      </div>
      <div className="flow-controls">
        <label className="flow-duration">过渡时长 <input type="range" min="24" max="72" step="1" value={p.duration} disabled={p.transitioning} onChange={e=>p.setDuration(e.currentTarget.valueAsNumber)}/><output>{p.duration}f</output></label>
        <label className="flow-ease">基础接入 <select value={p.ease} disabled={p.transitioning} onChange={e=>p.setEase(e.currentTarget.value as FlowEase)}><option value="smooth">平滑融合</option><option value="linear">匀速融合</option></select></label>
        <label className="flow-strength">动作强度 <input type="range" min="0" max="1.5" step=".05" value={p.strength} disabled={p.transitioning} onChange={e=>p.setStrength(e.currentTarget.valueAsNumber)}/><output>{Math.round(p.strength * 100)}%</output></label>
      </div>
    </div>
    <div className="actions"><button className="primary" onClick={()=>p.transition(next)} disabled={p.transitioning}>播放{labels[p.active]} → {labels[next]}</button><button onClick={p.toggle}><Play size={14}/>{p.playing?'暂停':'继续当前状态'}</button></div>
    <p className="flow-note">{p.transitioning?`${labels[p.active]} → ${labels[p.target!]} · 过渡动效进行中`: `当前停留：${labels[p.active]}循环 · 可从任意相位触发过渡`}</p>
  </section>;
}


export const StateFlowPanel = React.memo(StateFlowPanelView, (a, b) =>
  a.active === b.active && a.transitioning === b.transitioning && a.target === b.target &&
  a.direction === b.direction && a.progress === b.progress && a.duration === b.duration &&
  a.ease === b.ease && a.strength === b.strength && a.playing === b.playing && a.clip === b.clip
);
