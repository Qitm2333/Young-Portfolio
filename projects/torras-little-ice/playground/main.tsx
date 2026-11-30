import { useLayoutEffect, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownLeft, ArrowUpLeft, ArrowUpRight, AudioWaveform, Box, Brackets, Gift, Hash, RotateCcw, Smile } from 'lucide-react';
import { projectCaseUrl, projectResourceUrl } from '../../../src/data/projectResources';
import { createPlayer, DEFAULT_CONTROLS, type Controls, type Phase, type Visual } from './player';
import { StringField } from './StringField';
import { createGiftPainter, GiftScene } from './GiftScene';
import './style.css';

const en = new URLSearchParams(location.search).get('lang') === 'en';
const lang = en ? 'en' : 'zh';
document.documentElement.lang = en ? 'en' : 'zh-CN';
document.title = en ? 'Little Ice · Bracket playground' : '小冰块 · 括号实验';

const modes = [
  { id: 'gift', label: en ? 'Gift' : '礼物', icon: Gift },
  { id: 'number', label: en ? 'Digits' : '数字', icon: Hash },
  { id: 'face', label: en ? 'Face' : '表情', icon: Smile },
  { id: 'cube', label: en ? 'Cube' : '方块', icon: Box },
  { id: 'type', label: en ? 'Type' : '文字', icon: Brackets },
  { id: 'string', label: en ? 'String' : '拨弦', icon: AudioWaveform },
] as const;
type Mode = typeof modes[number];
const startingText = en ? 'Hello, little ice.' : '你好，小冰块。';
const initialVisual: Visual = { width: 640, height: 400, scale: .35, phase: 'rest', content: 0, reveal: 0, alignment: 0, cube: 1, stretch: 0, split: 0 };
const faceSets = [
  ['•̀ᴗ•́', '°o°', '≧▽≦', '•ᴗ•'],
  ['• · •', '• · • ↝', '↜ • · •', '˙꒳˙'],
  ['˙-˙', '– · –', 'ᴗ_ᴗ', '–ᴗ–'],
];
const typefaces = [
  ['neo', 'Helvetica Neue', '"Helvetica Neue", "PingFang SC", Arial, sans-serif'],
  ['avenir', 'Avenir Next', '"Avenir Next", "PingFang SC", system-ui, sans-serif'],
  ['system', en ? 'System Sans' : '系统黑体', 'system-ui, "PingFang SC", sans-serif'],
  ['serif', en ? 'Georgia / Song' : 'Georgia / 宋体', 'Georgia, "Songti SC", "Noto Serif CJK SC", serif'],
  ['mono', 'Monospace', 'ui-monospace, "SF Mono", "PingFang SC", monospace'],
] as const;
type TypeStyle = { family: typeof typefaces[number][0]; weight: number };
const defaultTypography: Record<'number' | 'type', TypeStyle> = { number: { family: 'neo', weight: 300 }, type: { family: 'system', weight: 400 } };

