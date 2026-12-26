import React, { useMemo } from 'react';
import { channels, channelIDs, expressionIDs, idleDrawing, motionValue, type MotionKey, type IdleRig, type Channel } from './idleRig';
import { audible, neutral, toggleMix, type Mix, type Values } from './idleMix';

type Language = 'zh' | 'en';
export function MiniFace({ rig, values, viewBox = '0 0 268 268', disc, eye }: { rig: IdleRig; values: Values; viewBox?: string; disc?: boolean; eye?: string }) {
  return <svg viewBox={viewBox} aria-hidden="true" className="mini-face">
    {disc && <circle cx="132" cy="132" r="122" fill="white" />}
    {idleDrawing(values,rig.shape,rig.blinkDesign).filter(d => !eye || d.id === eye).map(d => <path key={d.id} data-mini-part={d.id} d={d.d}
      transform={d.transform} stroke={d.stroke ? 'currentColor' : 'none'} strokeWidth={d.stroke} strokeLinecap="round"
      fill={d.stroke ? 'none' : 'currentColor'} />)}
  </svg>;
}

function Trace({ keys, frame, duration }: { keys: MotionKey[]; frame: number; duration: number }) {
  const { path, y } = useMemo(() => {
    const min = Math.min(...keys.map(k => k.value)), max = Math.max(...keys.map(k => k.value));
    const y = (f: number) => max === min ? 12 : 21-18*(motionValue(keys,f)-min)/(max-min);
    const path = Array.from({length:duration*2+1}, (_, i) => `${i ? 'L' : 'M'}${i*100/duration} ${y(i/2)}`).join('');
    return {path,y};
  },[keys,duration]);
  return <svg className="motion-trace" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.2"/><circle cx={frame*200/duration} cy={y(frame)} r="3.1" />
  </svg>;
}

export function MotionBreakdown({ rig, values, channel, lang, mix, choose, frame, duration }: {
  rig: IdleRig; values: Values; channel: Channel; lang: Language; mix: Mix; choose: (id: Channel) => void; frame: number; duration: number;
}) {
  const base = rig.look ? { ...neutral, look:0, pitch:0 } : neutral;
  return <div className={`motion-grid ${rig.look ? 'six' : ''}`} data-at={frame} aria-label={lang === 'zh' ? '动作拆解' : 'Motion breakdown'}>
    {(rig.look ? expressionIDs : channelIDs).map(id => {
      const { name, step, unit } = channels[id];
      return <button type="button" key={id} className="motion-tile" data-motion={id} data-included={audible(mix,id)}
        aria-label={`${lang === 'zh' ? '查看' : 'Inspect'} ${name[lang]}`} aria-pressed={channel === id} onClick={() => choose(id)}>
        <span>{name[lang]}</span><output>{values[id].toFixed(step === 1 ? 0 : 1)}{unit}</output>
        <MiniFace rig={rig} values={{ ...base, [id]: values[id] }} viewBox="22 20 224 224" />
        <Trace keys={rig[id]!} frame={frame} duration={duration} />
        {!audible(mix,id) && <small>{lang === 'zh' ? '未合成' : 'Excluded'}</small>}
      </button>;
    })}
  </div>;
}

export function MixButtons({ id, mix, update, lang }: { id: Channel; mix: Mix; update: (mix: Mix) => void; lang: Language }) {
  return <>{(['solo', 'mute'] as const).map(mode => {
    const name = lang === 'zh' ? (mode === 'solo' ? '独显' : '禁用') : (mode === 'solo' ? 'Solo' : 'Mute');
    const label = `${name} ${channels[id].name[lang]}`;
    return <button key={mode} className={`mix-button ${mode}`} aria-label={label} title={label} aria-pressed={mix[mode].includes(id)}
      onClick={() => update(toggleMix(mix,id,mode))}>{mode === 'solo' ? 'S' : 'M'}</button>;
  })}</>;
}
