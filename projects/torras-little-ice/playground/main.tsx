import { useLayoutEffect, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownLeft, ArrowUpLeft, ArrowUpRight, AudioWaveform, Box, Brackets, Gift, Hash, Play, RotateCcw, Smile, Square } from 'lucide-react';
import { projectCaseUrl, projectResourceUrl } from '../../../src/data/projectResources';
import { contentLimit, createPlayer, DEFAULT_CONTROLS, type ContactSpeedReport, type Controls, type ReturnModel, type Phase, type Visual } from './player';
import type { CubeSpeedCurve } from './cubeSpin';
import { StringField } from './StringField';
import { createGiftPainter, GiftScene } from './GiftScene';
import { FACE_LEAD, FaceEditor, FaceShow, faceAccent, faceDuration, glyphs, readFaces, saveFaces, type FaceCue, type FaceEntry } from './Faces';
import type { RotationAxis } from './cube';
import './style.css';

const en = new URLSearchParams(location.search).get('lang') === 'en';
const lang = en ? 'en' : 'zh';
document.documentElement.lang = en ? 'en' : 'zh-CN';
document.title = en ? 'Little Ice · Bracket playground' : '小冰块 · 括号实验';

const modes = [
  { id: 'gift', label: en ? 'Gift' : '礼物', icon: Gift },
  { id: 'number', label: en ? 'Input' : '字符', icon: Hash },
  { id: 'face', label: en ? 'Face' : '表情', icon: Smile },
  { id: 'cube', label: en ? 'Cube' : '方块', icon: Box },
  { id: 'type', label: en ? 'Type' : '文字', icon: Brackets },
  { id: 'string', label: en ? 'String' : '拨弦', icon: AudioWaveform },
] as const;
type Mode = typeof modes[number];
const startingText = en ? 'Hello, little ice.' : '你好，小冰块。';
const initialVisual: Visual = { width: 640, height: 400, scale: .35, phase: 'rest', handoff: null, handoffSpeed: 0, cubeSpinDamping: DEFAULT_CONTROLS.cubeSpinDamping / 100, contactSpeedPx: 0, inheritedSpeedPx: 0, bracketVelocityPx: 0, bracketAccelerationPx: 0, content: 0, reveal: 0, alignment: 0, cube: 1, stretch: 0, openness: 0 };
const defaultPadding: Record<Mode['id'], number> = { gift: 32, number: 64, face: 64, cube: 64, type: 34, string: 32 };
const defaultFontSizes = Object.fromEntries(modes.map(mode => [mode.id, mode.id === 'number' || mode.id === 'face' ? 20 : DEFAULT_CONTROLS.fontSize])) as Record<Mode['id'], number>;
const defaultReturnModels = Object.fromEntries(modes.map(mode => [mode.id, DEFAULT_CONTROLS.returnModel])) as Record<Mode['id'], ReturnModel>;
const defaultReturnSpeedLimits = Object.fromEntries(modes.map(mode => [mode.id, mode.id === 'cube' ? 3000 : DEFAULT_CONTROLS.returnSpeedLimit])) as Record<Mode['id'], number>;
const typefaces = [
  ['neo', 'Helvetica Neue', '"Helvetica Neue", "PingFang SC", Arial, sans-serif'],
  ['avenir', 'Avenir Next', '"Avenir Next", "PingFang SC", system-ui, sans-serif'],
  ['system', en ? 'System Sans' : '系统黑体', 'system-ui, "PingFang SC", sans-serif'],
  ['serif', en ? 'Georgia / Song' : 'Georgia / 宋体', 'Georgia, "Songti SC", "Noto Serif CJK SC", serif'],
  ['mono', 'Monospace', 'ui-monospace, "SF Mono", "PingFang SC", monospace'],
] as const;
type TypeStyle = { family: typeof typefaces[number][0]; weight: number };
const defaultTypography: Record<'number' | 'type', TypeStyle> = { number: { family: 'neo', weight: 200 }, type: { family: 'system', weight: 400 } };
type FaceRequest = { entries: FaceEntry[]; separate: boolean };
type FaceRun = FaceRequest & { cue: FaceCue; status: 'playing' | 'between' | 'stopped' };

