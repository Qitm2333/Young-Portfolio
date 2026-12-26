import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { blinkDefaults, eyes, ruleRanges, writeTarget, type BlinkDesign, type Eye, type Rule } from './blink';
import { neutral } from './idleMix';
import { MiniFace } from './MotionBreakdown';
import { parts } from './idleShape';
import type { IdleRig } from './idleRig';

type Common = { lang: 'zh' | 'en'; eye: Eye; design: BlinkDesign; amount: number; demo: boolean; scrub: (v: number) => void };
const names = {
  widen: { zh: '横向延伸', en: 'Widen' }, squeeze: { zh: '纵向压缩', en: 'Squeeze' },
  drop: { zh: '下沉', en: 'Drop' }, bow: { zh: '弯曲', en: 'Bow' },
};
export function BlinkPanel({ lang, eye, design, amount, demo, scrub, pick, update, checkpoint, linked, setLinked, manual, setManual }: Common & {
  pick: (eye: Eye) => void; update: (design: BlinkDesign) => void; checkpoint: () => void;
  linked: boolean; setLinked: (v: boolean) => void; manual: boolean; setManual: (v: boolean) => void;
}) {
  const zh = lang === 'zh';
  const keys = design.targets[eye];
  const exact = keys.some(k => k.amount === amount);
  return <>
    <section className="blink-panel">
      <div className="row"><h2>{zh ? '眨眼设计' : 'Design blink'}</h2><small>{demo ? (zh ? '演示' : 'Preview') : `${Math.round(amount)}%`}</small></div>
      <div className="eye-picks">{eyes.map(id => <button key={id} aria-pressed={id === eye} onClick={() => pick(id)}>
        {parts[id][lang]}{design.targets[id].length > 0 && <small> ●</small>}</button>)}</div>
      <p className="edit-hint">{amount === 0 ? (zh ? '睁眼是基础造型。修改会带入整段动作。' : 'Edits to the open eye affect every pose.') :
        (zh ? '拖动右图修形，只记在当前闭合程度，不添加时间关键帧。' : 'Drag the eye to correct this amount. No timeline keys are added.')}</p>
      <label className="linked"><input type="checkbox" checked={linked} onChange={() => setLinked(!linked)} />{zh ? '联动手柄 · Alt 断开' : 'Align handles · Alt to unlink'}</label>
    </section>
    <section className="blink-panel">
      <div className="row"><h2>{zh ? '手工修形' : 'Corrections'}</h2><label><input type="checkbox" checked={manual} onChange={() => setManual(!manual)} />{zh ? '显示' : 'Show'}</label></div>
      <div className="correction-list">{keys.length ? keys.map(k => <button key={k.amount} aria-pressed={k.amount === amount} onClick={() => { setManual(true); scrub(k.amount); }}>{k.amount}%</button>) :
        <small>{zh ? '当前眼睛还没有修形' : 'No corrections on this eye'}</small>}</div>
      <button className="clear-key" disabled={demo || !exact} onClick={() => { checkpoint(); update(writeTarget(design,eye,amount)); }}>{zh ? '清除当前修形' : 'Clear this correction'}</button>
    </section>
    <section className="blink-panel"><details>
      <summary>{zh ? '变形规则 · 双眼' : 'Blink rules · both eyes'}</summary>
      <p className="edit-hint">{zh ? '完全闭合时的变化量。横向、纵向按单侧计算。' : 'Changes at full closure. Width and height are per side.'}</p>
      {(Object.keys(names) as Rule[]).map(k => <label className="slider" key={k}>{names[k][lang]}
        <input type="range" aria-label={names[k][lang]} min={ruleRanges[k][0]} max={ruleRanges[k][1]} step="0.05" value={design.rules[k]} disabled={demo}
          onPointerDown={checkpoint} onKeyDown={e => { if (!e.repeat && /^(Arrow|Page|Home|End)/.test(e.key)) checkpoint(); }}
          onChange={e => { if (!amount) scrub(100); update({ ...design, rules: { ...design.rules, [k]: e.target.valueAsNumber } }); }} />
        <output>{design.rules[k]}</output></label>)}
      <button className="clear-key row" disabled={demo} onClick={() => { checkpoint(); update({ ...design, rules: { ...blinkDefaults } }); }}><RotateCcw />{zh ? '还原规则' : 'Reset rules'}</button>
    </details></section>
  </>;
}

export function BlinkAxis({ lang, eye, design, amount, demo, scrub, toggle, rig, back }: Common & {
  toggle: () => void; rig: IdleRig; back: () => void;
}) {
  const zh = lang === 'zh';
  const keys = design.targets[eye];
  const title = demo ? (zh ? '暂停演示' : 'Pause demo') : (zh ? '演示眨眼' : 'Preview blink');
  return <div className="blink-axis">
    <div className="row"><button className="demo-blink row" aria-label={title} onClick={toggle}>{demo ? <Pause/> : <Play/>}{title}</button>
      <strong>{zh ? '闭合程度' : 'Closure'} · {Math.round(amount)}%</strong>
      <button className="exit-blink" aria-label={zh ? '返回表演' : 'Back to clip'} onClick={back}>{zh ? '返回表演' : 'Back to clip'} ↗</button></div>
    <div className="amount-rail">
      <input aria-label={zh ? '闭合程度' : 'Closure'} type="range" min="0" max="100" step="1" value={Math.round(amount)} onChange={e => scrub(e.target.valueAsNumber)} />
      <div>{keys.map(k => <button key={k.amount} aria-label={`${zh ? '修形' : 'Correction'} ${k.amount}%`} style={{left:`${k.amount}%`}} onClick={() => scrub(k.amount)}>◆</button>)}</div>
    </div>
    <div className="blink-stops">{[0,25,50,75,100].map(n => <button key={n} onClick={() => scrub(n)} aria-pressed={amount === n}>
      <MiniFace eye={eye} rig={rig} values={{ ...neutral, blink: n }} viewBox={eye === 'eye-left' ? '92 91 40 36' : '138.5 97 40 36'}/>
      <span>{n}%</span></button>)}</div>
  </div>;
}
