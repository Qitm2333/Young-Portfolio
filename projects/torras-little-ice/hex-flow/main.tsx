import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { projectCaseUrl } from '../../../src/data/projectResources';
import { calculatedOvershoot, DEFAULT_SETTINGS, MAX_OPENING_OVERSHOOT, MAX_SPRING_DAMPING, MIN_OPENING_DURATION, MIN_SPRING_DAMPING, motionAt, mountMotion, returnSpeedForSettings, type MotionController, type MotionSettings, type MotionVariant } from './motion';
import './study.css';

const en = new URLSearchParams(location.search).get('lang') === 'en';
document.documentElement.lang = en ? 'en' : 'zh-CN';
document.title = en ? 'Little Ice · Hexagon motion' : '小冰块 · 六边形分合实验';
const labels = en ? {
  back: 'Little Ice', title: 'A shape in motion.', eyebrow: 'MOTION STUDY / 01', hint: 'Tap to unfold', closeHint: 'Tap to draw back', replay: 'Unfold', close: 'Draw back',
  adjust: 'Adjust the motion', openingDuration: 'Opening time', mainOpeningDuration: 'Main opening time', closingDuration: 'Return time', mainClosingDuration: 'Main return time', spread: 'Opening width',
  tailShortening: 'Tail shortening', tailHint: '0 = no extra shortening.',
  openingOvershoot: 'Opening overshoot', springDamping: 'Spring damping', calculatedOvershoot: 'Calculated overshoot',
  springOscillation: 'Spring oscillation',
  returnSpeedLimit: 'Return speed limit', returnSpeedGain: 'Distance response', returnContactPercent: 'Contact point', returnSpringFrequency: 'Return spring frequency', returnDampingMultiplier: 'Return damping multiplier', contactSpeed: 'Contact speed',
  progress: 'Scrub the transition', dark: 'Dark', light: 'Light', reduce: 'Reduced motion is on. Tap to switch between the two still poses.',
  phases: { idle: 'Ready', split: 'Unfold', settling: 'Settling', open: 'Unfolded', return: 'Return', 'return-settling': 'Settling', preview: 'Preview' },
} : {
  back: '返回小冰块', title: '六边形，分合之间。', eyebrow: 'MOTION STUDY / 01', hint: '点击，向两侧展开', closeHint: '再点一次，吸回六边形', replay: '展开', close: '吸回来',
  adjust: '调整节奏', openingDuration: '展开时长', mainOpeningDuration: '主展开时长', closingDuration: '收回时长', mainClosingDuration: '主收回时长', spread: '展开幅度',
  tailShortening: '拖尾缩短力度', tailHint: '0 = 不额外缩短拖尾。',
  openingOvershoot: '展开过冲', springDamping: '弹簧阻尼', calculatedOvershoot: '计算过冲',
  springOscillation: '弹簧回摆',
  returnSpeedLimit: '回程速度上限', returnSpeedGain: '距离响应系数', returnContactPercent: '接触时点', returnSpringFrequency: '回程弹簧频率', returnDampingMultiplier: '回程衰减倍率', contactSpeed: '接触瞬时速度',
  progress: '拖动查看过渡', dark: '深色', light: '浅色', reduce: '已开启减少动态效果，点击切换两种静态造型。',
  phases: { idle: '待机', split: '展开', settling: '回稳', open: '停留', return: '收回', 'return-settling': '回稳', preview: '预览' },
};

const variants: { value: MotionVariant; zh: string; en: string }[] = [
  { value: 'baseline', zh: 'A · 无弹性基线', en: 'A · No elasticity' },
  { value: 'shared-pull', zh: 'D · 拉伸与收短联动（较缓）', en: 'D · Coupled pull, slower' },
  { value: 'shared-orbit', zh: 'E · 拉伸与收短联动（较快）', en: 'E · Coupled pull, faster' },
  { value: 'late-pull', zh: 'K · 晚半拍再回弹', en: 'K · Delayed rebound' },
  { value: 'velocity-spring', zh: 'M-1 · 真实速度与阻尼', en: 'M-1 · Actual velocity and damping' },
  { value: 'velocity-spring-2', zh: 'M-2 · 基线速度与阻尼', en: 'M-2 · Baseline velocity and damping' },
];

