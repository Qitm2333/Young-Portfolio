import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { projectCaseUrl } from '../../../src/data/projectResources';
import { Stream } from '../inline-notes/stream';
import { Orbit } from '../inline-notes/orbit';
import { Christmas } from '../inline-notes/christmas';
import { Words } from './Words';
import { WeekdayEdition } from './WeekdayEdition';
import { ArrayEdition } from './ArrayEdition';
import { ColumnEdition } from './ColumnEdition';
import { FreeEdition } from './FreeEdition';
import { CurvedEdition } from './CurvedEdition';
import { KineticEdition } from './KineticEdition';
import { GrowthEdition } from './GrowthEdition';
import { GROWTH_STEP, GROWTH_STEP_MIN, GROWTH_STEP_MAX, growthStep } from './growthScore';
import { RadialEdition } from './RadialEdition';
import type { KineticStudy } from './kineticScore';
import type { CurveStudy } from './curvedField';
import type { RadialStudy } from './radialScore';
import '../inline-notes/style.css';
import './style.css';

const PLATES = [
  { id: 'christmas', title: 'A little wish', number: '00', page: 5, backup: true },
  { id: 'column', title: 'In our own time', number: '00', page: 7, backup: true },
  { id: 'words', title: 'In between', number: '01', page: 1, backup: false },
  { id: 'stream', title: 'In motion', number: '02', page: 2, backup: false },
  { id: 'weekdays', title: 'If / Else', number: '03', page: 3, backup: false },
  { id: 'orbit', title: 'In orbit', number: '04', page: 4, backup: false },
  { id: 'array', title: 'In waves', number: '05', page: 6, backup: false },
  { id: 'density', title: 'Make room', number: '06', page: 8, backup: false },
  { id: 'free', title: 'Let it drift', number: '07', page: 9, backup: false },
  { id: 'closer', title: 'All at once', number: '08', page: 10, backup: false },
  { id: 'growth', title: 'One more thing', number: '10', page: 12, backup: false },
  { id: 'radial', title: 'Another angle', number: '11', page: 13, backup: false },
] as const;
const STREAM_COPY = 'Coffee, and nowhere else to be.\nA little daydream, a little room.\nLet the afternoon take its time.\nFollow a butterfly, somewhere.\nNothing urgent, nothing missing.\nLeave a little room for things to grow.\nThe moon, and the long way back.';
const STREAM_EMPHASIS = ['coffee', 'room', 'time', 'somewhere', 'nothing', 'grow', 'moon'];
const params = new URLSearchParams(location.search);
const exportFrames = params.get('export') === 'frames';
const capture = params.get('capture') === '1' || exportFrames;
// Display order can change without breaking saved recording URLs.
const requestedPage = Math.floor(Number(params.get('page'))) || 1;
// The retired 09 URL opens its original motion inside the combined 08.
const matchedPage = PLATES.findIndex(plate => plate.page === (requestedPage === 11 ? 10 : requestedPage));
const initialPage = matchedPage < 0 ? PLATES.findIndex(plate => plate.page === 1) : matchedPage;
const initialTime = Math.max(0, Math.min(30000, Number(params.get('time')) || 0));
type Format = 'portrait' | 'landscape';
type Palette = 'olive' | 'mint';
type OrbitStudy = 'original' | CurveStudy;
const ORBIT_STUDIES = [
  { id: 'arc', label: '04-A', title: 'Off the page' },
  { id: 'wave', label: '04-B', title: 'Soft currents' },
  { id: 'eddy', label: '04-C', title: 'Another way around' },
  { id: 'original', label: '04', title: '原版' },
] as const;
const KINETIC_STUDIES = [
  { id: 'closer', label: '08-A', title: 'All at once' },
  { id: 'relay', label: '08-B', title: 'Out of line' },
] as const;
const RADIAL_STUDIES = [
  { id: 'spin', label: '11-A', title: 'Another angle' },
  { id: 'piston', label: '11-B', title: 'In and out' },
] as const;
const PALETTES = [
  { id: 'olive', label: '橄榄绿', colors: ['#58782e', '#454a3f', '#fafaf7'] },
  { id: 'mint', label: '薄荷 × 明黄', colors: ['#2bce90', '#ffd45c', '#f5f1ee'] },
] as const;
function savedPalette(): Palette {
  const requested = params.get('palette');
  if (requested === 'olive' || requested === 'mint') return requested;
  try { return localStorage.getItem('little-ice-edition-palette') === 'mint' ? 'mint' : 'olive'; }
  catch { return 'olive'; }
}

