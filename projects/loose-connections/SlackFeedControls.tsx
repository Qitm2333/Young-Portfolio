import React, { useEffect, useState } from 'react';
import { FORMATS, type Format } from './score';
import { DEFAULT_SLACK_FEED, slackCycleDuration, slackFraming, type SlackFeedSettings } from './strands/SlackFeedSimulation';
import type { SlackLabResult } from './strands/SlackFeedLab.worker';

export const feedControls = [
  { key: 'bending', zh: '弯曲刚度', en: 'Bending stiffness', min: .05, max: 12, step: .05, help: ['抵抗弯曲的力度；与线密度共同决定响应。', 'Resistance to bending; interacts with linear density.'] },
  { key: 'density', zh: '线密度', en: 'Linear density', min: .2, max: 5, step: .1, help: ['单位长度的质量，控制惯性。', 'Mass per unit length, governing inertia.'] },
  { key: 'bendDamping', zh: '弯曲内耗', en: 'Bending dissipation', min: 0, max: 20, step: .5, help: ['消减相邻绳段的弯曲运动。', 'Dissipates relative bending motion.'] },
  { key: 'airDrag', zh: '空气阻力', en: 'Air drag', min: 0, max: 5, step: .1, help: ['整体运动的衰减，与弯曲内耗独立。', 'Damps overall motion independently of bending.'] },
  { key: 'friction', zh: '接触摩擦', en: 'Contact friction', min: 0, max: 1, step: .02, help: ['仅在绳段接触时阻碍切向滑移。', 'Resists tangential sliding only at contact.'] },
  { key: 'surplus', zh: '送入余量', en: 'Extra material', min: .3, max: 4, step: .1, help: ['额外送入的长度，以画面高度为单位。', 'Additional length, measured in canvas heights.'] },
  { key: 'span', zh: '夹持跨度', en: 'Clamp span', min: .4, max: 1.3, step: .05, help: ['两导向点的距离，以画面中心对称展开。', 'Distance between guides, centered on the canvas.'] },
  { key: 'pushStrength', zh: '上推力度', en: 'Upward push', min: .7, max: 1.6, step: .05, help: ['下压后整串向上推出的速度。', 'Upward speed of the strand after the dip.'] },
] as const;

type Props = { number: string; settings: SlackFeedSettings; onChange: (settings: SlackFeedSettings) => void; rate: number; onChoose: (bending: number, rate: number) => void; guides: boolean; onGuides: (value: boolean) => void; format: Format; zh: boolean };
function pathData(p: Float32Array) {
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += ` Q${p[i].toFixed(1)} ${p[i + 1].toFixed(1)} ${((p[i] + p[i + 2]) / 2).toFixed(1)} ${((p[i + 1] + p[i + 3]) / 2).toFixed(1)}`;
  return `${d} L${p.at(-2)} ${p.at(-1)}`;
}
export function SlackFeedControls({ number, settings, onChange, rate, onChoose, guides, onGuides, format, zh }: Props) {
  const duration = slackCycleDuration(rate);
  const [open, setOpen] = useState(false), [time, setTime] = useState(2.4);
  const [cases, setCases] = useState<(SlackLabResult | undefined)[]>([]), [error, setError] = useState(false);
  const { width, height } = FORMATS[format];
  useEffect(() => {
    if (!open) return;
    setCases([]); setError(false);
    let worker: Worker | undefined;
    const timer = window.setTimeout(() => {
      worker = new Worker(new URL('./strands/SlackFeedLab.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<SlackLabResult>) => setCases(previous => { const next = previous.slice(); next[event.data.index] = event.data; return next; });
      worker.onerror = () => { setError(true); worker?.terminate(); };
      worker.postMessage({ width, height, settings, rate, time: Math.min(time, duration) });
    }, 180);
    return () => { clearTimeout(timer); worker?.terminate(); };
  }, [open, time, width, height, settings, rate, duration]);
  return <section className="lc-slack-controls" aria-label={number + (zh ? ' 弹性细杆参数' : ' Elastic centerline settings')}>
    <div className="lc-slack-heading"><span>{number}{zh ? ' · 材料实验' : ' · MATERIAL STUDY'}</span><button onClick={() => onChange({ ...DEFAULT_SLACK_FEED })}>{zh ? '恢复这组参数' : 'Reset material'}</button></div>
    <div className="lc-slack-fields">{feedControls.map(control => <label key={control.key}><span>{zh ? control.zh : control.en}<output>{settings[control.key].toFixed(2)}{control.key === 'pushStrength' && '×'}</output></span><input type="range" aria-label={zh ? control.zh : control.en} min={control.min} max={control.max} step={control.step} value={settings[control.key]} onChange={event => onChange({ ...settings, [control.key]: Number(event.target.value) })} /><small>{control.help[zh ? 0 : 1]}</small></label>)}
    </div>
    <div className="lc-slack-options"><label><input type="checkbox" checked={settings.clamped} onChange={event => onChange({ ...settings, clamped: event.target.checked })} />{zh ? '固定上端朝向' : 'Clamp upper tangent'}</label><label><input type="checkbox" checked={guides} onChange={event => onGuides(event.target.checked)} />{zh ? '显示夹持点' : 'Show guides'}</label><span>{zh ? '调参后从头播放' : 'Material changes replay the study'}</span></div>
    <details className="lc-slack-lab" open={open} onToggle={event => setOpen(event.currentTarget.open)}><summary>{zh ? '九宫格 · 刚度 × 送绳速度' : 'Compare nine · stiffness × feed rate'}</summary>
      {open && <><p>{zh ? '列：送绳由慢到快；行：刚度由低到高。其余条件一致。点一格，在主画面播放这组参数。' : 'Columns: slower to faster feed. Rows: softer to stiffer. Other conditions stay equal. Choose a cell to replay it above.'}</p>
        <label className="lc-slack-lab-time">{zh ? '对照时刻' : 'Compare at'}<output>{Math.min(time, duration).toFixed(1)}s</output><input aria-label={zh ? '九宫格对照时刻' : 'Comparison time'} type="range" min="0" max={duration} step=".2" value={Math.min(time, duration)} onChange={event => setTime(Number(event.target.value))} /></label>
        <p role="status">{error ? (zh ? '对照计算失败，请收起后重试。' : 'Comparison failed. Close and reopen to retry.') : `${cases.filter(Boolean).length} / 9 ${zh ? '组已计算' : 'ready'}`}</p>
        <div className="lc-slack-grid">{Array.from({ length: 9 }, (_, index) => { const cell = cases[index]; return <button key={index} disabled={!cell} aria-label={cell ? `${zh ? '采用' : 'Use'} B ${cell.bending.toFixed(2)}, ${zh ? '速度' : 'feed'} ${cell.rate.toFixed(2)}` : (zh ? '计算中' : 'Calculating')} onClick={() => { if (cell) { onChoose(cell.bending, cell.rate); setOpen(false); } }}><svg viewBox={`0 0 ${width} ${height}`} style={{ aspectRatio: `${width}/${height}` }} aria-hidden="true">{cell && <path transform={slackFraming(width, height)} d={pathData(cell.points)} stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />}</svg><span>{cell ? `B ${cell.bending.toFixed(2)} · ${cell.rate.toFixed(2)}×` : '…'}</span></button>; })}</div>
      </>}
    </details>
  </section>;
}