function Contour({ spread }: { spread: number }) {
  const initial = motionAt(0, DEFAULT_SETTINGS);
  const maxSpringOvershoot = calculatedOvershoot({ ...DEFAULT_SETTINGS, spread, openingDuration: MIN_OPENING_DURATION, springDamping: MIN_SPRING_DAMPING });
  const horizontalPadding = Math.max(24, spread * Math.max(MAX_OPENING_OVERSHOOT, maxSpringOvershoot) / 100 + 12);
  const frameWidth = Math.max(640, 2 * (69 + spread + horizontalPadding));
  return <svg viewBox={`${320 - frameWidth / 2} 0 ${frameWidth} 420`} aria-hidden="true" className="contour">
    <defs><path id="hex-contour" data-contour d={initial.path} /></defs>
    <g transform="translate(320 210)" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[0, 1].map(half => <use key={half} href="#hex-contour" className="outline" transform={`rotate(${half * 180})`} />)}
    </g>
  </svg>;
}

function MotionControl({ id, label, value, min, max, step = 1, unit, hint, disabled = false, onChange }: {
  id: string; label: string; value: number; min: number; max: number; step?: number; unit?: string; hint?: string; disabled?: boolean; onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => {
    const parsed = Number(draft);
    const next = draft.trim() && Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, Number((Math.round(parsed / step) * step).toFixed(6)))) : value;
    setDraft(String(next));
    onChange(next);
  };
  return <div className={`motion-control${disabled ? ' is-disabled' : ''}`}>
    <label htmlFor={id}>{label}</label>
    <div className="numeric-control"><input id={id} type="number" inputMode={step < 1 ? 'decimal' : 'numeric'} min={min} max={max} step={step} value={draft} disabled={disabled}
      onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />{unit && <span>{unit}</span>}</div>
    <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} onChange={e => onChange(Number(e.target.value))} />
    {hint && <p className="control-hint">{hint}</p>}
  </div>;
}