function Frame({ page, format, paused, ready, seek, revision, copySeed, randomText, randomEmoji, orbitStudy, kineticStudy, radialStudy, growthInterval }: {
  page: number; format: Format; paused: boolean; ready: boolean; seek: number; revision: number;
  copySeed: number; randomText: boolean; randomEmoji: boolean; orbitStudy: OrbitStudy; kineticStudy: KineticStudy; radialStudy: RadialStudy;
  growthInterval: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [onscreen, setOnscreen] = useState(true);
  const width = format === 'portrait' ? 1080 : 1440;
  const height = format === 'portrait' ? 1440 : 1080;
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useLayoutEffect(() => {
    const node = host.current!;
    const measure = () => setScale(node.clientWidth / width);
    const observer = new ResizeObserver(measure); observer.observe(node); measure();
    const visibility = new IntersectionObserver(([entry]) => setOnscreen(entry.isIntersecting)); visibility.observe(node);
    return () => { observer.disconnect(); visibility.disconnect(); };
  }, [width]);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const stopped = paused || !onscreen;
  const shared = { active: true, paused: stopped, reduced, seek, initialTime: seek, capture: true, onPause() {}, reviewing: false, onSeek() {} };
  const plate = PLATES[page];
  return <div className="motion-frame" ref={host} style={{ aspectRatio: `${width} / ${height}` }}>
    <article className={`motion-plate is-${plate.id === 'words' ? 'inline' : plate.id} is-capture format-${format}`} data-plate={plate.id} aria-label={plate.title}
      style={{ width, height, transform: `scale(${scale})`, visibility: ready && scale ? 'visible' : 'hidden' } as CSSProperties}>
      <div className="plate-scene" key={`${page}-${format}-${revision}-${orbitStudy}-${kineticStudy}-${radialStudy}`}>
        {ready && plate.id === 'words' && <Words paused={stopped} reduced={reduced} seek={seek} />}
        {ready && plate.id === 'stream' && <Stream passage={STREAM_COPY} emphasis={STREAM_EMPHASIS} seed={21} paused={stopped} reduced={reduced} editing={false} active initialTime={seek} seek={seek} />}
        {ready && plate.id === 'weekdays' && <WeekdayEdition {...shared} />}
        {ready && plate.id === 'orbit' && (orbitStudy === 'original' ? <Orbit {...shared} initialPaper edition />
          : <CurvedEdition study={orbitStudy} width={width} height={height} paused={stopped} reduced={reduced} seek={seek} />)}
        {ready && plate.id === 'christmas' && <Christmas {...shared} fontFamily="Weekday Mono" />}
        {ready && plate.id === 'array' && <ArrayEdition width={width} height={height} paused={stopped} reduced={reduced} seek={seek} />}
        {ready && plate.id === 'column' && <ColumnEdition width={width} height={height} paused={stopped} reduced={reduced} seek={seek} />}
        {ready && plate.id === 'density' && <ColumnEdition width={width} height={height} paused={stopped} reduced={reduced} seek={seek} surrounded copySeed={copySeed} randomText={randomText} randomEmoji={randomEmoji} />}
        {ready && plate.id === 'free' && <FreeEdition width={width} height={height} paused={stopped} reduced={reduced} seek={seek} copySeed={copySeed} randomText={randomText} randomEmoji={randomEmoji} />}
        {ready && plate.id === 'closer' && <KineticEdition study={kineticStudy} width={width} height={height} paused={stopped} reduced={reduced} seek={seek} />}
        {ready && plate.id === 'growth' && <GrowthEdition width={width} height={height} paused={stopped} reduced={reduced} seek={seek} interval={growthInterval} />}
        {ready && plate.id === 'radial' && <RadialEdition study={radialStudy} width={width} height={height} paused={stopped} reduced={reduced} seek={seek} />}
      </div>
    </article>
  </div>;
}

function App() {
  const [page, setPage] = useState(initialPage);
  const plate = PLATES[page];
  const hasCopyControls = plate.id === 'density' || plate.id === 'free';
  const needsThin = !plate.backup;
  const [format, setFormat] = useState<Format>(params.get('format') === 'landscape' ? 'landscape' : 'portrait');
  const [palette, setPalette] = useState<Palette>(savedPalette);
  const [paused, setPaused] = useState(exportFrames || params.get('paused') === '1');
  const [seek, setSeek] = useState(initialTime);
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [thinReady, setThinReady] = useState(false);
  const [copySeed, setCopySeed] = useState(() => (Number(params.get('copySeed')) | 0) || 17);
  const [randomText, setRandomText] = useState(params.get('randomText') !== '0');
  const [randomEmoji, setRandomEmoji] = useState(params.get('randomEmoji') !== '0');
  const [orbitStudy, setOrbitStudy] = useState<OrbitStudy>(() => ORBIT_STUDIES.find(study => study.id === params.get('orbit'))?.id ?? 'arc');
  const [kineticStudy, setKineticStudy] = useState<KineticStudy>(() => requestedPage === 11 || params.get('kinetic') === 'relay' ? 'relay' : 'closer');
  const [radialStudy, setRadialStudy] = useState<RadialStudy>(params.get('radial') === 'piston' ? 'piston' : 'spin');
  const [growthInterval, setGrowthInterval] = useState(() => params.has('growthInterval') ? growthStep(Number(params.get('growthInterval'))) : GROWTH_STEP);
  useEffect(() => {
    let live = true;
    void Promise.all([document.fonts.load('300 66px "Weekday Mono"'), document.fonts.load('italic 300 66px "Weekday Mono"')])
      .then(() => document.fonts.ready).then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!needsThin || thinReady) return;
    let live = true;
    void Promise.all([document.fonts.load('100 48px "Edition Thin"'), document.fonts.load('italic 100 48px "Edition Thin"')])
      .then(() => { if (live) setThinReady(true); });
    return () => { live = false; };
  }, [needsThin, thinReady]);
  const sceneReady = ready && (!needsThin || thinReady);
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('page', String(plate.page));
    if (format === 'landscape') url.searchParams.set('format', format); else url.searchParams.delete('format');
    url.searchParams.set('palette', palette);
    if (plate.id === 'orbit') url.searchParams.set('orbit', orbitStudy); else url.searchParams.delete('orbit');
    if (plate.id === 'closer' && kineticStudy === 'relay') url.searchParams.set('kinetic', kineticStudy); else url.searchParams.delete('kinetic');
    if (plate.id === 'radial' && radialStudy === 'piston') url.searchParams.set('radial', radialStudy); else url.searchParams.delete('radial');
    if (plate.id === 'growth') url.searchParams.set('growthInterval', String(growthInterval)); else url.searchParams.delete('growthInterval');
    if (hasCopyControls) {
      url.searchParams.set('copySeed', String(copySeed));
      url.searchParams.set('randomText', randomText ? '1' : '0');
      url.searchParams.set('randomEmoji', randomEmoji ? '1' : '0');
    } else ['copySeed', 'randomText', 'randomEmoji'].forEach(key => url.searchParams.delete(key));
    history.replaceState(null, '', url);
    try { localStorage.setItem('little-ice-edition-palette', palette); } catch { /* The URL also preserves the selection. */ }
  }, [page, format, palette, copySeed, randomText, randomEmoji, orbitStudy, kineticStudy, radialStudy, growthInterval]);
  const changeGrowthInterval = (value: number) => {
    setGrowthInterval(growthStep(value));
    setSeek(0);
    setRevision(value => value + 1);
  };
  const restart = () => { setSeek(0); setRevision(value => value + 1); setPaused(false); };
  const select = (next: number) => { setPage(next); setSeek(0); setRevision(value => value + 1); };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
      if (event.code === 'Space') { event.preventDefault(); setPaused(value => !value); }
      if (event.code === 'KeyR') restart();
      if (event.code === 'ArrowRight') select((page + 1) % PLATES.length);
      if (event.code === 'ArrowLeft') select((page + PLATES.length - 1) % PLATES.length);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [page]);
  const record = `?page=${plate.page}&capture=1&palette=${palette}${format === 'landscape' ? '&format=landscape' : ''}${plate.id === 'orbit' ? `&orbit=${orbitStudy}` : ''}${plate.id === 'closer' && kineticStudy === 'relay' ? '&kinetic=relay' : ''}${plate.id === 'radial' && radialStudy === 'piston' ? '&radial=piston' : ''}${plate.id === 'growth' ? `&growthInterval=${growthInterval}` : ''}${hasCopyControls ? `&copySeed=${copySeed}&randomText=${randomText ? 1 : 0}&randomEmoji=${randomEmoji ? 1 : 0}` : ''}`;
  return <main className={`motion-edition${capture ? ' edition-capture' : ''}${exportFrames ? ' edition-frame-export' : ''} edition-${format}`} data-ready={sceneReady} data-palette={palette}
    style={exportFrames ? { width: format === 'portrait' ? 2160 : 2880 } : undefined}>
    {!capture && <>
      <header className="edition-top"><a href={projectCaseUrl('torras-little-ice')} className="edition-back">↖ Little Ice <span>/ Studies & extensions</span></a>
        <a className="edition-study-link" href="../inline-notes/index.html">互动实验 ↗</a></header>
      <div className="edition-intro"><div><p className="edition-kicker">MOTION EDITION / 01</p><h1>Between the words<span>.</span></h1></div>
        <div className="edition-tools"><div className="edition-formats" aria-label="画幅比例">
          <button aria-pressed={format === 'portrait'} onClick={() => setFormat('portrait')}>3:4 <span>竖版</span></button>
          <button aria-pressed={format === 'landscape'} onClick={() => setFormat('landscape')}>4:3 <span>横版</span></button>
        </div><a href={record} target="_blank" rel="noreferrer">录制画面 ↗</a></div></div>
      <nav className="edition-plates" aria-label="动效图版">{PLATES.map((plate, index) => <button key={plate.id} data-backup={plate.backup || undefined} aria-current={page === index ? 'page' : undefined} onClick={() => select(index)}><span>{plate.number}</span>{plate.title}{plate.backup && <small>backup</small>}</button>)}</nav>
      {plate.id === 'orbit' && <nav className="edition-studies" aria-label="04 构图实验">{ORBIT_STUDIES.map(study => <button key={study.id} aria-pressed={orbitStudy === study.id}
        onClick={() => { setOrbitStudy(study.id); setSeek(0); setRevision(value => value + 1); }}><span>{study.label}</span>{study.title}</button>)}</nav>}
      {plate.id === 'closer' && <nav className="edition-studies" aria-label="08 入退场方式">{KINETIC_STUDIES.map(study => <button key={study.id} aria-pressed={kineticStudy === study.id}
        onClick={() => { setKineticStudy(study.id); setSeek(0); setRevision(value => value + 1); }}><span>{study.label}</span>{study.title}</button>)}</nav>}
      {plate.id === 'radial' && <nav className="edition-studies" aria-label="11 动作方式">{RADIAL_STUDIES.map(study => <button key={study.id} aria-pressed={radialStudy === study.id}
        onClick={() => { setRadialStudy(study.id); setSeek(0); setRevision(value => value + 1); }}><span>{study.label}</span>{study.title}</button>)}</nav>}
    </>}
    <div className="edition-stage"><Frame page={page} format={format} paused={paused} ready={sceneReady} seek={seek} revision={revision} copySeed={copySeed} randomText={randomText} randomEmoji={randomEmoji} orbitStudy={orbitStudy} kineticStudy={kineticStudy} radialStudy={radialStudy} growthInterval={growthInterval} /></div>
    {!capture && <>
      <div className="edition-transport"><div><button aria-label={paused ? '播放' : '暂停'} onClick={() => setPaused(value => !value)}>{paused ? '▷' : 'Ⅱ'}</button><button onClick={restart}>重播 ↻</button></div>
        <div className="edition-seek"><label htmlFor="plate-timeline">取帧</label><input id="plate-timeline" type="range" aria-label="逐帧时间轴" min="0" max="30000" step="1" value={seek} onChange={event => { setSeek(Number(event.target.value)); setPaused(true); }} /><input className="edition-time" type="number" aria-label="取帧时间（秒）" min="0" max="30" step="0.016" value={Number((seek / 1000).toFixed(3))} onChange={event => { setSeek(Math.max(0, Math.min(30000, Number(event.target.value) * 1000))); setPaused(true); }} /><span>s</span></div>
        <span className="edition-size">{format === 'portrait' ? '1080 × 1440' : '1440 × 1080'}</span></div>
      {plate.id === 'growth' && <div className="edition-growth-controls" role="group" aria-label="One more thing 节奏">
        <label htmlFor="growth-interval">弹出间隔</label>
        <input id="growth-interval" type="range" aria-label="弹出间隔" min={GROWTH_STEP_MIN} max={GROWTH_STEP_MAX} step="50" value={growthInterval}
          onChange={event => changeGrowthInterval(Number(event.target.value))} />
        <input type="number" aria-label="弹出间隔（毫秒）" min={GROWTH_STEP_MIN} max={GROWTH_STEP_MAX} step="50" value={growthInterval}
          onChange={event => changeGrowthInterval(Number(event.target.value))} /><span>ms</span>
        <small>本次开始展开 → 下一次开始展开</small>
      </div>}
      {hasCopyControls && <div className="edition-copy-controls" role="group" aria-label="文字与 Emoji 随机组合">
        <label><input type="checkbox" checked={randomText} onChange={event => setRandomText(event.target.checked)} />随机文案</label>
        <label><input type="checkbox" checked={randomEmoji} onChange={event => setRandomEmoji(event.target.checked)} />随机 Emoji</label>
        <button disabled={!randomText && !randomEmoji} onClick={() => setCopySeed(value => value === 2147483647 ? 1 : value + 1)}>换一组 ↻</button>
      </div>}
      <div className="edition-palette" role="group" aria-label="颜色方案"><span>配色</span>
        {PALETTES.map(option => <button key={option.id} aria-pressed={palette === option.id} onClick={() => setPalette(option.id)}>
          <span className="palette-swatches" aria-hidden="true">{option.colors.map(color => <i key={color} style={{ background: color }} />)}</span>
          {option.label}
        </button>)}
      </div>
      <footer className="edition-status"><span>{sceneReady ? '字体已就绪' : '字体准备中…'}</span><span>Space 暂停 · R 重播 · ← → 翻页</span></footer>
    </>}
    {exportFrames && <aside aria-label="逐帧导出控制" style={{ position: 'fixed', left: 12, top: 16, width: 140, zIndex: 10, fontSize: 12 }}>
      <label htmlFor="export-time">导出时间（毫秒）</label>
      <input id="export-time" type="number" aria-label="导出时间（毫秒）" min="0" max="30000" step="any" value={seek}
        style={{ display: 'block', width: 130, marginTop: 8, padding: 6, border: '1px solid #89907f' }}
        onChange={event => { setSeek(Math.max(0, Math.min(30000, Number(event.target.value)))); setPaused(true); }} />
      <button onClick={() => window.scrollTo(0, 0)}>导出上半帧</button>
      <button onClick={() => window.scrollTo(0, document.documentElement.scrollHeight - window.innerHeight)}>导出下半帧</button>
    </aside>}
  </main>;
}

// Keep the existing root when Vite updates this standalone entry in place.
const root = (import.meta.hot?.data.root as ReturnType<typeof createRoot> | undefined)
  ?? createRoot(document.getElementById('root')!);
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<App />);
