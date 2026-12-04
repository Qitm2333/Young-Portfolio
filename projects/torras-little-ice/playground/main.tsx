import { useCallback, useLayoutEffect, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownLeft, ArrowUpLeft, ArrowUpRight, AudioWaveform, Box, Brackets, Gift, Play, RotateCcw, Smile, Square } from 'lucide-react';
import { projectCaseUrl, projectResourceUrl } from '../../../src/data/projectResources';
import { createPlayer, DEFAULT_CONTROLS, type ContactSpeedReport, type Controls, type ReturnModel, type Phase, type Visual } from './player';
import type { CubeSpeedCurve } from './cubeSpin';
import { StringField, type StringFieldHandle } from './StringField';
import { createGiftPainter, GiftScene } from './GiftScene';
import { FACE_LEAD, FaceEditor, FaceShow, faceAccent, faceDuration, glyphs, readFaces, saveFaces, type FaceCue, type FaceEntry } from './Faces';
import type { RotationAxis } from './cube';
import { measureFaceContent } from './faceGeometry';
import './style.css';

const en = new URLSearchParams(location.search).get('lang') === 'en';
const lang = en ? 'en' : 'zh';
document.documentElement.lang = en ? 'en' : 'zh-CN';
document.title = en ? 'Little Ice · Bracket playground' : '小冰块 · 括号实验';