function Study() {
  const stage = useRef<HTMLButtonElement>(null);
  const controller = useRef<MotionController | null>(null);
  const scrub = useRef<HTMLInputElement>(null);
  const config = useRef<MotionSettings>({ ...DEFAULT_SETTINGS });
  const [settings, setSettings] = useState(config.current);
  const [phase, setPhase] = useState('idle');
  const [light, setLight] = useState(true);
  useEffect(() => {
    const motion = mountMotion(stage.current!, config.current, setPhase, value => {
      if (scrub.current) scrub.current.value = String(value);
    });
    controller.current = motion;
    return () => { motion.destroy(); controller.current = null; };
  }, []);
  const update = <K extends keyof MotionSettings,>(key: K, value: MotionSettings[K]) => {
    config.current = { ...config.current, [key]: value };
    setSettings(config.current);
    controller.current?.update(config.current);
  };
  const play = () => controller.current?.play();
  const open = phase === 'open' || phase === 'settling';
  const useSpring = settings.variant === 'velocity-spring' || settings.variant === 'velocity-spring-2';
  const useM2 = settings.variant === 'velocity-spring-2';
  return <main className="study">
    <header className="study-header"><a href={projectCaseUrl('torras-little-ice')}>↖ {labels.back}</a><span>LITTLE ICE / LAB</span></header>
    <section className="intro"><p>{labels.eyebrow}</p><h1>{labels.title}</h1></section>
    <section className={`experiment${light ? ' is-light' : ''}`} aria-label={en ? 'Interactive motion study' : '交互动效实验'}>
      <div className="stage-top"><span>HEX / 01</span><div className="appearance" role="group" aria-label={en ? 'Canvas appearance' : '画布配色'}>
        <button aria-pressed={!light} onClick={() => setLight(false)}>{labels.dark}</button><button aria-pressed={light} onClick={() => setLight(true)}>{labels.light}</button>
      </div></div>
      <button ref={stage} className="stage" onClick={play} aria-label={open ? labels.closeHint : labels.hint}><Contour spread={settings.spread} /></button>
      <div className="stage-bottom"><span className="phase" aria-live="polite">{labels.phases[phase as keyof typeof labels.phases]}</span><span className="tap-hint">{open ? labels.closeHint : labels.hint} <span aria-hidden="true">↗</span></span></div>
    </section>
    <div className="playback"><input ref={scrub} type="range" min="0" max="1" step=".001" defaultValue="0" aria-label={labels.progress} onChange={e => controller.current?.seek(Number(e.target.value))} /><button onClick={play}><span aria-hidden="true">{open ? '↙' : '↗'}</span> {open ? labels.close : labels.replay}</button></div>
    <p className="reduced-notice">{labels.reduce}</p>
    <div className="version-control"><label htmlFor="motion-version">{en ? 'Compare saved studies' : '对比保存的效果'}</label>
      <select id="motion-version" value={settings.variant} onChange={e => {
        update('variant', e.target.value as MotionVariant);
        controller.current?.seek(0);
        controller.current?.play();
      }}>{variants.map(variant => <option key={variant.value} value={variant.value}>{en ? variant.en : variant.zh}</option>)}</select>
    </div>
    <details className="adjustments" open><summary>{labels.adjust}<span aria-hidden="true">＋</span></summary><div className="control-grid">
      <MotionControl id="opening-duration" label={useSpring ? labels.mainOpeningDuration : labels.openingDuration} value={settings.openingDuration} min={MIN_OPENING_DURATION} max={6000} unit="ms" onChange={value => update('openingDuration', value)} />
      <MotionControl id="closing-duration" label={useSpring ? labels.mainClosingDuration : labels.closingDuration} value={settings.closingDuration} min={300} max={6000} unit="ms" onChange={value => update('closingDuration', value)} />
      <MotionControl id="opening-spread" label={labels.spread} value={settings.spread} min={70} max={400} onChange={value => update('spread', value)} />
      <MotionControl id="tail-shortening" label={labels.tailShortening} value={settings.tailShortening} min={0} max={1} step={.01} hint={labels.tailHint} disabled={settings.variant === 'baseline'} onChange={value => update('tailShortening', value)} />
      {useSpring ? <>
        <MotionControl id="spring-damping" label={labels.springDamping} value={settings.springDamping} min={MIN_SPRING_DAMPING} max={MAX_SPRING_DAMPING} unit="%" onChange={value => update('springDamping', value)} />
        <div className="motion-control">
          <label htmlFor="spring-oscillation">{labels.springOscillation}</label>
          <input id="spring-oscillation" className="spring-toggle" type="checkbox" role="switch" checked={settings.springOscillation} onChange={e => update('springOscillation', e.target.checked)} />
        </div>
        <div className="motion-control">
          <label htmlFor="calculated-overshoot">{labels.calculatedOvershoot}</label>
          <output className="numeric-control" id="calculated-overshoot" htmlFor="opening-duration opening-spread spring-damping">{calculatedOvershoot(settings).toFixed(1)}%</output>
        </div>
        <div className="motion-control">
          <label htmlFor="return-contact-speed">{labels.contactSpeed}</label>
          <output className="numeric-control" id="return-contact-speed">{returnSpeedForSettings(settings).toFixed(0)} u/s</output>
        </div>
        {useM2 && <>
          <MotionControl id="return-speed-limit" label={labels.returnSpeedLimit} value={settings.returnSpeedLimit} min={100} max={1600} step={10} unit="u/s" onChange={value => update('returnSpeedLimit', value)} />
          <MotionControl id="return-speed-gain" label={labels.returnSpeedGain} value={settings.returnSpeedGain} min={.05} max={1.5} step={.01} onChange={value => update('returnSpeedGain', value)} />
          <MotionControl id="return-contact-percent" label={labels.returnContactPercent} value={settings.returnContactPercent} min={25} max={90} step={1} unit="%" onChange={value => update('returnContactPercent', value)} />
          <MotionControl id="return-spring-frequency" label={labels.returnSpringFrequency} value={settings.returnSpringFrequency} min={4} max={32} step={.5} unit="rad/s" onChange={value => update('returnSpringFrequency', value)} />
          <MotionControl id="return-damping-multiplier" label={labels.returnDampingMultiplier} value={settings.returnDampingMultiplier} min={.25} max={2.5} step={.05} unit="×" onChange={value => update('returnDampingMultiplier', value)} />
        </>}
      </> : <MotionControl id="opening-overshoot" label={labels.openingOvershoot} value={settings.openingOvershoot} min={0} max={MAX_OPENING_OVERSHOOT} step={.01} unit="%" disabled={settings.variant === 'baseline'} onChange={value => update('openingOvershoot', value)} />}
    </div></details>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Study />);
