import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { bounded } from './animation';
import { channels, progress, type Channel, type MotionKey } from './idleRig';
import { seeds, type Timing } from './idleTiming';

type Props = {
  lang: 'en' | 'zh'; channel: Channel; keys: MotionKey[]; index: number;
  frame: number; playing: boolean; checkpoint: () => void;
  seek: (frame: number) => void; select: (index: number) => void; change: (curve?: Timing) => void;
};
const left = 48, top = 26, width = 318, height = 177, speedBase = 290;
const X = (u: number) => left + width * u;
const samples = Array.from({ length: 129 }, (_, i) => i / 128);
const ticks = [0, .25, .5, .75, 1];
const fmt = (n: number) => String(+n.toFixed(2));

export function IdleCurveEditor({ lang, channel, keys, index, frame, playing, checkpoint, seek, select, change }: Props) {
  const zh = lang === 'zh', a = keys[index], b = keys[index+1];
  const span = b.frame - a.frame, delta = b.value - a.value;
  const curve = a.curve ?? seeds[a.ease];
  const held = !a.curve && a.ease === 'hold';
  const flat = delta === 0;
  const Y = (v: number) => top + height * (flat ? .5 : delta > 0 ? 1 - v : v);
  const drag = useRef<{ handle: number; moved: boolean; offsetX: number; offsetY: number } | null>(null);
  const typing = useRef(false);
  const u = (frame - a.frame) / span;
  const current = u >= 0 && u <= 1;
  const values = useMemo(() => samples.map(t => progress(a, t)), [a]);
  const line = held ? `M${left} ${Y(0)}H${X(1)}V${Y(1)}` : values.map((v, i) => `${i ? 'L' : 'M'}${X(samples[i])} ${Y(v)}`).join('');
  // Equal time bins show speed in track units/frame, not the Bézier parameter.
  const speeds = values.slice(1).map((v, i) => held ? 0 : Math.abs((v - values[i]) * delta * 128 / span));
  const peak = Math.max(...speeds);
  const speedLine = speeds.map((v, i) => `${i ? 'L' : 'M'}${X((i+.5)/128)} ${speedBase-40*v/(peak || 1)}`).join('');
  function pointer(e: React.PointerEvent<SVGSVGElement>) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
  }
  function down(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || !e.isPrimary || playing) return;
    const hit = (e.target as SVGElement).dataset.control;
    const handle = hit === undefined ? -1 : Number(hit);
    const p = pointer(e);
    drag.current = { handle, moved: false, offsetX: handle < 0 ? 0 : p.x-X(curve[handle]), offsetY: handle < 0 ? 0 : p.y-Y(curve[handle+1]) };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (handle === -1) move(e);
  }
  function move(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || playing || !e.isPrimary) return;
    const p = pointer(e);
    if (d.handle === -1) { seek(a.frame + bounded((p.x-left)/width, 0, 1) * span); return; }
    const next: Timing = [...curve];
    const y = bounded((p.y-d.offsetY-top)/height, 0, 1);
    next[d.handle] = bounded((p.x-d.offsetX-left)/width, 0, 1);
    next[d.handle+1] = delta > 0 ? 1-y : y;
    if (!d.moved) {
      if (Math.hypot(next[d.handle]-curve[d.handle], next[d.handle+1]-curve[d.handle+1]) < .001) return;
      checkpoint(); d.moved = true;
      if (u <= 0 || u >= 1) seek(a.frame + span / 2);
    }
    change(next);
  }
  function grip(i: 0 | 2) {
    const x = X(curve[i]), y = Y(curve[i+1]);
    return <g key={i} className="timing-handle">
      <line x1={X(i/2)} y1={Y(i/2)} x2={x} y2={y} />
      <circle cx={x} cy={y} r="4.6" />
      <circle data-control={i} className="hit" cx={x} cy={y} r="12" />
    </g>;
  }
  function coordinate(value: number, i: number) {
    const label = ['X1','Y1','X2','Y2'][i];
    return <label key={label} title={label}>{label}<input type="number" aria-label={label} min="0" max="1" step="0.001"
      disabled={playing} value={+value.toFixed(3)} onBlur={() => { typing.current = false; }}
      onFocus={e => e.currentTarget.select()} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onChange={event => {
        const n = event.target.valueAsNumber;
        if (!Number.isFinite(n)) return;
        if (!typing.current) { checkpoint(); typing.current = true; }
        const next: Timing = [...curve]; next[i] = bounded(n, 0, 1);
        if (u <= 0 || u >= 1) seek(a.frame + span / 2);
        change(next);
      }} /></label>;
  }
  const name = channels[channel];
  return <div className="curve-pane">
    <div className="row curve-heading">
      <strong>{name.name[lang]} · {zh ? '数值曲线' : 'Value'}</strong>
      <div className="row"><button aria-label={zh ? '上一段' : 'Previous segment'} disabled={!index || playing} onClick={() => select(index-1)}><ChevronLeft /></button>
        <span>{a.frame}f → {b.frame}f</span>
        <button aria-label={zh ? '下一段' : 'Next segment'} disabled={index === keys.length-2 || playing} onClick={() => select(index+1)}><ChevronRight /></button></div>
    </div>
    <svg viewBox="0 0 400 320" aria-label={zh ? '时间曲线编辑器' : 'Timing curve editor'} data-segment={a.frame}
      onPointerDown={down} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
      {ticks.map(t => <g key={t}>
        <line className="grid-line" x1={X(t)} y1={top} x2={X(t)} y2={top+height} />
        <line className="grid-line" x1={left} y1={top+t*height} x2={X(1)} y2={top+t*height} />
        {(!flat || t === .5) && <text x={left-8} y={Y(t)+3} textAnchor="end">{fmt(a.value+t*delta)}{name.unit}</text>}
        {Number.isInteger(span*t) && <text x={X(t)} y={top+height+17} textAnchor="middle">{a.frame+span*t}f</text>}
      </g>)}
      <line className="ref-slope" x1={left} x2={X(1)} y1={Y(0)} y2={Y(1)} />
      <path className="value-line" d={line} />
      {[0,1].map(t => <rect key={t} x={X(t)-3} y={Y(t)-3} width="6" height="6" rx="1" />)}
      <text x={left} y="244">{zh ? '速率' : 'Speed'}</text>
      <text x={X(1)} y="244" textAnchor="end">{held && !flat ? (zh ? '跳变' : 'Step') : `${zh ? '峰值' : 'Peak'} ${fmt(peak)}${name.unit}/f`}</text>
      <line className="grid-line" x1={left} y1={speedBase} x2={X(1)} y2={speedBase} />
      <path className="speed-area" d={`${speedLine}L${X(1)} ${speedBase}H${left}Z`} />
      <path className="speed-line" d={speedLine} />
      {current && <g className="curve-time"><line x1={X(u)} x2={X(u)} y1={top-5} y2={speedBase} />
        <circle cx={X(u)} cy={Y(progress(a,u))} r="4.2" /></g>}
      {!flat && !held && [grip(0),grip(2)]}
    </svg>
    <div className="row curve-caption">
      {flat ? (zh ? '两端等值 · 静止' : 'Equal values · still') : held ? (zh ? '保持 · 切换插值后可编辑' : 'Hold · switch interpolation') :
        <div className="curve-fields">{curve.map(coordinate)}</div>}
      {a.curve && <button className="row" aria-label={zh ? '还原曲线' : 'Restore curve'} disabled={playing} onClick={() => {checkpoint(); change();}}><RotateCcw /><span>{zh ? '还原曲线' : 'Restore'}</span></button>}
    </div>
  </div>;
}
