import React from 'react';
import { ArrowLeftRight, Play, RotateCcw } from 'lucide-react';
import type { FlowEase, FlowState } from './stateFlow';

type Props = {
  active: FlowState; transitioning: boolean; target: FlowState | null; progress: number;
  duration: number; ease: FlowEase; playing: boolean;
  setDuration: (value: number) => void; setEase: (value: FlowEase) => void;
  transition: (target: FlowState) => void; toggle: () => void; reset: () => void;
};
const labels: Record<FlowState,string> = { idle:'待机', glance:'侧目' };
export function StateFlowPanel(p: Props) {
  const next = p.active === 'idle' ? 'glance' : 'idle';
  return <section className="state-flow-panel" aria-label="状态串联试验">
    <div className="row"><h2>状态串联 · 试验</h2><button className="flow-reset" onClick={p.reset}><RotateCcw size={13}/>重置</button></div>
    <p className="edit-hint">循环表演作为停留状态；触发后先过渡，再持续播放目标循环。</p>
    <div className="flow-map" aria-label="状态关系">
      <div className={`flow-node ${p.active==='idle'?'is-active':''}`}><b>待机</b><small>循环</small></div>
      <div className="flow-edges"><span className={p.transitioning&&p.target==='glance'?'is-running':''}>进入 · {p.duration}f</span><ArrowLeftRight size={17}/><span className={p.transitioning&&p.target==='idle'?'is-running':''}>返回 · {p.duration}f</span></div>
      <div className={`flow-node ${p.active==='glance'?'is-active':''}`}><b>侧目</b><small>循环</small></div>
    </div>
    {p.transitioning && <div className="flow-progress" aria-label={`过渡 ${Math.round(p.progress*100)}%`}><i style={{transform:`scaleX(${p.progress})`}}/></div>}
    <div className="flow-controls">
      <label className="flow-duration">过渡时长 <input type="range" min="8" max="60" step="1" value={p.duration} disabled={p.transitioning} onChange={e=>p.setDuration(e.currentTarget.valueAsNumber)}/><output>{p.duration}f</output></label>
      <label className="flow-ease">过渡节奏 <select value={p.ease} disabled={p.transitioning} onChange={e=>p.setEase(e.currentTarget.value as FlowEase)}><option value="smooth">缓入缓出</option><option value="linear">匀速</option></select></label>
    </div>
    <div className="actions"><button className="primary" onClick={()=>p.transition(next)} disabled={p.transitioning}>过渡到{labels[next]}</button><button onClick={p.toggle}><Play size={14}/>{p.playing?'暂停':'继续当前状态'}</button></div>
    <p className="flow-note">{p.transitioning?`${labels[p.active]} → ${labels[p.target!]} · ${Math.round(p.progress*100)}%`: `当前停留：${labels[p.active]}循环`}</p>
  </section>;
}