const makeFaceCue = (run: FaceRequest, index: number, serial: number, start = 0, arrive = false): FaceCue => ({
  entry: run.entries[index], next: run.separate ? undefined : run.entries[index + 1],
  index, total: run.entries.length, serial, start, arrive, anticipate: false,
});

function Effects({ mode, visual, rotationAxis }: { mode: Mode; visual: React.RefObject<Visual>; rotationAxis: { current: RotationAxis } }) {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    if (mode.id !== 'cube' || !host.current) return;
    const root = host.current;
    const visualState = () => visual.current ?? initialVisual;
    let disposed = false, cleanup: (() => void) | undefined;
    void import('./cube').then(({ mountCubes }) => {
      if (disposed) return;
      cleanup = mountCubes(root, visualState, rotationAxis) ?? undefined;
      if (!cleanup) setFallback(true);
    }).catch(() => { if (!disposed) setFallback(true); });
    return () => { disposed = true; cleanup?.(); };
  }, [mode.id, visual, rotationAxis]);

  if (mode.id === 'cube') return <div ref={host} className="cubes" aria-hidden="true"><div className="cube-field" data-measure />{fallback && <><div className="fallback-cube" /><div className="effects fallback-float">{[0,1,2,3,4].map(i => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div></>}</div>;
  return null;
}

function StudyScene({ mode, controls, typography, faces, onFacesChange, separateFaces, onSeparateFacesChange, rotationAxis, onContactSpeed, children }: {
  mode: Mode; controls: Controls; typography?: TypeStyle; faces: FaceEntry[]; onFacesChange: (faces: FaceEntry[]) => void;
  separateFaces: boolean; onSeparateFacesChange: (separate: boolean) => void; rotationAxis: { current: RotationAxis };
  onContactSpeed: (report: ContactSpeedReport) => void; children: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const contour = useRef<SVGGElement>(null);
  const gift = useRef<SVGGElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const automaticClose = useRef<number>(0);
  const controller = useRef<ReturnType<typeof createPlayer> | null>(null);
  const visual = useRef<Visual>(initialVisual);
  const facePlaylist = useRef<FaceRun | null>(null);
  const faceQueue = useRef<FaceRequest | null>(null);
  const faceSerial = useRef(0);
  const [phase, setPhase] = useState<Phase>(mode.id === 'type' ? 'open' : 'rest');
  const [signal, setSignal] = useState('');
  const [signalDraft, setSignalDraft] = useState('');
  const [text, setText] = useState(startingText);
  const [faceCue, setFaceCue] = useState<FaceCue | null>(null);
  const [facePlaying, setFacePlaying] = useState(false);
  const shapeId = useId();
  const value = mode.id === 'number' ? signal : text;
  const fit = { '--font-size': `${controls.fontSize}px`, '--readout-family': typefaces.find(([id]) => id === typography?.family)?.[2],
    '--readout-weight': typography?.weight } as CSSProperties;
  const inputOpening = useRef(false);
  const faceOpening = useRef<'start' | 'linked' | null>(null);
  const composing = useRef(false);

  const advanceFace = (age: number, canAdvance: boolean) => {
    const run = facePlaylist.current;
    if (!run || run.status !== 'playing') return;
    const { cue } = run;
    stage.current?.style.setProperty('--face-clock', `${age}ms`);
    if (!canAdvance) return;
    const end = cue.start + faceDuration(cue.entry);
    if (age >= end) {
      if (cue.next) {
        run.cue = makeFaceCue(run, cue.index + 1, ++faceSerial.current, end, true);
        setFaceCue(run.cue);
      } else {
        run.status = run.separate && cue.index + 1 < cue.total ? 'between' : 'stopped';
        if (run.status === 'stopped') setFacePlaying(false);
        controller.current?.close(run.status === 'between');
      }
    } else if (cue.next && !cue.anticipate && age >= end - FACE_LEAD) {
      run.cue = { ...cue, anticipate: true };
      setFaceCue(run.cue);
    }
  };

  useLayoutEffect(() => {
    if (!stage.current || !path.current || !contour.current) return;
    const player = createPlayer(stage.current, path.current, contour.current, {
      cube: mode.id === 'cube', face: mode.id === 'face', initiallyOpen: mode.id === 'type', controls,
      onPhase: setPhase, onVisual: state => { visual.current = state; }, onContactSpeed,
      onFaceTime: mode.id === 'face' ? advanceFace : undefined,
      paintGift: gift.current ? createGiftPainter(gift.current) : undefined,
    });
    controller.current = player;
    return () => {
      player.destroy(); controller.current = null;
      clearTimeout(automaticClose.current);
    };
  }, [mode]);

  useLayoutEffect(() => {
    const root = stage.current;
    const box = root?.querySelector<HTMLElement>('[data-measure]');
    const intrinsic = root?.querySelector<HTMLElement>('[data-fit-source]');
    const nextFace = faceCue?.anticipate ? root?.querySelector<HTMLElement>('[data-fit-next]') : null;
    if (!root || !box) return;
    const measure = () => {
      if (intrinsic) {
        const style = getComputedStyle(box);
        const reserve = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const available = Math.max(1, contentLimit(root.clientWidth, controls.padding) - reserve);
        const naturalWidth = mode.id === 'face' ? intrinsic.offsetWidth : intrinsic.getBoundingClientRect().width;
        let scale = Math.min(1, available / Math.max(1, naturalWidth));
        root.style.setProperty('--readout-fit', String(scale));
        if (mode.id === 'face') {
          const upcoming = nextFace?.offsetWidth ?? 0;
          controller.current?.update(controls, Math.min(available, Math.max(naturalWidth, upcoming)) + reserve);
          return;
        }
        // Emoji and fallback glyphs can round differently when rendered at a smaller font size.
        if (mode.id === 'number') {
          for (let pass = 0; pass < 3; pass++) {
            const actual = box.getBoundingClientRect().width;
            if (actual <= available) break;
            scale *= Math.max(1, available - 1) / actual;
            root.style.setProperty('--readout-fit', String(scale));
          }
        }
      }
      controller.current?.update(controls, box.getBoundingClientRect().width);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (mode.id !== 'face') observer.observe(box);
    if (intrinsic) { observer.observe(intrinsic); observer.observe(root); }
    if (nextFace) observer.observe(nextFace);
    return () => observer.disconnect();
  }, [mode, controls, value, faceCue, typography]);

  useLayoutEffect(() => {
    const player = controller.current;
    if (!player) return;
    if (mode.id === 'type') {
      if (text.trim()) player.open(); else player.close();
    } else if (mode.id === 'number' && inputOpening.current) {
      inputOpening.current = false;
      if (signal.trim()) player.open(); else player.close();
    } else if (mode.id === 'face' && faceOpening.current && faceCue) {
      const linked = faceOpening.current === 'linked';
      faceOpening.current = null;
      player.open(linked, faceAccent(faceCue.entry));
    }
  }, [mode, signal, text, faceCue]);

  const setCloseTimer = (ms: number) => {
    clearTimeout(automaticClose.current);
    automaticClose.current = window.setTimeout(() => controller.current?.close(), ms);
  };
  const submitSignal = (raw: string) => {
    const clean = glyphs(raw).slice(0, 18).join('');
    setSignalDraft(clean);
    if (clean === signal) {
      if (clean.trim()) controller.current?.open();
    } else {
      inputOpening.current = true;
      setSignal(clean);
    }
    if (clean.trim()) setCloseTimer(2000);
    else { clearTimeout(automaticClose.current); controller.current?.close(); }
  };
  const openFaceCue = (cue: FaceCue, linked = false) => {
    stage.current?.style.setProperty('--face-clock', '0ms');
    faceOpening.current = linked ? 'linked' : 'start';
    setFaceCue(cue);
  };
  const startFaces = (request: FaceRequest) => {
    const cue = makeFaceCue(request, 0, ++faceSerial.current);
    facePlaylist.current = { ...request, cue, status: 'playing' };
    setFacePlaying(true);
    openFaceCue(cue);
  };
  const stopFaces = () => {
    faceQueue.current = null;
    if (facePlaylist.current) facePlaylist.current.status = 'stopped';
    setFacePlaying(false);
    if (controller.current?.phase === 'rest') {
      facePlaylist.current = null;
      setFaceCue(null);
    }
    controller.current?.close();
  };
  const playFaces = (entries: FaceEntry[], separate: boolean, showStage = false) => {
    const request = { entries: entries.filter(entry => entry.text.trim()), separate };
    if (!request.entries.length || !controller.current) return;
    if (showStage) stage.current?.scrollIntoView({ block: 'nearest' });
    if (controller.current.phase === 'rest') startFaces(request);
    else {
      stopFaces();
      faceQueue.current = request;
    }
  };

  useLayoutEffect(() => {
    if (mode.id !== 'face' || phase !== 'rest' || controller.current?.phase !== 'rest' || faceOpening.current) return;
    const next = faceQueue.current;
    faceQueue.current = null;
    if (next) startFaces(next);
    else {
      const run = facePlaylist.current;
      if (run?.status === 'between') {
        run.cue = makeFaceCue(run, run.cue.index + 1, ++faceSerial.current);
        run.status = 'playing';
        openFaceCue(run.cue, true);
        return;
      }
      if (run) { facePlaylist.current = null; setFaceCue(null); }
    }
  }, [mode, phase]);

  useEffect(() => {
    if (mode.id !== 'number') return;
    const keys = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]'))) return;
      if (event.key.trim() && glyphs(event.key).length === 1) {
        event.preventDefault();
        const next = `${controller.current?.phase === 'rest' ? '' : signal}${event.key}`;
        input.current?.focus({ preventScroll: true });
        submitSignal(next);
        requestAnimationFrame(() => input.current?.setSelectionRange(next.length, next.length));
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [mode.id, signal]);

  const interact = () => {
    const player = controller.current;
    if (!player) return;
    if (mode.id === 'type') { input.current?.focus({ preventScroll: true }); return; }
    if (mode.id === 'number') {
      if (player.phase === 'rest') submitSignal(signal.trim() ? signal : '88');
      else if (player.phase === 'open') { clearTimeout(automaticClose.current); player.close(); }
      return;
    }
    if (mode.id === 'face') {
      if (facePlaying || faceQueue.current) stopFaces();
      else if (player.phase === 'rest') playFaces(faces, separateFaces);
      return;
    }
    if (player.phase === 'open' || player.phase === 'opening') {
      clearTimeout(automaticClose.current); player.close(); return;
    }
    if (player.phase !== 'rest') return;
    if (mode.id === 'cube' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { player.align(); return; }
    player.open();
  };
  const label = mode.id === 'type' ? (en ? 'Edit text' : '编辑文字')
    : mode.id === 'face' ? (facePlaying ? (en ? 'Stop rotation' : '停止轮换') : (en ? 'Play rotation' : '播放轮换'))
      : phase === 'open' || phase === 'opening' ? (en ? 'Draw back' : '吸回') : (en ? 'Unfold' : '展开');
  const StageIcon = mode.id === 'face' ? (facePlaying ? Square : Play)
    : phase === 'open' && mode.id !== 'type' ? ArrowDownLeft : ArrowUpRight;
  return <>
    <div className={`canvas canvas-${mode.id}`} ref={stage} id={`scene-${mode.id}`} role="tabpanel" aria-labelledby={`tab-${mode.id}`} style={fit}>
      <div className="canvas-index" aria-hidden="true">0{modes.indexOf(mode) + 1} / 0{modes.length}</div>
      <div className="canvas-name" aria-hidden="true">{mode.label}</div>
      <Effects mode={mode} visual={visual} rotationAxis={rotationAxis} />
      {mode.id === 'face' && <FaceShow cue={faceCue} />}
      {mode.id === 'gift' && <div className="gift-field" data-measure aria-hidden="true" />}
      {mode.id === 'string' && <StringField playing={phase === 'open'} label={en ? 'Pluck the string' : '拨动弦线'} />}
      {mode.id === 'number' && <div className="effects reading reading-number" aria-hidden="true">
        <span className="fit-source" data-fit-source>{signal}</span><span className="signal-value" data-measure>{signal}</span>
      </div>}
      {mode.id === 'type' && <div className="effects reading"><span data-measure>{value}</span></div>}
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
      <button className="stage-hit" data-role="stage" type="button" onClick={interact} aria-label={label}
        aria-pressed={mode.id === 'type' ? undefined : mode.id === 'face' ? facePlaying : phase === 'open' || phase === 'opening'} />
      <button type="button" className="stage-action" onClick={interact} aria-label={label} title={label}>
        <StageIcon size={mode.id === 'face' ? 16 : 19} />
      </button>
    </div>
    {(mode.id === 'number' || mode.id === 'type') && <div className={`entry-row ${mode.id === 'number' ? 'entry-number' : ''}`}>
      {mode.id === 'number' ? <Hash size={17} aria-hidden="true" /> : <Brackets size={17} aria-hidden="true" />}
      <input ref={input} value={mode.id === 'number' ? signalDraft : value} inputMode="text" maxLength={mode.id === 'type' ? 100 : undefined} autoComplete="off" spellCheck={false}
        aria-label={mode.id === 'number' ? (en ? 'Characters' : '输入字符') : (en ? 'Text' : '输入文字')}
        placeholder={mode.id === 'number' ? 'A + 88' : (en ? 'Type here' : '写点什么')}
        onChange={event => mode.id === 'number' ? (composing.current ? setSignalDraft(event.target.value) : submitSignal(event.target.value)) : setText(event.target.value)}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={event => { composing.current = false; if (mode.id === 'number') submitSignal(event.currentTarget.value); }}
        onFocus={event => { if (mode.id === 'number' && controller.current?.phase === 'rest') event.target.select(); }}
        onKeyDown={event => { if (mode.id === 'number' && event.key === 'Enter' && !composing.current && !event.nativeEvent.isComposing) { clearTimeout(automaticClose.current); controller.current?.close(); } }} />
      <button type="button" className="reset-input" aria-label={en ? 'Reset' : '重置'} title={en ? 'Reset' : '重置'} onClick={() => {
        if (mode.id === 'number') submitSignal(''); else setText(startingText);
        input.current?.focus({ preventScroll: true });
      }}><RotateCcw size={16} /></button>
    </div>}
    {children}
    {mode.id === 'face' && <FaceEditor en={en} entries={faces} cue={faceCue} playing={facePlaying} onChange={onFacesChange}
      separate={separateFaces} onSeparateChange={onSeparateFacesChange}
      onPreview={entry => playFaces([entry], false, true)} onPlay={() => playFaces(faces, separateFaces, true)} onStop={stopFaces} />}
  </>;
}

function App() {
  const [active, change] = useState(0);
  const [padding, setPadding] = useState(defaultPadding);
  const [fontSizes, setFontSizes] = useState(defaultFontSizes);
  const [cubeReturnTime, setCubeReturnTime] = useState(DEFAULT_CONTROLS.cubeReturnTime);
  const [cubeContactSpeed, setCubeContactSpeed] = useState(DEFAULT_CONTROLS.cubeContactSpeed);
  const [cubeSpinDamping, setCubeSpinDamping] = useState(DEFAULT_CONTROLS.cubeSpinDamping);
  const [cubeSpeedCurve, setCubeSpeedCurve] = useState<CubeSpeedCurve>(DEFAULT_CONTROLS.cubeSpeedCurve);
  const [returnModels, setReturnModels] = useState(defaultReturnModels);
  const [returnSpeedLimits, setReturnSpeedLimits] = useState(defaultReturnSpeedLimits);
  const [cubeContactReport, setCubeContactReport] = useState<ContactSpeedReport>({ trajectoryPx: 0, selectedPx: 0, accelerationPx: 0 });
  const [typography, setTypography] = useState(defaultTypography);
  const [faces, setFaces] = useState(readFaces);
  const [separateFaces, setSeparateFaces] = useState(false);
  // The Z axis is the default interaction spin; controls still allow testing
  // alternate cube-local axes against the projected outline.
  const rotationAxis = useRef<RotationAxis>({ x: 0, y: 0, z: 1, visible: false });
  const [, setAxisVersion] = useState(0);
  const setAxis = (key: 'x' | 'y' | 'z', value: number) => {
    rotationAxis.current[key] = value;
    setAxisVersion(version => version + 1);
  };
  useEffect(() => saveFaces(faces), [faces]);
  const mode = modes[active];
  const controls = useMemo(() => ({ padding: padding[mode.id], fontSize: fontSizes[mode.id], cubeReturnTime, cubeContactSpeed, cubeSpinDamping, cubeSpeedCurve, returnModel: returnModels[mode.id], returnSpeedLimit: returnSpeedLimits[mode.id] }), [padding, fontSizes, cubeReturnTime, cubeContactSpeed, cubeSpinDamping, cubeSpeedCurve, returnModels, returnSpeedLimits, mode.id]);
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
    <StudyScene key={mode.id} mode={mode} controls={controls} typography={fontMode ? typography[fontMode] : undefined} rotationAxis={rotationAxis} onContactSpeed={setCubeContactReport}
      faces={faces} onFacesChange={setFaces} separateFaces={separateFaces} onSeparateFacesChange={setSeparateFaces}>
    <div className="settings">
      <label>{en ? 'Bracket padding' : '内容与括号间距'}
        <input type="range" min={8} max={64} step={1} value={controls.padding} onChange={event => setPadding({ ...padding, [mode.id]: event.currentTarget.valueAsNumber })} />
        <output>{controls.padding} px</output>
      </label>
      <label>{en ? 'Content font size' : '内容字号'}
        <input type="range" min={20} max={60} step={1} value={controls.fontSize} onChange={event => setFontSizes({ ...fontSizes, [mode.id]: event.currentTarget.valueAsNumber })} />
        <output>{controls.fontSize} px</output>
      </label>
      <label>{en ? 'Bracket return model' : '括号收回模型'}
        <select aria-label={en ? 'Bracket return model' : '括号收回模型'} value={controls.returnModel} onChange={event => {
          setReturnModels({ ...returnModels, [mode.id]: event.currentTarget.value as ReturnModel });
        }}>
          <option value="velocity-spring">M-1 · {en ? 'Kinetic spring' : '实际动能与阻尼'}</option>
          <option value="velocity-spring-2">M-2 · {en ? 'Limited-speed spring' : '限速动能与阻尼'}</option>
        </select>
      </label>
      {controls.returnModel === 'velocity-spring-2' && <label>{en ? 'Return speed limit' : '回程速度上限'}
        <input type="range" min={100} max={3000} step={10} value={controls.returnSpeedLimit} onChange={event => setReturnSpeedLimits({ ...returnSpeedLimits, [mode.id]: event.currentTarget.valueAsNumber })} />
        <output>{controls.returnSpeedLimit} u/s</output>
      </label>}
      {mode.id === 'cube' && <label>{en ? 'Cube return time' : 'Cube 收回时长'}
        <input type="range" min={300} max={1200} step={50} value={controls.cubeReturnTime} onChange={event => setCubeReturnTime(event.currentTarget.valueAsNumber)} />
        <output>{controls.cubeReturnTime} ms</output>
      </label>}
      {mode.id === 'cube' && controls.returnModel === 'velocity-spring' && <label>{en ? 'Contact speed override / side' : '每侧接触速度覆盖'}
        <input type="range" min={0} max={1200} step={10} value={controls.cubeContactSpeed} onChange={event => setCubeContactSpeed(event.currentTarget.valueAsNumber)} />
        <output>{controls.cubeContactSpeed ? `${controls.cubeContactSpeed} px/s` : `${en ? 'Auto' : '自动'} · ${cubeContactReport.selectedPx.toFixed(0)} px/s`}</output>
      </label>}
      {mode.id === 'cube' && <label>{en ? 'Cube spin damping' : '立方体转速阻尼'}
        <input type="range" min={25} max={200} step={5} value={controls.cubeSpinDamping} onChange={event => setCubeSpinDamping(event.currentTarget.valueAsNumber)} />
        <output>{controls.cubeSpinDamping}%</output>
      </label>}
      {mode.id === 'cube' && controls.returnModel === 'velocity-spring' && <label>{en ? 'Contact speed model' : '接触速度模型'}
        <select aria-label={en ? 'Contact speed model' : '接触速度模型'} value={controls.cubeSpeedCurve} onChange={event => setCubeSpeedCurve(event.currentTarget.value as CubeSpeedCurve)}>
          <option value="trajectory">{en ? 'Actual bracket trajectory' : '括号轨迹实际速度'}</option>
          <option value="linear-fit">{en ? 'Global linear fit' : '整体线性拟合'}</option>
          <option value="linear-points">{en ? 'Measured linear' : '锚点分段线性'}</option>
          <option value="smooth">{en ? 'Smooth curve' : '平滑曲线'}</option>
        </select>
      </label>}
      <button type="button" title={en ? 'Reset settings' : '恢复默认参数'} aria-label={en ? 'Reset settings' : '恢复默认参数'} className="reset-input" onClick={() => {
        setPadding({ ...padding, [mode.id]: defaultPadding[mode.id] }); setFontSizes({ ...fontSizes, [mode.id]: defaultFontSizes[mode.id] }); setCubeReturnTime(DEFAULT_CONTROLS.cubeReturnTime); setCubeContactSpeed(DEFAULT_CONTROLS.cubeContactSpeed); setCubeSpinDamping(DEFAULT_CONTROLS.cubeSpinDamping); setCubeSpeedCurve(DEFAULT_CONTROLS.cubeSpeedCurve);
        setReturnModels({ ...returnModels, [mode.id]: defaultReturnModels[mode.id] });
        setReturnSpeedLimits({ ...returnSpeedLimits, [mode.id]: defaultReturnSpeedLimits[mode.id] });
        if (fontMode) setTypography({ ...typography, [fontMode]: defaultTypography[fontMode] });
      }}><RotateCcw size={16} /></button>
      {mode.id === 'cube' && <div className="axis-controls" aria-label={en ? 'Cube rotation axis' : '立方体旋转轴'}>
        {(['x', 'y', 'z'] as const).map(key => <label key={key}>{en ? `Axis ${key.toUpperCase()}` : `旋转轴 ${key.toUpperCase()}`}
          <input type="range" min={-1} max={1} step={0.1} value={rotationAxis.current[key]} onChange={event => setAxis(key, event.currentTarget.valueAsNumber)} />
          <output>{rotationAxis.current[key].toFixed(1)}</output>
        </label>)}
        <label className="axis-visibility">
          <input type="checkbox" checked={rotationAxis.current.visible ?? false} onChange={event => {
            rotationAxis.current.visible = event.currentTarget.checked;
            setAxisVersion(version => version + 1);
          }} />
          {en ? 'Show XYZ axes' : '显示 XYZ 坐标轴'}
        </label>
      </div>}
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
    </StudyScene>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