function Effects({ mode, face, beat, visual }: { mode: Mode; face: number; beat: number; visual: React.RefObject<Visual> }) {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    if (mode.id !== 'cube' || !host.current) return;
    const root = host.current;
    const visualState = () => visual.current ?? initialVisual;
    let disposed = false, cleanup: (() => void) | undefined;
    void import('./cube').then(({ mountCubes }) => {
      if (disposed) return;
      cleanup = mountCubes(root, visualState) ?? undefined;
      if (!cleanup) setFallback(true);
    }).catch(() => { if (!disposed) setFallback(true); });
    return () => { disposed = true; cleanup?.(); };
  }, [mode.id, visual]);

  if (mode.id === 'face') return <div className="effects face-show" data-measure aria-hidden="true">
    <span className="face-characters" key={beat}>{faceSets[face][beat]}</span>
  </div>;
  if (mode.id === 'cube') return <div ref={host} className="cubes" aria-hidden="true"><div className="cube-field" data-measure />{fallback && <><div className="fallback-cube" /><div className="effects fallback-float">{[0,1,2,3,4].map(i => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div></>}</div>;
  return null;
}

function StudyScene({ mode, controls, typography }: { mode: Mode; controls: Controls; typography?: TypeStyle }) {
  const stage = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const contour = useRef<SVGGElement>(null);
  const gift = useRef<SVGGElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const automaticClose = useRef<number>(0);
  const controller = useRef<ReturnType<typeof createPlayer> | null>(null);
  const visual = useRef<Visual>(initialVisual);
  const nextFace = useRef(0);
  const [phase, setPhase] = useState<Phase>(mode.id === 'type' ? 'open' : 'rest');
  const [digit, setDigit] = useState('');
  const [text, setText] = useState(startingText);
  const [face, setFace] = useState(0);
  const [beat, setBeat] = useState(0);
  const shapeId = useId();
  const value = mode.id === 'number' ? digit : text;
  const fit = { '--font-size': `${controls.fontSize}px`, '--digits': Math.max(1, digit.length),
    '--readout-family': typefaces.find(([id]) => id === typography?.family)?.[2], '--readout-weight': typography?.weight,
    '--face-length': faceSets[face][beat].replace(/\p{Mark}/gu, '').length } as CSSProperties;
  const numberOpening = useRef(false);
  const facePlaying = mode.id === 'face' && (phase === 'opening' || phase === 'open');

  useLayoutEffect(() => {
    if (!stage.current || !path.current || !contour.current) return;
    const player = createPlayer(stage.current, path.current, contour.current, {
      cube: mode.id === 'cube', initiallyOpen: mode.id === 'type', controls,
      onPhase: setPhase, onVisual: state => { visual.current = state; },
      paintGift: gift.current ? createGiftPainter(gift.current) : undefined,
    });
    controller.current = player;
    return () => {
      player.destroy(); controller.current = null;
      clearTimeout(automaticClose.current);
    };
  }, [mode]);

  useLayoutEffect(() => {
    const box = stage.current?.querySelector<HTMLElement>('[data-measure]');
    if (!box) return;
    const measure = () => controller.current?.update(controls, box.getBoundingClientRect().width);
    // The first pass sets the new size constraint; the second measures within it.
    measure();
    measure();
    // Re-measure after responsive layout changes or font substitution.
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [mode, controls]);

  useLayoutEffect(() => {
    const box = stage.current?.querySelector<HTMLElement>('[data-measure]');
    const player = controller.current;
    if (!box || !player) return;
    player.update(controls, box.getBoundingClientRect().width);
    if (mode.id === 'type') {
      if (text.trim()) player.open(); else player.close();
    } else if (mode.id === 'number' && numberOpening.current) {
      numberOpening.current = false;
      if (digit) player.open(); else player.close();
    }
  }, [mode, controls, digit, text, face, beat, typography]);

  const setCloseTimer = (ms: number) => {
    clearTimeout(automaticClose.current);
    automaticClose.current = window.setTimeout(() => controller.current?.close(), ms);
  };
  const submitNumber = (raw: string) => {
    const clean = raw.normalize('NFKC').replace(/[^0-9]/g, '').slice(0, 18);
    if (clean === digit) {
      if (clean) controller.current?.open();
    } else {
      numberOpening.current = true;
      setDigit(clean);
    }
    if (clean) setCloseTimer(2000);
    else { clearTimeout(automaticClose.current); controller.current?.close(); }
  };
  useEffect(() => {
    if (!facePlaying || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sequence = window.setInterval(() => setBeat(old => Math.min(old + 1, 3)), 710);
    const stop = window.setTimeout(() => clearInterval(sequence), 2300);
    return () => { clearInterval(sequence); clearTimeout(stop); };
  }, [facePlaying]);

  useEffect(() => {
    if (mode.id !== 'number') return;
    const keys = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing || event.defaultPrevented || (event.target instanceof HTMLElement && event.target.closest('input,textarea,[contenteditable]'))) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        const next = `${controller.current?.phase === 'rest' ? '' : digit}${event.key}`;
        submitNumber(next);
        input.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [mode.id, digit]);

  const interact = () => {
    const player = controller.current;
    if (!player) return;
    if (mode.id === 'type') { input.current?.focus({ preventScroll: true }); return; }
    if (mode.id === 'number') {
      input.current?.focus({ preventScroll: true });
      if (player.phase === 'rest') submitNumber(digit || '88');
      else if (player.phase === 'open') { clearTimeout(automaticClose.current); player.close(); }
      return;
    }
    if (player.phase === 'open' || player.phase === 'opening') {
      clearTimeout(automaticClose.current); player.close(); return;
    }
    if (player.phase !== 'rest') return;
    if (mode.id === 'cube' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      player.align();
      return;
    }
    if (mode.id === 'face') {
      setFace(nextFace.current++ % faceSets.length); setBeat(0); setCloseTimer(3300);
    }
    player.open();
  };
  const label = mode.id === 'type' ? (en ? 'Edit text' : '编辑文字')
    : phase === 'open' || phase === 'opening' ? (en ? 'Draw back' : '吸回') : (en ? 'Unfold' : '展开');
  return <>
    <div className={`canvas canvas-${mode.id}`} ref={stage} id={`scene-${mode.id}`} role="tabpanel" aria-labelledby={`tab-${mode.id}`} style={fit}>
      <div className="canvas-index" aria-hidden="true">0{modes.indexOf(mode) + 1} / 0{modes.length}</div>
      <div className="canvas-name" aria-hidden="true">{mode.label}</div>
      <Effects mode={mode} face={face} beat={beat} visual={visual} />
      {mode.id === 'gift' && <div className="gift-field" data-measure aria-hidden="true" />}
      {mode.id === 'string' && <StringField playing={phase === 'open'} label={en ? 'Pluck the string' : '拨动弦线'} />}
      {(mode.id === 'number' || mode.id === 'type') && <div className={`effects reading ${mode.id === 'number' ? 'reading-number' : ''}`}>
        <span data-measure>{value}</span>
      </div>}
      <svg className="outline" aria-hidden="true">
        <defs><path ref={path} id={shapeId} /></defs>
        <g ref={contour}>
          <g className="contour-ink" mask={mode.id === 'gift' ? `url(#${shapeId}-bow-mask)` : undefined}><use href={`#${shapeId}`} /><use href={`#${shapeId}`} transform="rotate(180)" /></g>
          {mode.id === 'face' && <g className="eyes" fill="currentColor" stroke="none">
            <g className="eye eye-a"><rect x="-8.5" y="-14" width="17" height="28" rx="8.5" /></g>
            <g className="eye eye-b"><rect x="-8.5" y="-14" width="17" height="28" rx="8.5" /></g>
          </g>}
          {mode.id === 'string' && <path className="string-idle" d="M-28 0H28" />}
        </g>
        {mode.id === 'gift' && <GiftScene ref={gift} maskId={`${shapeId}-bow-mask`} />}
      </svg>
      <button className="stage-hit" data-role="stage" type="button" onClick={interact} aria-label={label} aria-pressed={mode.id === 'type' ? undefined : phase === 'open' || phase === 'opening'} />
      <button type="button" className="stage-action" onClick={interact} aria-label={label} title={label}>
        {phase === 'open' && mode.id !== 'type' ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
      </button>
    </div>
    {(mode.id === 'number' || mode.id === 'type') && <div className={`entry-row ${mode.id === 'number' ? 'entry-number' : ''}`}>
      {mode.id === 'number' ? <Hash size={17} aria-hidden="true" /> : <Brackets size={17} aria-hidden="true" />}
      <input ref={input} value={value} inputMode={mode.id === 'number' ? 'numeric' : 'text'} maxLength={mode.id === 'number' ? 18 : 100} autoComplete="off" spellCheck={false}
        aria-label={mode.id === 'number' ? (en ? 'Digits' : '输入数字') : (en ? 'Text' : '输入文字')}
        placeholder={mode.id === 'number' ? '0123456789' : (en ? 'Type here' : '写点什么')}
        onChange={event => mode.id === 'number' ? submitNumber(event.target.value) : setText(event.target.value)}
        onFocus={event => { if (mode.id === 'number' && controller.current?.phase === 'rest') event.target.select(); }}
        onKeyDown={event => { if (mode.id === 'number' && event.key === 'Enter') { clearTimeout(automaticClose.current); controller.current?.close(); } }} />
      <button type="button" className="reset-input" aria-label={en ? 'Reset' : '重置'} title={en ? 'Reset' : '重置'} onClick={() => {
        if (mode.id === 'number') submitNumber(''); else setText(startingText);
        input.current?.focus({ preventScroll: true });
      }}><RotateCcw size={16} /></button>
    </div>}
  </>;
}

function App() {
  const [active, change] = useState(0);
  const [controls, setControls] = useState(DEFAULT_CONTROLS);
  const [typography, setTypography] = useState(defaultTypography);
  const mode = modes[active];
  const fontMode = mode.id === 'number' || mode.id === 'type' ? mode.id : undefined;
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const navigate = (event: KeyboardEvent, from: number) => {
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? modes.length - 1 : event.key === 'ArrowRight' ? (from + 1) % modes.length : event.key === 'ArrowLeft' ? (from + modes.length - 1) % modes.length : -1;
    if (next < 0) return;
    event.preventDefault(); change(next); tabs.current[next]?.focus();
  };
  return <main className="playground">
    <header className="sitebar">
      <a href={projectCaseUrl('torras-little-ice')}><ArrowUpLeft size={15} />{en ? 'Little Ice' : '小冰块项目'}</a>
      <a href={projectResourceUrl('little-ice-hex-flow', lang) ?? undefined}>MOTION STUDY / 01 <ArrowUpRight size={13} /></a>
    </header>
    <div className="title-block"><p>MOTION STUDY / 02</p><h1>{en ? 'Little Ice, in play.' : '小冰块，打开玩。'}</h1></div>
    <div role="tablist" className="modes" aria-label={en ? 'Motion experiments' : '动效实验'}>
      {modes.map((mode, index) => <button key={mode.id} ref={node => { tabs.current[index] = node; }} id={`tab-${mode.id}`} type="button" role="tab" aria-selected={index === active}
        aria-controls={`scene-${mode.id}`} tabIndex={index === active ? 0 : -1} onClick={() => change(index)} onKeyDown={event => navigate(event,index)}>
        <mode.icon size={17} strokeWidth={1.6} aria-hidden="true" />{mode.label}</button>)}
    </div>
    <StudyScene key={mode.id} mode={mode} controls={controls} typography={fontMode ? typography[fontMode] : undefined} />
    <div className="settings">
      <label>{en ? 'Bracket padding' : '内容与括号间距'}
        <input type="range" min={8} max={64} step={1} value={controls.padding} onChange={event => setControls({ ...controls, padding: event.currentTarget.valueAsNumber })} />
        <output>{controls.padding} px</output>
      </label>
      <label>{en ? 'Content font size' : '内容字号'}
        <input type="range" min={20} max={60} step={1} value={controls.fontSize} onChange={event => setControls({ ...controls, fontSize: event.currentTarget.valueAsNumber })} />
        <output>{controls.fontSize} px</output>
      </label>
      <button type="button" title={en ? 'Reset settings' : '恢复默认参数'} aria-label={en ? 'Reset settings' : '恢复默认参数'} className="reset-input" onClick={() => { setControls(DEFAULT_CONTROLS); setTypography(defaultTypography); }}><RotateCcw size={16} /></button>
      {fontMode && <div className="font-controls">
        <label>{en ? 'Typeface' : '字体'}<select aria-label={en ? 'Typeface' : '字体'} value={typography[fontMode].family} onChange={event => {
          const family = event.currentTarget.value as TypeStyle['family'];
          setTypography(old => ({ ...old, [fontMode]: { ...old[fontMode], family } }));
        }}>{typefaces.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>{en ? 'Weight' : '字重'}<select aria-label={en ? 'Weight' : '字重'} value={typography[fontMode].weight} onChange={event => {
          const weight = Number(event.currentTarget.value);
          setTypography(old => ({ ...old, [fontMode]: { ...old[fontMode], weight } }));
        }}>{[[200, en ? 'Thin' : '纤细'], [300, en ? 'Light' : '细体'], [400, en ? 'Regular' : '常规'], [500, en ? 'Medium' : '中等'], [600, en ? 'Semibold' : '半粗']].map(([weight, name]) => <option key={weight} value={weight}>{name}</option>)}</select></label>
      </div>}
    </div>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
