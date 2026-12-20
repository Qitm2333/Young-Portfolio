import { isPaper, PaperPrint, paperPeriod, paperPreview } from './PaperPrint';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { projectCaseUrl, projectResourceUrl } from '../../../src/data/projectResources';
import { trainColors } from './TrainColors';
import { Study, studies, obsoleted } from './Studies';
import { nightPalettes, printPalettes, sixSecondOverprint, strands, type OverprintTimeline } from './Night';
import { archivedLayouts, isArchivedLayout, layouts, posterLabel } from './Overprint';
import { WishTree, wishPeriod, wishes } from './WishTree';
import '../inline-notes/style.css';
import '../motion-edition/style.css';
import './style.css';

const query = new URLSearchParams(location.search);
const lang = query.get('lang') === 'zh' ? 'zh' : 'en';
const zh = lang === 'zh';
document.documentElement.lang = zh ? 'zh-CN' : 'en';
const skies = [
  { id: 'moon', label: 'A', zh: '金色月牙', en: 'Golden moon' },
  { id: 'clouds', label: 'B', zh: '云与星', en: 'Clouds & stars' },
] as const;
const trainScenes = [
  { id: 'village', zh: '雪夜村庄', en: 'Snow village' },
  { id: 'alpine', zh: '雪峰缆车', en: 'Alpine cableway' },
  { id: 'fair', zh: '冬日游园', en: 'Frost fair' },
  { id: 'whale', zh: '鲸息冰湾', en: 'Whale bay' },
  { id: 'arches', zh: '潮汐拱廊', en: 'Tidal arches' },
  { id: 'suspension', zh: '星索大桥', en: 'Star suspension' },
  { id: 'midnight', zh: '零点花火', en: 'Midnight bloom' },
  { id: 'windows', zh: '万家灯火', en: 'Lit windows' },
  { id: 'fireworks', zh: '站台烟花', en: 'Platform fireworks' },
  { id: 'harbor', zh: '高架与海', en: 'Bridge & harbor' },
  { id: 'city', zh: '冬日城市', en: 'Winter city' },
] as const;
const capture = query.get('capture') === '1';
const catalogue = [...studies, ...obsoleted];
const requested = query.get('study');
const initialPrint = printPalettes.find(p => p.id === query.get('palette'));
// Keep earlier study=code&palette=print|paper links on their original palette.
const initialStudy = requested === 'code' && query.get('palette') === 'spark-print' ? 'overprint'
  : requested === 'code' && initialPrint ? 'print' : requested;
const initial = Math.max(0, catalogue.findIndex(item => item.id === initialStudy));
const overprintPalettes = [printPalettes[0], nightPalettes.find(p => p.id === 'halo')!] as const;
const start = query.has('time') ? Math.min(30000, Math.max(0, Number(query.get('time')) || 0)) : capture || initialStudy === 'overprint' ? 0 : 3080;
const media = matchMedia('(prefers-reduced-motion: reduce)');

const hasTimeline = (id: string) => !isArchivedLayout(id);
// D and E preview a six-second excerpt, not a rescaled animation cycle.
const usesBaseClip = (id: string) => id === 'closer' || id === 'current';
const overprintPeriod = (id: string, mode: OverprintTimeline) =>
  mode === '6s' && hasTimeline(id) && !usesBaseClip(id) ? sixSecondOverprint.period : paperPeriod(id);
const previewFrames = 360;
const frameMs = sixSecondOverprint.period / previewFrames;