const modes = [
  { id: 'gift', label: en ? 'Gift' : '礼物', icon: Gift },
  { id: 'text', label: en ? 'Text' : '文字', icon: Brackets },
  { id: 'face', label: en ? 'Face' : '表情', icon: Smile },
  { id: 'cube', label: en ? 'Cube' : '方块', icon: Box },
  { id: 'string', label: en ? 'String' : '拨弦', icon: AudioWaveform },
] as const;
type Mode = typeof modes[number];
const startingText = en ? 'Hello, little ice.' : '你好，小冰块。';
const randomCopy = en ? [
  'Hi!', '01:23', 'A little pause.', 'Stay curious.', 'One more idea ✨',
  'Small things, big feelings.', 'Let your thoughts wander.', 'Nothing to do. Nowhere to rush.',
  'Today feels like a good day to try something new.', 'A tiny space for a very long train of thought.',
] : [
  '嗨！', '01:23', '发会儿呆。', '今天也好奇。', '灵感 +1 ✨',
  '装下一点小快乐。', '让想法出去散散步。', '不用赶路，慢慢来就好。',
  '今天适合试试那些一直想做的小事。', '给偶尔跑得很远的念头，留一个小小的位置。',
];
const pickRandomCopy = (previous: string) => {
  const choices = randomCopy.filter(copy => copy !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
};
const initialVisual: Visual = { width: 640, height: 400, scale: .35, fit: 1, phase: 'rest', handoff: null, handoffSpeed: 0, cubeSpinDamping: DEFAULT_CONTROLS.cubeSpinDamping / 100, contactSpeedPx: 0, inheritedSpeedPx: 0, bracketVelocityPx: 0, bracketAccelerationPx: 0, content: 0, reveal: 0, alignment: 0, cube: 1, stretch: 0, openness: 0 };
const defaultPadding: Record<Mode['id'], number> = { gift: 32, text: 64, face: 32, cube: 64, string: 32 };
const defaultFontSizes = Object.fromEntries(modes.map(mode => [mode.id, mode.id === 'text' || mode.id === 'face' ? 20 : DEFAULT_CONTROLS.fontSize])) as Record<Mode['id'], number>;
const defaultReturnModels = Object.fromEntries(modes.map(mode => [mode.id, DEFAULT_CONTROLS.returnModel])) as Record<Mode['id'], ReturnModel>;
const defaultReturnSpeedLimits = Object.fromEntries(modes.map(mode => [mode.id, mode.id === 'cube' || mode.id === 'face' ? 3000 : DEFAULT_CONTROLS.returnSpeedLimit])) as Record<Mode['id'], number>;
const typefaces = [
  ['neo', 'Helvetica Neue', '"Helvetica Neue", "PingFang SC", Arial, sans-serif'],
  ['avenir', 'Avenir Next', '"Avenir Next", "PingFang SC", system-ui, sans-serif'],
  ['system', en ? 'System Sans' : '系统黑体', 'system-ui, "PingFang SC", sans-serif'],
  ['serif', en ? 'Georgia / Song' : 'Georgia / 宋体', 'Georgia, "Songti SC", "Noto Serif CJK SC", serif'],
  ['mono', 'Monospace', 'ui-monospace, "SF Mono", "PingFang SC", monospace'],
] as const;
type TypeStyle = { family: typeof typefaces[number][0]; weight: number };
const defaultTypography: TypeStyle = { family: 'neo', weight: 200 };
type TextOptions = { autoClose: boolean; holdDuration: number; randomText: boolean };
const defaultTextOptions: TextOptions = { autoClose: true, holdDuration: 2000, randomText: false };
const MAX_TEXT_GLYPHS = 100;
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

function StudyScene({ mode, controls, typography, textOptions, faces, onFacesChange, separateFaces, onSeparateFacesChange, rotationAxis, onContactSpeed, children }: {
  mode: Mode; controls: Controls; typography?: TypeStyle; textOptions: TextOptions; faces: FaceEntry[]; onFacesChange: (faces: FaceEntry[]) => void;
  separateFaces: boolean; onSeparateFacesChange: (separate: boolean) => void; rotationAxis: { current: RotationAxis };
  onContactSpeed: (report: ContactSpeedReport) => void; children: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const contour = useRef<SVGGElement>(null);
  const gift = useRef<SVGGElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const string = useRef<StringFieldHandle>(null);
  const automaticClose = useRef<number>(0);
  const controller = useRef<ReturnType<typeof createPlayer> | null>(null);
  const visual = useRef<Visual>(initialVisual);
  const facePlaylist = useRef<FaceRun | null>(null);
  const faceQueue = useRef<FaceRequest | null>(null);
  const faceSerial = useRef(0);
  const [phase, setPhase] = useState<Phase>('rest');
  const [textEntry, setTextEntry] = useState({ value: '', serial: 0 });
  const [textDraft, setTextDraft] = useState('');
  const [faceCue, setFaceCue] = useState<FaceCue | null>(null);
  const [facePlaying, setFacePlaying] = useState(false);
  const shapeId = useId();
  const value = textEntry.value;
  const fit = { '--font-size': `${controls.fontSize}px`, '--readout-family': typefaces.find(([id]) => id === typography?.family)?.[2],
    '--readout-weight': typography?.weight } as CSSProperties;
  const faceOpening = useRef<'start' | 'linked' | null>(null);
  const composing = useRef(false);
  const randomWasEnabled = useRef(false);
  const submitText = useCallback((raw: string) => {
    const clean = glyphs(raw).slice(0, MAX_TEXT_GLYPHS).join('');
    setTextDraft(clean);
    // Replaying unchanged text is an explicit request too; measurements depend
    // only on its value, while this serial restarts playback and the idle timer.
    setTextEntry(previous => ({ value: clean, serial: previous.serial + 1 }));
  }, []);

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

  const reboundFace = () => {
    const run = facePlaylist.current;
    if (!run || run.status !== 'between') return;
    run.cue = makeFaceCue(run, run.cue.index + 1, ++faceSerial.current);
    run.status = 'playing';
    stage.current?.style.setProperty('--face-clock', '0ms');
    setFaceCue(run.cue);
    return faceAccent(run.cue.entry);
  };

  useLayoutEffect(() => {
    if (!stage.current || !path.current || !contour.current) return;
    const player = createPlayer(stage.current, path.current, contour.current, {
      cube: mode.id === 'cube', face: mode.id === 'face', elasticWidth: mode.id === 'text' || mode.id === 'face', initiallyOpen: false, controls,
      onPhase: setPhase, onVisual: state => { visual.current = state; }, onContactSpeed,
      onFaceTime: mode.id === 'face' ? advanceFace : undefined,
      onFaceRebound: mode.id === 'face' ? reboundFace : undefined,
      paintGift: gift.current ? createGiftPainter(gift.current) : undefined,
      paintString: mode.id === 'string' ? state => string.current?.paint(state) : undefined,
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
      // Measure before scene transforms: padding changes the complete natural
      // composition, then the player fits content and brackets together.
      if (intrinsic) {
        const style = getComputedStyle(box);
        const reserve = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
        const naturalWidth = Math.max(intrinsic.offsetWidth, nextFace?.offsetWidth ?? 0);
        controller.current?.update(controls, mode.id === 'face' ? measureFaceContent(box, Boolean(faceCue?.anticipate)) : naturalWidth + reserve,
          mode.id === 'face' ? measureFaceContent(box, false, true) : undefined);
      } else {
        controller.current?.update(controls, box.offsetWidth);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (mode.id !== 'face') observer.observe(box);
    if (intrinsic) { observer.observe(intrinsic); observer.observe(root); }
    if (nextFace) observer.observe(nextFace);
    return () => observer.disconnect();
  }, [mode, controls, value, faceCue, typography, faces]);

  useLayoutEffect(() => {
    const player = controller.current;
    if (!player) return;
    if (mode.id === 'face' && faceOpening.current && faceCue) {
      const linked = faceOpening.current === 'linked';
      faceOpening.current = null;
      player.open(linked, faceAccent(faceCue.entry));
    }
  }, [mode, faceCue]);

  useLayoutEffect(() => {
    if (mode.id !== 'text') return;
    clearTimeout(automaticClose.current);
    if (!textEntry.value.trim()) {
      controller.current?.close();
      return;
    }
    controller.current?.open();
    if (textOptions.autoClose) {
      automaticClose.current = window.setTimeout(() => controller.current?.close(), textOptions.holdDuration);
    }
    return () => clearTimeout(automaticClose.current);
  }, [mode, textEntry, textOptions.autoClose, textOptions.holdDuration]);

  useLayoutEffect(() => {
    const enabled = mode.id === 'text' && textOptions.randomText;
    if (enabled && !randomWasEnabled.current) submitText(pickRandomCopy(value));
    randomWasEnabled.current = enabled;
  }, [mode.id, textOptions.randomText, value, submitText]);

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
    if (mode.id !== 'text') return;
    const keys = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable]'))) return;
      if (event.key.trim() && glyphs(event.key).length === 1) {
        event.preventDefault();
        const replace = textOptions.autoClose && controller.current?.phase === 'rest';
        const next = `${replace ? '' : value}${event.key}`;
        input.current?.focus({ preventScroll: true });
        submitText(next);
        requestAnimationFrame(() => {
          const field = input.current;
          if (field) field.setSelectionRange(field.value.length, field.value.length);
        });
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [mode.id, value, textOptions.autoClose]);

  const interact = () => {
    const player = controller.current;
    if (!player) return;
    if (mode.id === 'text') {
      if (player.phase === 'rest') submitText(textOptions.randomText ? pickRandomCopy(value) : value.trim() ? value : startingText);
      else if (player.phase === 'open' || player.phase === 'opening') { clearTimeout(automaticClose.current); player.close(); }
      return;
    }
    if (mode.id === 'face') {
      if (facePlaying || faceQueue.current) stopFaces();
      else if (player.phase === 'rest') playFaces(faces, separateFaces);
      return;
    }
    if (player.phase === 'open' || player.phase === 'opening') {
      clearTimeout(automaticClose.current);
      if (mode.id === 'string' && player.phase === 'open' && string.current?.prepareClose(release => player.releaseString(release))) return;
      player.close(); return;
    }
    if (player.phase !== 'rest') return;
    if (mode.id === 'cube' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { player.align(); return; }
    player.open();
  };
  const label = mode.id === 'face' ? (facePlaying ? (en ? 'Stop rotation' : '停止轮换') : (en ? 'Play rotation' : '播放轮换'))
      : phase === 'open' || phase === 'opening' ? (en ? 'Draw back' : '吸回') : (en ? 'Unfold' : '展开');
  const StageIcon = mode.id === 'face' ? (facePlaying ? Square : Play)
    : phase === 'open' ? ArrowDownLeft : ArrowUpRight;
  return <>
    <div className={`canvas canvas-${mode.id}`} ref={stage} id={`scene-${mode.id}`} role="tabpanel" aria-labelledby={`tab-${mode.id}`} style={fit}>
      <div className="canvas-index" aria-hidden="true">0{modes.indexOf(mode) + 1} / 0{modes.length}</div>
      <div className="canvas-name" aria-hidden="true">{mode.label}</div>
      <Effects mode={mode} visual={visual} rotationAxis={rotationAxis} />
      {mode.id === 'face' && <FaceShow cue={faceCue} layoutEntries={faces} />}
      {mode.id === 'gift' && <div className="gift-field" data-measure aria-hidden="true" />}
      {mode.id === 'string' && <StringField ref={string} playing={phase === 'open'} label={en ? 'Pluck the string' : '拨动弦线'}
        dropLabel={en ? 'Drop a block' : '落下一块积木'} hint={en ? 'Tap above to drop · Drag the string' : '点击上方落下积木 · 拖动弦线'}
        onPull={offset => controller.current?.pullString(offset)} />}
      {mode.id === 'text' && <div className="effects reading reading-text" aria-hidden="true">
        <span className="fit-source" data-fit-source>{value}</span><span className="signal-value" data-measure>{value}</span>
      </div>}
      <svg className="outline" aria-hidden="true">
        <defs><path ref={path} id={shapeId} /></defs>
        <g ref={contour}>
          <g className="contour-ink" mask={mode.id === 'gift' ? `url(#${shapeId}-bow-mask)` : undefined}><use href={`#${shapeId}`} /><use href={`#${shapeId}`} transform="rotate(180)" /></g>
          {mode.id === 'face' && <g className="eyes" fill="currentColor" stroke="none">
            <g className="eye eye-a"><rect x="-8.5" y="-14" width="17" height="28" rx="8.5" /></g>
            <g className="eye eye-b"><rect x="-8.5" y="-14" width="17" height="28" rx="8.5" /></g>
          </g>}
        </g>
        {mode.id === 'gift' && <GiftScene ref={gift} maskId={`${shapeId}-bow-mask`} />}
      </svg>
      <button className="stage-hit" data-role="stage" type="button" onClick={interact} aria-label={label}
        aria-pressed={mode.id === 'face' ? facePlaying : phase === 'open' || phase === 'opening'} />
      <button type="button" className="stage-action" onClick={interact} aria-label={label} title={label}>
        <StageIcon size={mode.id === 'face' ? 16 : 19} />
      </button>
    </div>
    {mode.id === 'text' && <div className="entry-row">
      <Brackets size={17} aria-hidden="true" />
      <input ref={input} value={textDraft} inputMode="text" autoComplete="off" spellCheck={false}
        aria-label={en ? 'Text' : '输入文字'} placeholder={en ? 'Type here · A + 88' : '写点什么 · A + 88'}
        onChange={event => composing.current ? setTextDraft(event.target.value) : submitText(event.target.value)}
        onCompositionStart={() => { composing.current = true; clearTimeout(automaticClose.current); }}
        onCompositionEnd={event => { composing.current = false; submitText(event.currentTarget.value); }}
        onFocus={event => { if (textOptions.autoClose && controller.current?.phase === 'rest') event.target.select(); }}
        onKeyDown={event => { if (event.key === 'Enter' && !composing.current && !event.nativeEvent.isComposing) { clearTimeout(automaticClose.current); controller.current?.close(); } }} />
      <button type="button" className="reset-input" aria-label={en ? 'Reset' : '重置'} title={en ? 'Reset' : '重置'} onClick={() => {
        submitText('');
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
  const [stringReturnTime, setStringReturnTime] = useState(DEFAULT_CONTROLS.stringReturnTime);
  const [stringClearReturnTime, setStringClearReturnTime] = useState(DEFAULT_CONTROLS.stringClearReturnTime);
  const [cubeReturnTime, setCubeReturnTime] = useState(DEFAULT_CONTROLS.cubeReturnTime);
  const [cubeContactSpeed, setCubeContactSpeed] = useState(DEFAULT_CONTROLS.cubeContactSpeed);
  const [cubeSpinDamping, setCubeSpinDamping] = useState(DEFAULT_CONTROLS.cubeSpinDamping);
  const [cubeSpeedCurve, setCubeSpeedCurve] = useState<CubeSpeedCurve>(DEFAULT_CONTROLS.cubeSpeedCurve);
  const [returnModels, setReturnModels] = useState(defaultReturnModels);
  const [returnSpeedLimits, setReturnSpeedLimits] = useState(defaultReturnSpeedLimits);
  const [cubeContactReport, setCubeContactReport] = useState<ContactSpeedReport>({ trajectoryPx: 0, selectedPx: 0, accelerationPx: 0 });
  const [typography, setTypography] = useState(defaultTypography);
  const [textOptions, setTextOptions] = useState(defaultTextOptions);
  const [faces, setFaces] = useState(readFaces);
  const [separateFaces, setSeparateFaces] = useState(true);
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
  const controls = useMemo(() => ({ padding: padding[mode.id], fontSize: fontSizes[mode.id], stringReturnTime, stringClearReturnTime, cubeReturnTime, cubeContactSpeed, cubeSpinDamping, cubeSpeedCurve, returnModel: returnModels[mode.id], returnSpeedLimit: returnSpeedLimits[mode.id] }), [padding, fontSizes, stringReturnTime, stringClearReturnTime, cubeReturnTime, cubeContactSpeed, cubeSpinDamping, cubeSpeedCurve, returnModels, returnSpeedLimits, mode.id]);
  const fontMode = mode.id === 'text';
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
    <StudyScene key={mode.id} mode={mode} controls={controls} typography={fontMode ? typography : undefined} textOptions={textOptions} rotationAxis={rotationAxis} onContactSpeed={setCubeContactReport}
      faces={faces} onFacesChange={setFaces} separateFaces={separateFaces} onSeparateFacesChange={setSeparateFaces}>
    <div className="settings">
      <label>{en ? 'Bracket padding' : '内容与括号间距'}
        <input type="range" min={0} max={64} step={1} value={controls.padding} onChange={event => setPadding({ ...padding, [mode.id]: event.currentTarget.valueAsNumber })} />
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
      {mode.id === 'text' && <>
        <label className="text-toggle face-toggle">
          <input type="checkbox" role="switch" checked={textOptions.randomText} onChange={event => setTextOptions({ ...textOptions, randomText: event.currentTarget.checked })} />
          {en ? 'Random text' : '随机文案'}
        </label>
        <label className="text-toggle face-toggle">
          <input type="checkbox" role="switch" checked={textOptions.autoClose} onChange={event => setTextOptions({ ...textOptions, autoClose: event.currentTarget.checked })} />
          {en ? 'Auto close' : '自动收回'}
        </label>
        {textOptions.autoClose && <label>{en ? 'Pause before closing' : '输入停顿后收回'}
          <input type="range" min={500} max={10000} step={100} value={textOptions.holdDuration} onChange={event => setTextOptions({ ...textOptions, holdDuration: event.currentTarget.valueAsNumber })} />
          <output>{(textOptions.holdDuration / 1000).toFixed(1)} s</output>
        </label>}
      </>}
      {mode.id === 'string' && <label>{en ? 'String return time' : 'String 收回时长'}
        <input type="range" min={300} max={2000} step={50} value={controls.stringReturnTime} onChange={event => setStringReturnTime(event.currentTarget.valueAsNumber)} />
        <output>{controls.stringReturnTime} ms</output>
      </label>}
      {mode.id === 'string' && <label>{en ? 'After clearing return time' : '弹出方块后收回时长'}
        <input type="range" min={300} max={2000} step={50} value={controls.stringClearReturnTime} onChange={event => setStringClearReturnTime(event.currentTarget.valueAsNumber)} />
        <output>{controls.stringClearReturnTime} ms</output>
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
        setPadding({ ...padding, [mode.id]: defaultPadding[mode.id] }); setFontSizes({ ...fontSizes, [mode.id]: defaultFontSizes[mode.id] }); setStringReturnTime(DEFAULT_CONTROLS.stringReturnTime); setStringClearReturnTime(DEFAULT_CONTROLS.stringClearReturnTime); setCubeReturnTime(DEFAULT_CONTROLS.cubeReturnTime); setCubeContactSpeed(DEFAULT_CONTROLS.cubeContactSpeed); setCubeSpinDamping(DEFAULT_CONTROLS.cubeSpinDamping); setCubeSpeedCurve(DEFAULT_CONTROLS.cubeSpeedCurve);
        setReturnModels({ ...returnModels, [mode.id]: defaultReturnModels[mode.id] });
        setReturnSpeedLimits({ ...returnSpeedLimits, [mode.id]: defaultReturnSpeedLimits[mode.id] });
        if (fontMode) { setTypography(defaultTypography); setTextOptions(defaultTextOptions); }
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
        <label>{en ? 'Typeface' : '字体'}<select aria-label={en ? 'Typeface' : '字体'} value={typography.family} onChange={event => {
          const family = event.currentTarget.value as TypeStyle['family'];
          setTypography(old => ({ ...old, family }));
        }}>{typefaces.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>{en ? 'Weight' : '字重'}<select aria-label={en ? 'Weight' : '字重'} value={typography.weight} onChange={event => {
          const weight = Number(event.currentTarget.value);
          setTypography(old => ({ ...old, weight }));
        }}>{[[200, en ? 'Thin' : '纤细'], [300, en ? 'Light' : '细体'], [400, en ? 'Regular' : '常规'], [500, en ? 'Medium' : '中等'], [600, en ? 'Semibold' : '半粗']].map(([weight, name]) => <option key={weight} value={weight}>{name}</option>)}</select></label>
      </div>}
    </div>
    </StudyScene>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