function App() {
  const [ready, setReady] = useState(false);
  const [landscape, setLandscape] = useState(query.get('format') === 'landscape');
  const [paused, setPaused] = useState(query.get('paused') === '1');
  const [reduced, setReduced] = useState(media.matches);
  const [active, setActive] = useState(initial);
  const selected = catalogue[active];
  const archived = active >= studies.length;
  const train = selected.id === 'train';
  const [sky, setSky] = useState(() => skies.find(s => s.id === query.get('sky')) ?? skies[1]);
  const [trainColor, setTrainColor] = useState(() => trainColors.find(color => color.id === query.get('palette')) ?? trainColors[0]);
  const [trainScene, setTrainScene] = useState(() => trainScenes.find(s => s.id === query.get('scene')) ?? trainScenes[0]);
  const print = selected.id === 'print';
  const overprint = selected.id === 'overprint';
  const [timelineMode, setTimelineMode] = useState<OverprintTimeline>(() => query.get('timeline') === '6s' ? '6s' : 'base');
  const [layout, setLayout] = useState(() => [...layouts, ...archivedLayouts].find(l => l.id === query.get('layout')) ?? layouts[0]);
  const archivedLayout = isArchivedLayout(layout.id);
  const night = selected.id === 'code' || print || overprint;
  const palettes = overprint ? overprintPalettes : print ? printPalettes : nightPalettes;
  const [colors, setColors] = useState({
    code: initialStudy === 'overprint' ? 'pine' : nightPalettes.find(p => p.id === query.get('palette'))?.id ?? 'pine',
    print: initialPrint?.id ?? 'print',
    overprint: initialStudy === 'overprint' && query.get('palette') === 'halo' ? 'halo' : 'print',
  });
  const family = overprint ? 'overprint' : print ? 'print' : 'code';
  const palette = palettes.find(p => p.id === colors[family])!;
  const skylight = selected.id === 'code' || (overprint && palette.id === 'halo');
  const linkPalette = night && (!overprint || skylight);
  const showTimeline = overprint && hasTimeline(layout.id);
  const compactTimeline = showTimeline && timelineMode === '6s';
  const clip = compactTimeline && usesBaseClip(layout.id);
  const [ended, setEnded] = useState(false);
  const playhead = useRef<HTMLInputElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  // Read the artwork clock directly; do not re-render the SVG on every tick.
  const showTime = useCallback((ms: number) => {
    if (clip && ms >= sixSecondOverprint.period) setEnded(true);
    const frame = Math.min(previewFrames - 1, Math.floor(ms / frameMs + 1e-6));
    if (playhead.current) playhead.current.valueAsNumber = frame;
    if (readout.current) readout.current.value = (frame * frameMs / 1000).toFixed(2) + 's';
  }, [clip]);
  const period = overprint ? overprintPeriod(layout.id, timelineMode) : wishPeriod(night);
  const isWish = selected.id === 'wish' || night;
  const [wish, setWish] = useState(Math.floor(start / period) % wishes.length);
  const [scene, setScene] = useState({ time: start, revision: 0 });
  const nextLabel = zh ? '下一份祝福' : 'Next wish';
  const jump = (time: number) => {
    setEnded(false);
    setScene(prev => ({ time, revision: prev.revision + 1 }));
  };
  const scrub = (frame: number) => {
    const time = wish * period + frame * frameMs;
    setEnded(false);
    setPaused(true);
    // Reuse the snow simulation while seeking. A repeated seek after playback
    // needs a fresh clock if the previous seek prop is still identical.
    setScene(prev => ({ time, revision: prev.revision + Number(prev.time === time && !paused) }));
  };
  const changeTimeline = (mode: OverprintTimeline) => {
    if (mode === timelineMode) return;
    setTimelineMode(mode);
    jump(wish * overprintPeriod(layout.id, mode));
  };
  const chooseLayout = (item: typeof layout) => {
    if (item === layout) return;
    setLayout(item);
    const nextPeriod = overprintPeriod(item.id, timelineMode);
    jump(wish * nextPeriod + (paused ? paperPreview(item.id, 3300) : 0));
  };
  const select = (index: number) => {
    setActive(index);
    setWish(0);
    const preview = catalogue[index].id === 'overprint' ? paperPreview(layout.id, 3300) : 3300;
    jump(paused ? preview : 0);
  };
  const step = (delta: number) => {
    const first = archived ? studies.length : 0;
    const count = archived ? obsoleted.length : studies.length;
    select(first + (active - first + delta + count) % count);
  };
  const next = () => {
    const step = overprint && isPaper(layout.id) ? wish + 1 : (wish + 1) % wishes.length;
    const preview = overprint ? paperPreview(layout.id, 3000) : 3000;
    jump(step * period + (paused ? preview : 0));
  };
  const restart = () => { setPaused(false); jump(isWish ? wish * period : 0); };
  const togglePlayback = () => ended ? restart() : setPaused(value => !value);
  useEffect(() => {
    const fonts = ['300 48px "Weekday Mono"', '100 48px "Edition Thin"'].flatMap(font => [font, 'italic ' + font]);
    void Promise.allSettled(fonts.map(font => document.fonts.load(font))).then(() => setReady(true));
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('a,button,[role="button"]')) return;
      if (event.code === 'Space' && !reduced) { event.preventDefault(); togglePlayback(); }
      if (event.code === 'KeyR' && !reduced) restart();
      if (event.target instanceof HTMLInputElement) return;
      if (event.code === 'ArrowRight') step(1);
      if (event.code === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [active, layout, wish, paused, reduced, period, ended]);
  useEffect(() => {
    if (capture) return;
    const url = new URL(location.href);
    url.searchParams.set('study', selected.id);
    url.searchParams.set('format', landscape ? 'landscape' : 'portrait');
    if (train) url.searchParams.set('sky', sky.id);
    else url.searchParams.delete('sky');
    if (train && trainScene.id !== 'village') url.searchParams.set('scene', trainScene.id);
    else url.searchParams.delete('scene');
    if (train) url.searchParams.set('palette', trainColor.id);
    else if (linkPalette) url.searchParams.set('palette', palette.id);
    else url.searchParams.delete('palette');
    if (overprint && layout.id !== 'tree') url.searchParams.set('layout', layout.id);
    else url.searchParams.delete('layout');
    if (compactTimeline) url.searchParams.set('timeline', '6s');
    else url.searchParams.delete('timeline');
    url.searchParams.delete('burst');
    history.replaceState(null, '', url);
  }, [selected, landscape, linkPalette, palette, train, sky, trainScene, trainColor, overprint, layout, compactTimeline]);
  const format = landscape ? 'landscape' : 'portrait';
  const record = new URLSearchParams({ lang, capture: '1', format, study: selected.id, time: String(isWish ? wish * period : 0) });
  if (overprint && layout.id !== 'tree') record.set('layout', layout.id);
  if (compactTimeline) record.set('timeline', '6s');
  if (train) record.set('sky', sky.id);
  if (train && trainScene.id !== 'village') record.set('scene', trainScene.id);
  if (linkPalette) record.set('palette', palette.id);
  if (train) record.set('palette', trainColor.id);
  const tones = night ? {
    '--edition-paper': palette.paper, '--edition-accent': palette.edge, '--edition-ink': palette.ink,
    '--glint': palette.light, '--lit': palette.accent, '--snow': palette.snow,
  } as React.CSSProperties : undefined;
  return <main data-train-color={train ? trainColor.id : undefined} style={tones} data-color={night ? palette.id : undefined} data-skylight={skylight || undefined} className={'motion-edition festive edition-' + format + (capture ? ' edition-capture' : '')} data-study={selected.id} data-sky={train ? sky.id : undefined} data-night={night} data-timeline={compactTimeline ? '6s' : undefined} data-ready={ready}>
    {!capture && <>
      <header className="edition-top">
        <a className="edition-back" href={projectCaseUrl('torras-little-ice')}>↖ Little Ice <span>/ Studies & extensions</span></a>
        <a className="edition-study-link" href={projectResourceUrl('little-ice-motion-edition', lang)!}>Motion edition ↗</a>
      </header>
      <div className="edition-intro">
        <div><p className="edition-kicker">CHRISTMAS EDITION / 2026</p><h1>Between the words<span>.</span></h1></div>
        <div className="edition-tools">
          <div className="edition-formats">
            <button aria-pressed={!landscape} onClick={() => setLandscape(false)}>3:4 <span>{zh ? '竖版' : 'Portrait'}</span></button>
            <button aria-pressed={landscape} onClick={() => setLandscape(true)}>4:3 <span>{zh ? '横版' : 'Landscape'}</span></button>
          </div>
          <a href={'?' + record} target="_blank" rel="noreferrer">{zh ? '录制画面' : 'Capture'} ↗</a>
        </div>
      </div>
    </>}
    <div className="edition-stage">
      {!capture && <nav className="study-tabs" aria-label={zh ? '圣诞习作' : 'Christmas studies'}>
        {studies.map((item,i) => <button key={item.id} onClick={() => select(i)} aria-current={active === i ? 'page' : undefined}>
          <span>{item.number}</span>{item[lang]}</button>)}
      </nav>}
      <article className="motion-frame motion-plate" aria-label={overprint ? posterLabel(layout.id, wish) : isWish ? (night ? strands : wishes)[wish].join(' ') : selected[lang]}>
        {ready && !isWish && <Study id={selected.id} key={scene.revision} landscape={landscape} paused={paused} reduced={reduced} seek={scene.time} trainScene={trainScene.id} />}
        {ready && isWish && (overprint && isPaper(layout.id) ? <PaperPrint key={scene.revision} layout={layout.id} landscape={landscape} skylight={skylight}
          paused={paused || ended} reduced={reduced} seek={scene.time} period={period}
          clipDuration={clip ? sixSecondOverprint.period : undefined} onTime={clip || (compactTimeline && !capture) ? showTime : undefined} onWish={setWish} next={next} label={nextLabel} /> : <WishTree layout={overprint ? layout.id : 'tree'} night={night} print={print} overprint={overprint} skylight={skylight} timeline={compactTimeline ? '6s' : 'base'}
          onTime={compactTimeline && !capture ? showTime : undefined} key={scene.revision} landscape={landscape} paused={paused} reduced={reduced}
          seek={scene.time} onWish={setWish} next={next} label={nextLabel} />)}
      </article>
      {train && !capture && <div className="sky-options" role="group" aria-label={zh ? '天空' : 'Sky'}>
        {skies.map(s => <button key={s.id} aria-pressed={s === sky} onClick={() => setSky(s)}>
          <span>{s.label}</span>{s[lang]}
        </button>)}
      </div>}
      {train && !capture && <div className="scene-options" role="group" aria-label={zh ? '列车场景' : 'Train scene'}>
        {trainScenes.map(s => <button key={s.id} aria-pressed={s === trainScene} onClick={() => setTrainScene(s)}>{s[lang]}</button>)}
      </div>}
      {train && !capture && <div className="train-colors" role="group" aria-label={zh ? '列车配色' : 'Train palette'}>
        {trainColors.map(color => <button key={color.id} aria-pressed={color === trainColor} onClick={() => setTrainColor(color)}>
          <i aria-hidden="true" style={{ background: color.swatch }} />{color[lang]}
        </button>)}
      </div>}
      {showTimeline && !capture && <div className="timeline-options" role="group" aria-label={zh ? '临时时间轴' : 'Temporary timeline'}>
        <button aria-pressed={!compactTimeline} onClick={() => changeTimeline('base')}>{zh ? '原版' : 'Base'}</button>
        <button aria-pressed={compactTimeline} onClick={() => changeTimeline('6s')}>{zh ? '6 秒测试' : '6s test'}</button>
        {compactTimeline && <>
          <input ref={playhead} type="range" min={0} max={previewFrames - 1} defaultValue={0} disabled={reduced}
            aria-label={zh ? '预览帧（每秒 60 帧）' : 'Preview frame at 60 fps'} onInput={e => scrub(e.currentTarget.valueAsNumber)} />
          <output ref={readout} aria-live="off" />
        </>}
      </div>}
      {overprint && !capture && <div className="tree-colors poster-options" role="group" aria-label={zh ? '套印构图与配色' : 'Composition and palette'}>
        {layouts.map(item => <button key={item.id} aria-pressed={item === layout} onClick={() => chooseLayout(item)}><span>{item.key}</span>{item[lang]}</button>)}
        <div className="poster-palettes" role="group" aria-label={zh ? '配色' : 'Palette'}>
          {overprintPalettes.map((p, i) => <button key={p.id} aria-pressed={p === palette} onClick={() => setColors({ ...colors, overprint: p.id })}>
            <i aria-hidden="true" style={{ backgroundColor: p.paper, color: p.accent, borderColor: p.edge }}>{i ? 'B' : 'A'}</i>{p[lang]}
          </button>)}
        </div>
      </div>}
      {night && !overprint && !capture && <div className="tree-colors" role="group" aria-label={zh ? '配色' : 'Palette'}>
        {palettes.map(p => <button key={p.id} aria-pressed={p === palette} onClick={() => setColors({ ...colors, [family]: p.id })}>
          <i aria-hidden="true" style={{background:p.paper, color:p.accent, borderColor:p.edge}}>*</i>{p[lang]}
        </button>)}
      </div>}
      {!capture && <footer className="edition-transport">
        {isWish ? <div><span>0{wish + 1} / 03</span><button onClick={next}>{nextLabel} →</button></div> : <div><span>{selected.number} / {archived ? '99' : studies[studies.length - 1].number}</span><button onClick={() => step(1)}>{zh ? '下一张' : 'Next study'} →</button></div>}
        {!reduced && <div><button onClick={togglePlayback}>{paused || ended ? (zh ? '播放' : 'Play') : (zh ? '暂停' : 'Pause')}</button>
          <button onClick={restart}>{zh ? '重播' : 'Replay'}</button></div>}
      </footer>}
      {!capture && <details className="study-archive" open={archived || (overprint && archivedLayout)}>
        <summary>99-obsoleted</summary>
        <nav aria-label={zh ? '已归档的尝试' : 'Archived studies'}>
          {obsoleted.map((item, i) => <button key={item.id} onClick={() => select(studies.length + i)}
            aria-current={selected.id === item.id ? 'page' : undefined}>{item.number}　{item[lang]}</button>)}
        </nav>
        {overprint && <nav aria-label={zh ? '已归档的套印构图' : 'Archived compositions'}>
          {archivedLayouts.map(item => <button key={item.id} onClick={() => chooseLayout(item)} aria-current={layout.id === item.id ? 'page' : undefined}>{item.number}　{item[lang]}</button>)}
        </nav>}
      </details>}
    </div>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
