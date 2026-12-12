import { CRADLES, initialCradle } from './cradle';
import { ThreadArtwork, THREAD_DURATION } from './ThreadArtwork';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Pause, Play, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { useEmbedSize } from '../../project-embeds/shared/useEmbedSize';
import { Glyph } from './Glyph';
import { FreeArtwork } from './FreeArtwork';
import { DEFAULT_GROWTH, type GrowthSettings } from './free/GrowthSimulation';
import { Experiments } from './Experiments';
import { SYMBOL_STUDIES, initialSymbolStudy, type SymbolStudy, type StrandMode } from './strands/studies';
import { STRAND_FONTS, STRAND_ACCENTS, initialFont, initialAccent, type StrandFont, type StrandAccent } from './strands/fonts';
import { SlackFeedArtwork } from './SlackFeedArtwork';
import { slackCycleDuration, DEFAULT_SLACK_FEED, slackFeedSettings, type SlackFeedSettings } from './strands/SlackFeedSimulation';
import { SlackFeedControls } from './SlackFeedControls';
import { PhraseStrandArtwork } from './PhraseStrandArtwork';
import { STUDIES, initialStudy, type Study } from './studies';
import { Paper, PrintDefinitions } from './Print';
import { HangingLetters, HangingTypography } from './HangingTypography';
import { HangingSpace } from './HangingSpace';
import { HangingStudies } from './hanging/HangingStudies';
import { defaultSettings, DURATION, HANGING_VARIATIONS, initialVariation, type StudySettings, type HangingVariation } from './hanging/variations';
import { DEFAULT_PHYSICS, ropeSettings, PHYSICS_CONTROLS, PHYSICS_HELP, WIND_CONTROLS, PHYSICS_STORAGE_KEY, type RopeSettings } from './hanging/physics';
import { defaultStudyWind, loadRopeSettings, loadWillowMass, loadWindStudies, normalizeStudyWind, normalizeWillowMass, normalizeWindStudies, WIND_STORAGE_KEY, WILLOW_ENDPOINT_MASS, WILLOW_MASS_STORAGE_KEY, WILLOW_WIND_SCALE, type StudyWind } from './hanging/settings';
import { ORIGINAL, PALETTES, pieceHeight, randomStrand, hangingBaseY, hangingX, FORMATS, compositionScale, COMPOSITIONS, type Composition, type Format, type Motion, type Strand } from './score';
import './style.css';

const params = new URLSearchParams(location.search);
const embedded = params.has('embedId');
const initialLanguage = params.get('lang') !== 'en';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const modes: Motion[] = ['breeze', 'wave', 'breathe'];
const endpointControl = PHYSICS_CONTROLS.find(control => control.key === 'endMass')!;

function App() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [zh, setZh] = useState(initialLanguage);
  const [format, setFormat] = useState<Format>(params.get('format') === 'portrait' ? 'portrait' : 'landscape');
  const size = FORMATS[format];
  const [study, setStudy] = useState<Study>(initialStudy(params.get('study')));
  const [cradle, setCradle] = useState(() => initialCradle(params.get('cradle')));
  const isThread = study === 'cradle' || study === 'wrap' || study === 'unwind';
  const [hanging, setHanging] = useState<HangingVariation>(initialVariation(params.get('hanging')));
  const [phraseText, setPhraseText] = useState(params.get('phrase') ?? 'a little room to grow');
  const [symbolStudy, setSymbolStudy] = useState<SymbolStudy>(initialSymbolStudy(params.get('strand')));
  const [strandMode, setStrandMode] = useState<StrandMode>(params.get('strandMode') === 'turbulence' ? 'turbulence' : 'scroll');
  const [strandFont, setStrandFont] = useState<StrandFont>(initialFont(params.get('font')));
  const [strandAccent, setStrandAccent] = useState<StrandAccent>(initialAccent(params.get('accent')));
  const [strandFontScale, setStrandFontScale] = useState(() => Math.max(.65, Math.min(1.5, Number(params.get('fontSize')) || 1)));
  const isSpool = symbolStudy === 'spool';
  const initialRate = Math.max(.2, Math.min(4, Number(params.get('strandRate')) || 1));
  const [slackRate, setSlackRate] = useState(initialRate);
  const [scrollRate, setScrollRate] = useState(Math.min(2, initialRate));
  const [strandRate, setStrandRate] = symbolStudy !== 'phrase' ? [slackRate, setSlackRate] : [scrollRate, setScrollRate];
  const [slack, setSlack] = useState(() => {
    let stored: Partial<SlackFeedSettings> = {};
    try { stored = JSON.parse(localStorage.getItem('loose-connections-slack-material-v1') ?? '{}') ?? {}; } catch { /* Storage unavailable. */ }
    const query = Object.fromEntries(Object.keys(DEFAULT_SLACK_FEED).flatMap(key => {
      const value = (isSpool ? params.get('spool.' + key) : null) ?? params.get('slack.' + key);
      return value === null ? [] : [[key, key === 'clamped' ? value !== '0' : Number(value)]];
    }));
    return slackFeedSettings({ ...stored, ...query });
  });
  const strandDuration = slackCycleDuration(strandRate);
  const [slackGuides, setSlackGuides] = useState(false);
  function changeMaterial(value: SlackFeedSettings) {
    setSlack(slackFeedSettings(value));
    replay();
  }
  const [rope, setRope] = useState<RopeSettings>(() => loadRopeSettings(localStorage, params));
  const [willowMass, setWillowMass] = useState(() => loadWillowMass(localStorage, params));
  const [windByVariation, setWindByVariation] = useState(() => loadWindStudies(localStorage, params, hanging));
  const [strandWind, setStrandWind] = useState<StudyWind>(() => {
    let stored: unknown;
    try { stored = JSON.parse(localStorage.getItem('loose-connections-strand-wind-v1') ?? 'null'); } catch { /* Use Willow's current tuning. */ }
    const overrides = Object.fromEntries(['strength', ...WIND_CONTROLS.map(control => control.key)].flatMap(key => {
      const value = params.get(`strandWind.${key}`); return value !== null && Number.isFinite(Number(value)) ? [[key, Number(value)]] : [];
    }));
    return normalizeStudyWind({ ...windByVariation.willow, ...(stored && typeof stored === 'object' ? stored : {}), ...overrides }, 'willow');
  });
  const strandPhysics = useMemo(() => ({ ...DEFAULT_PHYSICS, ...rope, ...strandWind, endMass: willowMass }), [rope, strandWind, willowMass]);
  const windSettings = windByVariation[hanging];
  const wind = windSettings.strength;
  const physics = useMemo(() => ({ ...DEFAULT_PHYSICS, ...rope, ...windSettings, ...(hanging === 'willow' ? { endMass: willowMass } : {}) }), [rope, windSettings, hanging, willowMass]);
  function setStudyWind(update: Partial<StudyWind>) {
    setWindByVariation(previous => ({ ...previous, [hanging]: { ...previous[hanging], ...update } }));
  }
  function setWind(strength: number) { setStudyWind({ strength }); }
  const [settingsByVariation, setSettingsByVariation] = useState<Record<HangingVariation, StudySettings>>(() => {
    const defaults = defaultSettings(hanging);
    const number = (name: string, fallback: number, min: number, max: number) => { const value = params.get(name); return value !== null && Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback; };
    return {
      ...Object.fromEntries(HANGING_VARIATIONS.map(item => [item.id, defaultSettings(item.id)])),
      [hanging]: { angle: number('view', defaults.angle, -45, 45), focus: number('focus', defaults.focus, -450, 450), depth: number('dof', defaults.depth, 0, 100), mist: number('mist', defaults.mist, 0, 100), rotation: number('spin', defaults.rotation, -10, 10), growthRate: number('growth', defaults.growthRate, .2, 3), facing: number('facing', defaults.facing, 0, 100), nearBlur: params.get('nearBlur') !== '0' },
    } as Record<HangingVariation, StudySettings>;
  });
  const studySettings = settingsByVariation[hanging];
  function setStudySettings(update: StudySettings | ((previous: StudySettings) => StudySettings)) {
    setSettingsByVariation(previous => ({ ...previous, [hanging]: typeof update === 'function' ? update(previous[hanging]) : update }));
  }
  const [seek, setSeek] = useState({ time: 0, revision: 0 });
  const [playhead, setPlayhead] = useState(0);
  const [baseline, setBaseline] = useState(params.get('baseline') !== '0');
  const [lettering, setLettering] = useState(params.get('letters') !== '0');
  const [typography, setTypography] = useState(params.get('type') !== '0');
  const [softLight, setSoftLight] = useState(params.get('glow') !== '0');
  const [composition, setComposition] = useState<Composition>(params.get('study') === 'slices' ? 'touch' : COMPOSITIONS.includes(params.get('composition') as Composition) ? params.get('composition') as Composition : 'drift');
  const [motion, setMotion] = useState<Motion>('breeze');
  const [freeSettings, setFreeSettings] = useState<GrowthSettings>(() => {
    const read = (key: keyof GrowthSettings, min: number, max: number) => { const value = params.get(`free.${key}`); return value !== null && Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : DEFAULT_GROWTH[key]; };
    return { rate: read('rate', .2, 3), attraction: read('attraction', 0, 100), softness: read('softness', 0, 100), density: read('density', 0, 100) };
  });
  const [palette, setPalette] = useState(() => Math.max(0, PALETTES.findIndex(item => item.id === params.get('palette'))));
  const [paused, setPaused] = useState(reduced.matches);
  const [speed, setSpeed] = useState(1);
  const [amount, setAmount] = useState(62);
  const [rise, setRise] = useState(0);
  function windPreset(mode: 'calm' | 'turbulent' | 'directed' | 'mixed') {
    if (mode !== 'calm') setStudyWind({
      windTurbulence: mode === 'directed' ? 0 : mode === 'mixed' ? 55 : 100,
      windDirect: mode === 'directed' ? 65 : mode === 'mixed' ? 45 : 0,
    });
    setWind(mode === 'calm' ? 0 : 100); setPaused(false);
  }

  const [seed, setSeed] = useState(0);
  const [resetRevision, setResetRevision] = useState(0);
  const [edition, setEdition] = useState(1);
  const [notice, setNotice] = useState('');
  const [spatialReady, setSpatialReady] = useState(false);
  const [overrides, setOverrides] = useState<Record<number, Strand>>({});
  const count = 5;
  const strands = useMemo(() => Array.from({ length: count }, (_, i) => overrides[i] ?? (seed === 0 ? ORIGINAL[i] : randomStrand(seed, i))), [seed, overrides]);
  const scales = useMemo(() => strands.map(strand => compositionScale(format, strand)), [strands, format]);
  const colors = PALETTES[palette];
  const hangingStudy = HANGING_VARIATIONS.find(item => item.id === hanging)!;
  useEmbedSize(root);

  function chooseHanging(value: HangingVariation) {
    setHanging(value); setPlayhead(0); setSeek(previous => ({ time: 0, revision: previous.revision + 1 }));
  }
  function replay() {
    setPlayhead(0); setSeek(previous => ({ time: 0, revision: previous.revision + 1 })); setPaused(false);
  }

  function shuffle() {
    if (study === 'free' || isThread) replay();
    setSeed(value => value + 1);
    setOverrides({});
    setEdition(value => value + 1);
  }
  function reset() {
    if (study === 'network') {
      if (symbolStudy !== 'phrase') setSlack({ ...DEFAULT_SLACK_FEED });
      setStrandFont('cormorant'); setStrandAccent('allura'); setStrandFontScale(1); setStrandRate(1);
      setStrandWind({ ...windByVariation.willow }); setSpeed(1); setPaused(reduced.matches);
      setResetRevision(value => value + 1); setSeed(0); setPlayhead(0);
      setSeek(previous => ({ time: 0, revision: previous.revision + 1 }));
      return;
    }
    if (hanging === 'willow') setWillowMass(WILLOW_ENDPOINT_MASS);
    setStudySettings(defaultSettings(hanging));
    setFreeSettings({ ...DEFAULT_GROWTH });
    setMotion('breeze'); setSpeed(1); setAmount(62); setRise(0); setStudyWind(defaultStudyWind(hanging)); setPalette(0); setSoftLight(true);
    setSeed(0); setOverrides({}); setEdition(1); setPaused(reduced.matches);
    setResetRevision(value => value + 1);
    setPlayhead(0); setSeek(previous => ({ time: 0, revision: previous.revision + 1 }));
  }
  function changeStrand(index: number) {
    setOverrides(previous => ({ ...previous, [index]: randomStrand(Date.now() & 0x7fffffff, index) }));
    setEdition(value => value + 1);
  }

  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    document.title = zh ? 'Loose Connections · 松散的联结' : 'Loose Connections · A graphic motion playground';
  }, [zh]);

  useEffect(() => {
    try { localStorage.setItem('loose-connections-slack-material-v1', JSON.stringify(slack)); } catch { /* Keep in-memory tuning. */ }
  }, [slack]);


  useEffect(() => {
    try { localStorage.setItem(PHYSICS_STORAGE_KEY, JSON.stringify(rope)); } catch { /* In-memory settings still work. */ }
  }, [rope]);

  useEffect(() => {
    try { localStorage.setItem(WIND_STORAGE_KEY, JSON.stringify(windByVariation)); } catch { /* Keep per-page wind in memory. */ }
  }, [windByVariation]);

  useEffect(() => {
    try { localStorage.setItem('loose-connections-strand-wind-v1', JSON.stringify(strandWind)); } catch { /* Keep wind in memory. */ }
  }, [strandWind]);

  useEffect(() => {
    try { localStorage.setItem(WILLOW_MASS_STORAGE_KEY, JSON.stringify(willowMass)); } catch { /* Keep the local tip weight in memory. */ }
  }, [willowMass]);

  useEffect(() => {
    function sync(event: StorageEvent) {
      try {
        if (event.key === PHYSICS_STORAGE_KEY) setRope(ropeSettings(JSON.parse(event.newValue ?? 'null')));
        if (event.key === WIND_STORAGE_KEY) setWindByVariation(normalizeWindStudies(JSON.parse(event.newValue ?? 'null')));
        if (event.key === WILLOW_MASS_STORAGE_KEY) setWillowMass(normalizeWillowMass(JSON.parse(event.newValue ?? 'null')));
      } catch { /* Ignore invalid external settings. */ }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    const normalizedStudy = initialStudy(study);
    if (normalizedStudy !== study) {
      if ((study as string) === 'slices') setComposition('touch');
      setStudy(normalizedStudy);
      return;
    }
    const url = new URL(location.href);
    url.searchParams.set('format', format);
    url.searchParams.set('study', study);
    if (study === 'cradle') url.searchParams.set('cradle', cradle); else url.searchParams.delete('cradle');
    if (study === 'network') url.searchParams.set('strand', symbolStudy); else url.searchParams.delete('strand');
    if (study === 'network') url.searchParams.set('phrase', phraseText); else url.searchParams.delete('phrase');
    for (const [key, value] of Object.entries({ strandMode, font: strandFont, accent: strandAccent, fontSize: strandFontScale, strandRate })) {
      if (study === 'network') url.searchParams.set(key, String(value)); else url.searchParams.delete(key);
    }
    for (const [key, value] of Object.entries(strandWind)) {
      if (study === 'network') url.searchParams.set(`strandWind.${key}`, String(value)); else url.searchParams.delete(`strandWind.${key}`);
    }
    for (const id of ['slack', 'spool']) {
      for (const [key, value] of Object.entries(slack)) {
        const name = id + '.' + key;
        if (study === 'network' && symbolStudy === id) url.searchParams.set(name, typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
        else url.searchParams.delete(name);
      }
    }
    url.searchParams.delete('spool.pull');
    url.searchParams.set('composition', composition);
    url.searchParams.set('type', typography ? '1' : '0');
    if (study === 'free') url.searchParams.set('letters', lettering ? '1' : '0'); else url.searchParams.delete('letters');
    if (study === 'hanging') url.searchParams.set('baseline', baseline ? '1' : '0'); else url.searchParams.delete('baseline');
    url.searchParams.set('glow', softLight ? '1' : '0');
    url.searchParams.set('palette', PALETTES[palette].id);
    for (const [key, value] of Object.entries(freeSettings)) {
      if (study === 'free') url.searchParams.set(`free.${key}`, String(value));
      else url.searchParams.delete(`free.${key}`);
    }
    if (study === 'hanging') url.searchParams.set('wind', String(wind)); else url.searchParams.delete('wind');
    if (hanging === 'original') url.searchParams.delete('hanging'); else url.searchParams.set('hanging', hanging);
    for (const [key, value] of Object.entries({ view: studySettings.angle, focus: studySettings.focus, dof: studySettings.depth, mist: studySettings.mist, spin: studySettings.rotation, growth: studySettings.growthRate, facing: studySettings.facing, nearBlur: studySettings.nearBlur ? 1 : 0 })) {
      if (hanging === 'original') url.searchParams.delete(key); else url.searchParams.set(key, String(value));
    }
    url.searchParams.delete('spread');
    const defaults = { ...DEFAULT_PHYSICS, ...defaultStudyWind(hanging), ...(hanging === 'willow' ? { endMass: WILLOW_ENDPOINT_MASS } : {}) };
    [...PHYSICS_CONTROLS, ...WIND_CONTROLS].forEach(control => {
      const key = `physics.${control.key}`;
      if (physics[control.key] === defaults[control.key]) url.searchParams.delete(key);
      else url.searchParams.set(key, String(physics[control.key]));
    });
    history.replaceState(null, '', url);
  }, [format, palette, study, cradle, composition, typography, baseline, lettering, softLight, hanging, studySettings, physics, wind, freeSettings, phraseText, symbolStudy, strandMode, strandFont, strandAccent, strandFontScale, strandRate, strandWind, slack]);

  useEffect(() => {
    const update = () => setPaused(reduced.matches);
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && (event.target.closest('button, input, select, textarea, a') || event.target.isContentEditable)) return;
      if (event.code === 'Space') { event.preventDefault(); setPaused(value => !value); }
      if (event.key.toLowerCase() === 'r') shuffle();
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [study]);

  function download() {
    if (!svg.current) return;
    const snapshot = svg.current.cloneNode(true) as SVGSVGElement;
    snapshot.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    snapshot.setAttribute('width', String(size.width)); snapshot.setAttribute('height', String(size.height));
    snapshot.setAttribute('font-family', 'Arial, sans-serif');
    snapshot.querySelectorAll('[data-hit]').forEach(node => node.remove());
    const spatial = stage.current?.querySelector<HTMLCanvasElement>('canvas[data-spatial]');
    if (spatialReady && spatial && study === 'hanging') {
      snapshot.querySelector('.lc-hanging-fallback')?.remove();
      const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      image.setAttribute('width', String(size.width)); image.setAttribute('height', String(size.height));
      image.setAttribute('href', spatial.toDataURL('image/png'));
      snapshot.appendChild(image);
    }
    saveBlob(new Blob([new XMLSerializer().serializeToString(snapshot)], { type: 'image/svg+xml;charset=utf-8' }), 'svg');
    setNotice(zh ? '已保存这一刻的 SVG' : 'Saved this moment as an SVG');
  }
  function saveBlob(blob: Blob, extension: string) {
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = `loose-connections-${format}-${PALETTES[palette].id}-${String(edition).padStart(3, '0')}.${extension}`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function renderPieces(strand: Strand, i: number, j = 0): React.ReactNode {
    if (j === strand.pieces.length) return <g stroke={colors.ink} strokeWidth=".85"><path d="M0 13V43" /><circle cy="54" r="5.5" fill={colors.colors[i % 4]} stroke="none" /></g>;
    const piece = strand.pieces[j];
    const gap = j === 0 ? 44 : 14;
    return <g>
      {j === 0 && <path d="M0 15V43" stroke={colors.ink} strokeWidth=".85" />}
      <g transform={`translate(0 ${gap})`} role="button" tabIndex={spatialReady ? -1 : 0}
        aria-label={zh ? `重新组合第 ${i + 1} 串图形` : `Remix strand ${i + 1}`}
        onClick={() => changeStrand(i)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); changeStrand(i); } }} className="lc-glyph">
        <title>{zh ? '点一下，换一种组合' : 'Click to find another combination'}</title>
        <Glyph piece={piece} color={colors.colors[piece.color]} palette={colors} />
      </g>
      <g transform={`translate(0 ${gap + pieceHeight(piece)})`}>{renderPieces(strand, i, j + 1)}</g>
    </g>;
  }

  return <div ref={root} className={`lc-app${embedded ? ' lc-embedded' : ''}`} style={{ '--lc-paper': '#f7f7f2', '--lc-ink': '#2d342f', '--lc-accent': study !== 'hanging' ? colors.compositionColors[0] : colors.colors[0] } as React.CSSProperties}>
    <svg className="lc-postprocess-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="lc-soft-light" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation=".45" result="softBase" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="diffusion" />
          <feComposite in="softBase" in2="diffusion" operator="arithmetic" k1="0" k2=".82" k3=".18" k4="0" result="softEdges" />
          <feBlend in="softEdges" in2="diffusion" mode="screen" result="glow" />
          <feComposite in="softEdges" in2="glow" operator="arithmetic" k1="0" k2=".8" k3=".2" k4="0" />
        </filter>
      </defs>
    </svg>
    <header className="lc-header">
      <a href={`${import.meta.env.BASE_URL}#/explore`} target={embedded ? '_top' : undefined}><ArrowLeft size={14} /> Explore <span>/ Generative</span></a>
      <span className="lc-header-note">AN ONGOING PLAYGROUND</span>
      <button className="lc-language" onClick={() => setZh(value => !value)} aria-label={zh ? 'Switch to English' : '切换中文'}>{zh ? 'EN' : '中文'} <ArrowUpRight size={12} /></button>
    </header>
    <main>
      <div className="lc-intro"><div><p className="lc-eyebrow">N° 001 — FORM, COLOR & A LITTLE CHANCE</p><h1>Loose <em>connections.</em><span className="lc-title-dot">✳</span></h1></div>
        <p className="lc-description">{zh ? <>一点联结，一点自由。<br />让色彩沿着一条线，找到各自的节奏。</> : <>A little structure. A little freedom.<br />A flowing line. Colorful forms finding their own rhythm.</>}</p>
      </div>
      <nav className="lc-studies" role="tablist" aria-label={zh ? '视觉实验' : 'Visual studies'}>
        {STUDIES.filter(item => !('preview' in item) || item.id === study).map(item => <button key={item.id} id={`lc-study-${item.id}`} role="tab" aria-selected={study === item.id} aria-controls="lc-study-panel" onClick={() => { if (study !== item.id) { setPlayhead(0); setSeek(previous => ({ time: 0, revision: previous.revision + 1 })); } setStudy(item.id); }}><span>{item.number}</span>{zh ? item.zh : item.en}</button>)}
      </nav>
      <section id="lc-study-panel" role="tabpanel" aria-labelledby={`lc-study-${study}`} className="lc-workspace" aria-label={zh ? '画幅与画板' : 'Format and artboard'}>
        {study === 'hanging' && <>
          <nav className="lc-hanging-studies" role="tablist" aria-label={zh ? '悬挂演绎' : 'Hanging studies'}>
            {HANGING_VARIATIONS.map(item => <button key={item.id} role="tab" id={`lc-hanging-${item.id}`} aria-controls="lc-hanging-preview" aria-selected={hanging === item.id} onClick={() => chooseHanging(item.id)}><span>{item.number}</span>{zh ? item.zh : item.en}</button>)}
          </nav>
          {hanging !== 'original' && <div className="lc-hanging-note"><p>{hangingStudy.note[zh ? 0 : 1]}{hanging === 'balance' ? (zh ? ' 拖动色块，带动整架回摆。' : ' Drag a form to set the whole mobile in motion.') : ''}</p><button onClick={replay}><RotateCcw size={12} />{zh ? '重新演绎' : 'Replay'}</button></div>}
          {hanging === 'playground' ? <div className="lc-physics-panel" aria-label={zh ? '共用物理参数' : 'Shared physics settings'}>
            <div className="lc-physics-heading"><div><span>ONE CORD, SHARED PHYSICS</span><p>{zh ? '在这里调整一次，应用于全部悬挂演绎。' : 'Tune here once. Applied to every hanging study.'}</p></div><button onClick={() => setRope(ropeSettings(DEFAULT_PHYSICS))}><RotateCcw size={12} />{zh ? '重置物理参数' : 'Reset physics'}</button></div>
            <div className="lc-physics-fields">{PHYSICS_CONTROLS.map(control => <label key={control.key} title={PHYSICS_HELP[control.key][zh ? 0 : 1]}>{zh ? control.zh : control.en}<output>{control.unit === '%' ? physics[control.key].toFixed(0) : physics[control.key].toFixed(2)}{control.unit}</output><input aria-label={zh ? control.zh : control.en} type="range" min={control.min} max={control.max} step={control.step} value={physics[control.key]} onChange={event => setRope(value => ({ ...value, [control.key]: Number(event.target.value) }))} /><small>{PHYSICS_HELP[control.key][zh ? 0 : 1]}</small></label>)}</div>
          </div> : <div className="lc-shared-physics-note"><span>{hanging === 'willow' ? (zh ? '绳索参数共用，柳枝的末端配重单独调整' : 'Shared cord physics, with a lighter tip for Willow') : (zh ? '物理参数与全部悬挂演绎共用' : 'Physics is shared across all hanging studies')}</span><button onClick={() => chooseHanging('playground')}>{zh ? '前往 00 调整' : 'Tune in 00'} <ArrowUpRight size={12} /></button></div>}
          <div className="lc-physics-panel lc-wind-panel" aria-label={zh ? '当前演绎的风场' : 'Wind for this study'}>
            <div className="lc-physics-heading"><div><span>{hangingStudy.number} / WIND</span><p>{hanging === 'willow' ? (zh ? '风与末端配重在本页单独调整、记住。' : 'Wind and tip weight are saved for Willow.') : (zh ? '这页的风，单独调整、单独记住。绳索参数仍与 00 共用。' : 'Wind is saved for this study. Rope physics stays shared with 00.')}</p></div><button onClick={() => setStudyWind(defaultStudyWind(hanging))}><RotateCcw size={12} />{zh ? '重置这页风场' : 'Reset this wind'}</button></div>
            <div className="lc-wind-presets" role="group" aria-label={zh ? '风场预设' : 'Wind presets'}>
              {(['calm', 'turbulent', 'directed', 'mixed'] as const).map((mode, i) => <button key={mode}
                aria-pressed={mode === 'calm' ? wind === 0 : wind > 0 && (mode === 'turbulent' ? physics.windDirect === 0 && physics.windTurbulence > 0 : mode === 'directed' ? physics.windDirect > 0 && physics.windTurbulence === 0 : physics.windDirect > 0 && physics.windTurbulence > 0)}
                onClick={() => windPreset(mode)}>{(zh ? ['无风', '湍流风', '定向风', '叠加'] : ['Still air', 'Turbulent', 'Directed', 'Mixed'])[i]}</button>)}
            </div>
            <p className="lc-wind-directions">{zh ? '0° 向右 · ±180° 向左 · +90° 朝向镜头 · −90° 远离镜头' : '0° right · ±180° left · +90° toward you · −90° away'}</p>
            <label className="lc-wind-strength">{zh ? '总风力' : 'Wind strength'}<output>{wind}%</output><input aria-label={zh ? '风力' : 'Wind strength'} type="range" min="0" max="100" step="1" value={wind} onChange={event => setWind(Number(event.target.value))} /></label>
            {hanging === 'below' && <p className="lc-wind-directions">{zh ? '径向风从圆心向外吹，随实际转速增强；减速时逐渐减弱，反转仍向外吹。总风力为 0 时关闭。' : 'Radial air flows outward with actual spin speed. It fades while braking and stays outward in reverse. Wind strength 0 turns it off.'}</p>}
            <div className="lc-physics-fields">{WIND_CONTROLS.filter(control => control.key !== 'windRadial' || hanging === 'below').map(control => {
              const willowScale = hanging === 'willow' && control.key === 'windScale';
              const label = willowScale ? (zh ? '风场空间尺度' : 'Wind field scale') : (zh ? control.zh : control.en);
              return <label key={control.key}>{label}<output>{physics[control.key].toFixed(control.unit === '×' ? 2 : 0)}{control.unit}</output><input aria-label={label} type="range" min={willowScale ? WILLOW_WIND_SCALE.min : control.min} max={willowScale ? WILLOW_WIND_SCALE.max : control.max} step={control.step} value={physics[control.key]} onChange={event => { const amount = Number(event.target.value); setStudyWind({ [control.key]: amount }); if ((control.key === 'windDirect' || control.key === 'windTurbulence') && amount > 0 && wind === 0) setWind(100); }} />{willowScale && <small>{zh ? '小：细碎、局部错落的风；大：宽阔、连贯的风势。' : 'Small: local eddies. Large: broad, coherent gusts.'}</small>}</label>;
            })}</div>
            {hanging === 'willow' && <div className="lc-physics-fields"><label>{zh ? endpointControl.zh : endpointControl.en}<output>{willowMass.toFixed(2)}×</output><input aria-label={zh ? endpointControl.zh : endpointControl.en} type="range" min={endpointControl.min} max={endpointControl.max} step={endpointControl.step} value={willowMass} onChange={event => setWillowMass(Number(event.target.value))} /><small>{zh ? `只作用于 10 柳枝；默认 ${WILLOW_ENDPOINT_MASS}×，让细枝梢更轻。` : `Willow only. Default ${WILLOW_ENDPOINT_MASS}× for a lighter branch tip.`}</small></label></div>}
          </div>
        </>}
        {study === 'hanging' && ['depth', 'below', 'oblique', 'close'].includes(hanging) && <div className="lc-spatial-controls" aria-label={zh ? '空间与景深' : 'Space and focus'}>
          {hanging === 'depth' && <div className="lc-view-presets"><span>{zh ? '视角' : 'VIEW'}</span>{[17, -10, 35].map(angle => <button key={angle} aria-pressed={studySettings.angle === angle} onClick={() => setStudySettings(value => ({ ...value, angle }))}>{angle === 17 ? (zh ? '正视' : 'Front') : angle < 0 ? (zh ? '低视角' : 'From below') : (zh ? '高视角' : 'From above')}</button>)}</div>}
          {(hanging === 'depth' || hanging === 'close') && <>
            {hanging === 'depth' && <label>{zh ? '视角角度' : 'View angle'}<output>{studySettings.angle}°</output><input aria-label={zh ? '视角角度' : 'View angle'} type="range" min="-45" max="45" step="1" value={studySettings.angle} onChange={event => setStudySettings(value => ({ ...value, angle: Number(event.target.value) }))} /></label>}
            <label>{zh ? '焦平面 · 远 / 近' : 'Focus · far / near'}<output>{studySettings.focus}</output><input aria-label={zh ? '焦平面' : 'Focus plane'} type="range" min="-450" max="450" step="5" value={studySettings.focus} onChange={event => setStudySettings(value => ({ ...value, focus: Number(event.target.value) }))} /></label>
            <label>{zh ? '景深模糊' : 'Defocus'}<output>{studySettings.depth}%</output><input aria-label={zh ? '景深模糊' : 'Defocus'} type="range" min="0" max="100" step="1" value={studySettings.depth} onChange={event => setStudySettings(value => ({ ...value, depth: Number(event.target.value) }))} /></label>
            <label>{zh ? '雾感' : 'Mist'}<output>{studySettings.mist}%</output><input aria-label={zh ? '雾感' : 'Mist'} type="range" min="0" max="100" step="1" value={studySettings.mist} onChange={event => setStudySettings(value => ({ ...value, mist: Number(event.target.value) }))} /></label>
            <button className="lc-near-blur" aria-pressed={studySettings.nearBlur} onClick={() => setStudySettings(value => ({ ...value, nearBlur: !value.nearBlur }))}>{zh ? '前景失焦' : 'Foreground blur'}</button>
          </>}
          {['depth', 'below', 'oblique'].includes(hanging) && <label>{zh ? '旋转速度' : 'Rotation'}<output>{studySettings.rotation.toFixed(1)}×</output><input aria-label={zh ? '旋转速度' : 'Rotation speed'} type="range" min="-10" max="10" step=".1" value={studySettings.rotation} onChange={event => setStudySettings(value => ({ ...value, rotation: Number(event.target.value) }))} /></label>}
          {['depth', 'below', 'oblique'].includes(hanging) && <label>{zh ? '迎镜倾向' : 'Facing tendency'}<output>{studySettings.facing}%</output><input aria-label={zh ? '迎镜倾向' : 'Facing tendency'} type="range" min="0" max="100" step="1" value={studySettings.facing} onChange={event => setStudySettings(value => ({ ...value, facing: Number(event.target.value) }))} /></label>}
        </div>}
        {study === 'hanging' && hanging === 'grow' && <div className="lc-spatial-controls" aria-label={zh ? '生长控制' : 'Growth controls'}>
          <label>{zh ? '生长速度' : 'Growth speed'}<output>{studySettings.growthRate.toFixed(1)}×</output><input aria-label={zh ? '生长速度' : 'Growth speed'} type="range" min=".2" max="3" step=".1" value={studySettings.growthRate} onChange={event => setStudySettings(value => ({ ...value, growthRate: Number(event.target.value) }))} /></label>
          <span>{zh ? `约 ${(3.6 / studySettings.growthRate).toFixed(1)} 秒接入一枚，镜头跟随末端。` : `A new form about every ${(3.6 / studySettings.growthRate).toFixed(1)}s. The camera follows.`}</span>
        </div>}
        {study === 'cradle' && <div className="lc-symbol-controls">
          <nav className="lc-symbol-tabs" role="tablist" aria-label={zh ? '翻花绳' : 'Cat’s cradle'}>
            {CRADLES.map((item, i) => <button key={item.id} id={'lc-cradle-' + item.id} role="tab" aria-controls="lc-cradle-preview"
              aria-selected={cradle === item.id} onClick={() => setCradle(item.id)}><span>{String(i + 1).padStart(2, '0')}</span>{zh ? item.zh : item.en}</button>)}
          </nav>
        </div>}
        {study === 'network' && <div className="lc-symbol-controls"><nav className="lc-symbol-tabs" role="tablist" aria-label={zh ? '符号长串研究' : 'Symbol strand studies'}>{SYMBOL_STUDIES.map(item => <button key={item.id} role="tab" aria-selected={symbolStudy === item.id} onClick={() => { setSymbolStudy(item.id); if (item.id === 'phrase' || symbolStudy === 'phrase') replay(); }}><span>{item.number}</span>{zh ? item.zh : item.en}</button>)}</nav><p>{SYMBOL_STUDIES.find(item => item.id === symbolStudy)!.caption[zh ? 0 : 1]}</p></div>}
        {study === 'network' && symbolStudy === 'phrase' && <div className="lc-phrase-editor">
          <label><span>{zh ? '串中的文字' : 'WORDS IN THE STRAND'}</span><input aria-label={zh ? '串中的文字' : 'Words in the strand'} value={phraseText} maxLength={160} onChange={event => setPhraseText(event.target.value)} placeholder={zh ? '输入一句话' : 'Write a phrase'} /></label>
          <div className="lc-phrase-examples">{['a little room to grow', 'stay curious', '留一点空隙，慢慢生长'].map(text => <button key={text} aria-pressed={phraseText === text} onClick={() => setPhraseText(text)}>{text}</button>)}</div>
          <div className="lc-strand-fonts">
            <label><span>{zh ? '正文字体' : 'TYPEFACE'}</span><select aria-label={zh ? '正文字体' : 'Typeface'} value={strandFont} onChange={event => setStrandFont(event.target.value as StrandFont)}>{STRAND_FONTS.map(font => <option key={font.id} value={font.id}>{zh ? font.name : font.en}</option>)}</select></label>
            <label><span>{zh ? '花体混排' : 'SCRIPT ACCENT'}</span><select aria-label={zh ? '花体字体' : 'Script accent'} value={strandAccent} onChange={event => setStrandAccent(event.target.value as StrandAccent)}>{STRAND_ACCENTS.map(font => <option key={font.id} value={font.id}>{zh ? font.name : font.en}</option>)}</select></label>
            <label><span>{zh ? '字号' : 'TYPE SIZE'} <output>{strandFontScale.toFixed(2)}×</output></span><input aria-label={zh ? '字号' : 'Type size'} type="range" min=".65" max="1.5" step=".05" value={strandFontScale} onChange={event => setStrandFontScale(Number(event.target.value))} /></label>
          </div>
          <p>{zh ? '文字按实际字宽接入绳子；中文使用系统宋体。' : 'Words join the cord at their measured width. Chinese uses the system serif.'}</p>
        </div>}
        {study === 'network' && <div className="lc-strand-motion">
          {symbolStudy === 'phrase' && <div className="lc-strand-modes" role="group" aria-label={zh ? '长串运动方式' : 'Strand movement'}><button aria-pressed={strandMode === 'scroll'} onClick={() => { setStrandMode('scroll'); replay(); }}>{zh ? '沿曲线滚动' : 'Follow the curve'}</button><button aria-pressed={strandMode === 'turbulence'} onClick={() => { setStrandMode('turbulence'); replay(); }}>{zh ? '湍流波动' : 'Turbulent cord'}</button></div>}
          {(symbolStudy === 'spool' || symbolStudy === 'slack' || strandMode === 'scroll') && <label>{symbolStudy === 'spool' ? (zh ? '推出 / 抽离速度' : 'Feed / pull rate') : symbolStudy === 'slack' ? (zh ? '送入速度' : 'Feed rate') : (zh ? '滚动速度' : 'Scroll rate')}<output>{strandRate.toFixed(1)}×</output><input aria-label={zh ? '长串速度' : 'Strand rate'} type="range" min=".2" max={symbolStudy === 'phrase' ? 2 : 4} step=".1" value={strandRate} onChange={event => { setStrandRate(Number(event.target.value)); if (symbolStudy !== 'phrase') replay(); }} /></label>}
          {symbolStudy === 'phrase' && strandMode === 'turbulence' && <details className="lc-strand-wind" open>
            <summary>{zh ? '柳枝风场' : 'Willow wind field'}</summary>
            <p>{zh ? '沿用全局绳子参数与柳枝风场算法，风力在此独立调整。' : 'Shared rope settings and Willow wind simulation. Wind tuning here stays local.'}</p>
            <div className="lc-physics-fields"><label>{zh ? '总风力' : 'Wind strength'}<output>{strandWind.strength}%</output><input aria-label={zh ? '长串总风力' : 'Strand wind strength'} type="range" min="0" max="100" step="1" value={strandWind.strength} onChange={event => setStrandWind(value => ({ ...value, strength: Number(event.target.value) }))} /></label>{WIND_CONTROLS.filter(control => control.key !== 'windRadial').map(control => <label key={control.key}>{zh ? control.zh : control.en}<output>{strandWind[control.key].toFixed(control.unit === '×' ? 2 : 0)}{control.unit}</output><input aria-label={zh ? control.zh : control.en} type="range" min={control.min} max={control.key === 'windScale' ? 6 : control.max} step={control.step} value={strandWind[control.key]} onChange={event => setStrandWind(value => ({ ...value, [control.key]: Number(event.target.value) }))} /></label>)}</div>
            <button className="lc-strand-reuse" onClick={() => setStrandWind({ ...windByVariation.willow })}>{zh ? '重新读取柳枝当前风力' : 'Use current Willow wind'}</button>
          </details>}
        </div>}
        <div className="lc-scene-tools">
          <div className="lc-formats" role="group" aria-label={zh ? '画幅比例' : 'Aspect ratio'}>
            <button aria-pressed={format === 'portrait'} onClick={() => { if (study === 'free' && format !== 'portrait') replay(); setFormat('portrait'); }}>3:4 <span>{zh ? '竖版' : 'Portrait'}</span></button>
            <button aria-pressed={format === 'landscape'} onClick={() => { if (study === 'free' && format !== 'landscape') replay(); setFormat('landscape'); }}>4:3 <span>{zh ? '横版' : 'Landscape'}</span></button>
          </div>
          {study === 'free' && <button className="lc-growth-replay" onClick={replay}><RotateCcw size={12} />{zh ? '重新生长' : 'Grow again'}</button>}
          {study === 'network' && <button className="lc-growth-replay" onClick={replay}><RotateCcw size={12} />{zh ? '重新播放' : 'Replay'}</button>}
          {study === 'orbit' && <button className="lc-type-toggle" aria-pressed={typography} onClick={() => setTypography(value => !value)}><span>Aa</span>{zh ? '文字拼贴' : 'Cut-out type'}</button>}
          {study === 'free' && <button className="lc-type-toggle" aria-pressed={lettering} onClick={() => { setLettering(value => !value); replay(); }}><span>Aa</span>{zh ? '字母生长' : 'Growing type'}</button>}
          {study === 'hanging' && hanging === 'original' && <div className="lc-segmented" role="group" aria-label={zh ? '文字' : 'Typography'}>
            <button aria-pressed={typography && baseline} onClick={() => { setTypography(true); setBaseline(true); }}>{zh ? '挂点排字' : 'On the line'}</button>
            <button aria-pressed={typography && !baseline} onClick={() => { setTypography(true); setBaseline(false); }}>{zh ? '题字' : 'Title'}</button>
            <button aria-pressed={!typography} onClick={() => setTypography(false)}>{zh ? '无字' : 'None'}</button>
          </div>}
          {study === 'hanging' && hanging !== 'original' && <button className="lc-type-toggle" aria-pressed={typography} onClick={() => setTypography(value => !value)}><span>Aa</span>{zh ? '花体混排' : 'Mixed type'}</button>}
          <button className="lc-soft-light-toggle" aria-pressed={softLight} onClick={() => setSoftLight(value => !value)} title={zh ? '切换柔光后处理，对比原画' : 'Toggle soft light post-processing'}><Sparkles size={13} />{zh ? '柔光' : 'Soft light'}</button>
          <span className="lc-dimensions">{size.width} × {size.height}</span>
        </div>
        <div ref={stage} className={`lc-stage lc-${format}`} id={study === 'cradle' ? 'lc-cradle-preview' : study === 'hanging' ? 'lc-hanging-preview' : undefined} role={study === 'hanging' || study === 'cradle' ? 'tabpanel' : undefined} aria-labelledby={study === 'cradle' ? 'lc-cradle-' + cradle : study === 'hanging' ? `lc-hanging-${hanging}` : undefined}>
        <div className="lc-postprocess" data-soft-light={softLight && !(study === 'network' && isSpool)}>
        {isThread ? <ThreadArtwork variant={cradle} key={`${study}-${seed}-${resetRevision}`} study={study} format={format} palette={colors} seed={seed} motion={motion} speed={speed} amount={amount} paused={paused} zh={zh} svgRef={svg} seek={seek} onTime={setPlayhead} /> : study === 'network' ? symbolStudy !== 'phrase' ? <SlackFeedArtwork softLight={softLight} print={isSpool ? { seed, text: phraseText, font: strandFont, accent: strandAccent, fontScale: strandFontScale } : undefined} key={`${seed}-${resetRevision}`} rate={strandRate} settings={slack} guides={slackGuides} seek={seek} onTime={setPlayhead} format={format} palette={colors} paused={paused} speed={speed} zh={zh} svgRef={svg} /> : <PhraseStrandArtwork key={`${seed}-${resetRevision}`} text={phraseText} study={symbolStudy} mode={strandMode} font={strandFont} accent={strandAccent} fontScale={strandFontScale} rate={strandRate} physics={strandPhysics} wind={strandWind.strength} seek={seek} onTime={setPlayhead} format={format} palette={colors} seed={seed} motion={motion} speed={speed} amount={amount} paused={paused} zh={zh} svgRef={svg} onRemix={() => setEdition(value => value + 1)} /> : study === 'orbit' ? <Experiments key={`${study}-${seed}-${resetRevision}`} study={study} format={format} palette={colors} seed={seed} typography={typography} motion={motion} speed={speed} amount={amount} paused={paused} zh={zh} svgRef={svg} onRemix={() => setEdition(value => value + 1)} /> : study === 'free' ? <FreeArtwork lettering={lettering} key={`${seed}-${resetRevision}`} format={format} palette={colors} seed={seed} speed={speed} paused={paused} zh={zh} settings={freeSettings} seek={seek} onTime={setPlayhead} svgRef={svg} onInteract={() => setPaused(false)} /> : <svg ref={svg} viewBox={`0 0 ${size.width} ${size.height}`} className="lc-canvas" aria-label={zh ? '彩色图形的平面构图' : 'A composition of colorful graphic forms'}>
          <defs><PrintDefinitions palette={colors} /><linearGradient id="lc-hanging-thread" x1="0" y1="0" x2="1" y2="0">
            {[0, .35, .67, 1].map((offset, i) => <stop key={offset} offset={offset} stopColor={colors.colors[[3, 1, 1, 0][i]]} />)}
          </linearGradient></defs>
          <Paper width={size.width} height={size.height} palette={colors} />
          {typography && (hanging === 'original' && baseline ? <HangingLetters format={format} rise={rise} palette={colors} /> : <HangingTypography format={format} palette={colors} />)}
          <g className="lc-hanging-fallback" aria-hidden={spatialReady} style={{ visibility: spatialReady ? 'hidden' : undefined }}>
          <polyline points={Array.from({ length: 65 }, (_, i) => `${i / 64 * size.width},${hangingBaseY(i / 64 * size.width, size.width, size.height, rise)}`).join(' ')} fill="none" stroke="url(#lc-hanging-thread)" strokeWidth="2.4" />
          {strands.map((strand, i) => <circle key={i} cx={hangingX(size.width, i, count)} cy={hangingBaseY(hangingX(size.width, i, count), size.width, size.height, rise)} r={9.5 * scales[i]} fill={colors.colors[[1, 3, 0, 1, 3][i]]} />)}
          <g filter={colors.id === 'bloom' ? 'url(#lc-pastel-pigment)' : undefined}>
          {strands.map((strand, i) => <g key={`${seed}-${count}-${i}`} transform={`translate(${hangingX(size.width, i, count)} ${hangingBaseY(hangingX(size.width, i, count), size.width, size.height, rise)}) scale(${scales[i]})`}>
            {renderPieces(strand, i)}
          </g>)}
          </g>
          </g>
        </svg>}
        {study === 'hanging' && (hanging === 'original' ? <HangingSpace key={resetRevision} format={format} strands={strands} palette={colors} rise={rise} wind={wind} motion={motion} speed={speed} paused={paused} zh={zh} physics={physics} onReady={setSpatialReady} onRemix={changeStrand} /> : <HangingStudies key={`${hanging}-${resetRevision}`} variation={hanging} format={format} strands={strands} palette={colors} rise={rise} wind={wind} motion={motion} speed={speed} paused={paused} zh={zh} settings={studySettings} physics={physics} onAnchorDrag={() => setPaused(false)} seek={seek} onTime={setPlayhead} onReady={setSpatialReady} onRemix={changeStrand} />)}
        </div>
        </div>
        {study === 'free' && <label className="lc-hanging-timeline"><span>{zh ? '生长进度' : 'GROWTH'}</span><input type="range" min="0" max={Math.max(90, Math.ceil(playhead / 15) * 15)} step=".1" aria-label={zh ? '生长进度' : 'Growth timeline'} value={playhead} onChange={event => {
          const time = Number(event.target.value); setPlayhead(time); setPaused(true); setSeek(previous => ({ time, revision: previous.revision + 1 }));
        }} /><output>{playhead.toFixed(1)}s</output></label>}
        {study === 'network' && (symbolStudy === 'spool' || symbolStudy === 'slack') && <label className="lc-hanging-timeline"><span>{symbolStudy === 'slack' ? (zh ? '送入 → 堆叠 → 上抽' : 'FEED → FOLD → PULL') : (zh ? '推出 → 堆积 → 抽离' : 'FEED → GATHER → UNRAVEL')}</span><input type="range" min="0" max={strandDuration} step=".02" aria-label={zh ? '长串演绎进度' : 'Strand timeline'} value={Math.min(playhead, strandDuration)} onChange={event => { const time = Number(event.target.value); setPlayhead(time); setPaused(true); setSeek(previous => ({ time, revision: previous.revision + 1 })); }} /><output>{Math.min(playhead, strandDuration).toFixed(1)}s</output></label>}
        {study === 'hanging' && hanging !== 'original' && <label className="lc-hanging-timeline"><span>{zh ? '演绎进度' : 'TIMELINE'}</span><input type="range" min="0" max={hanging === 'grow' ? Math.max(DURATION, Math.ceil(playhead / 12) * 12) : DURATION} step=".1" aria-label={zh ? '演绎进度' : 'Study timeline'} value={hanging === 'grow' ? playhead : Math.min(DURATION, playhead)} onChange={event => {
          const time = Number(event.target.value); setPlayhead(time); setPaused(true); setSeek(previous => ({ time, revision: previous.revision + 1 }));
        }} /><output>{(hanging === 'grow' ? playhead : Math.min(DURATION, playhead)).toFixed(1)}s</output></label>}
        {isThread && <label className="lc-hanging-timeline"><span>{zh ? '演绎进度' : 'TIMELINE'}</span><input type="range" min="0" max={THREAD_DURATION} step=".02" aria-label={zh ? '演绎进度' : 'Study timeline'} value={playhead} onChange={event => {
          const time = Number(event.target.value); setPaused(true); setPlayhead(time); setSeek(previous => ({ time, revision: previous.revision + 1 }));
        }} /><output>{playhead.toFixed(1)}s</output></label>}
        {!isThread && <div className="lc-stage-caption"><span className="lc-live-dot" data-paused={paused} />{study === 'hanging' && hanging === 'playground' ? (zh ? '拖动顶部圆点 · 划过图形，拨动一下 · Replay 回到中心' : 'Drag the top dot · Swipe across a form · Replay to recenter') : study === 'hanging' && hanging === 'grow' && !paused ? (zh ? '一枚接一枚，向下生长 · 划过图形，拨动一下' : 'One form after another, growing downward · Swipe a form to stir it') : paused ? (zh ? '这一刻，停一停' : 'A moment, held still') : study === 'network' && symbolStudy === 'slack' ? (zh ? '两端固定 · 持续送入 · 观察松弛如何折叠' : 'Fixed span · Continuous feed · Watch the slack buckle') : study === 'network' ? (zh ? '文字与图形，接成同一条串 · 上方可替换内容' : 'Words and shapes, one continuous strand · Edit the phrase above') : study === 'free' ? (zh ? '从一枚开始，分裂、挤开、生长 · 划动色块，轻轻拨开' : 'One form. A split, a little pressure, a growing colony · Drag to stir') : study !== 'hanging' ? (zh ? '同一组形状，另一种可能 · 拖动圆点，让画面游移' : 'Same forms, another possibility · Drag a dot to move the composition') : (zh ? '轻转如风铃 · 划过图形，拨动一下 · 点一下，换种组合' : 'A little turn in the breeze · Swipe across a form to stir it, click to remix')}</div>}
      </section>
      {study === 'network' && symbolStudy !== 'phrase' && <SlackFeedControls key={symbolStudy}
        number={isSpool ? '02' : '03'} settings={slack} rate={strandRate} onChange={changeMaterial}
        onChoose={(bending, rate) => { setStrandRate(rate); changeMaterial({ ...slack, bending }); }}
        guides={slackGuides} onGuides={setSlackGuides} format={format} zh={zh} />}
      {study === 'free' && <section className="lc-growth-controls" aria-label={zh ? '群落生长' : 'Colony growth'}>
        <div className="lc-growth-heading"><span>02 / MULTIPLY</span><p>{zh ? '一下撑开，慢慢靠拢。' : 'A quick expansion. A softer return.'}</p></div>
        <div className="lc-physics-fields">{([
          { key: 'rate', zh: '分裂速度', en: 'Division rate', min: .2, max: 3, step: .1, unit: '×' },
          { key: 'attraction', zh: '向心吸引', en: 'Inward pull', min: 0, max: 100, step: 1, unit: '%' },
          { key: 'softness', zh: '柔软程度', en: 'Softness', min: 0, max: 100, step: 1, unit: '%' },
          { key: 'density', zh: '生长密度', en: 'Density', min: 0, max: 100, step: 1, unit: '%' },
        ] as const).map(control => <label key={control.key}>{zh ? control.zh : control.en}<output>{freeSettings[control.key].toFixed(control.key === 'rate' ? 1 : 0)}{control.unit}</output><input aria-label={zh ? control.zh : control.en} type="range" min={control.min} max={control.max} step={control.step} value={freeSettings[control.key]} onChange={event => setFreeSettings(value => ({ ...value, [control.key]: Number(event.target.value) }))} /></label>)}</div>
      </section>}
      <section className="lc-controls" aria-label={zh ? '动效控制' : 'Motion controls'}>
        {study !== 'free' && study !== 'network' && <div className="lc-control-block lc-motion"><span className="lc-control-label">{zh ? '运动方式' : 'MOVEMENT'}</span><div className="lc-segmented">{modes.map((mode, i) => <button key={mode} aria-pressed={motion === mode} onClick={() => setMotion(mode)}>{(zh ? ['随风', '波浪', '呼吸'] : ['Breeze', 'Wave', 'Breathe'])[i]}</button>)}</div></div>}
        <div className="lc-control-block lc-color"><span className="lc-control-label">{zh ? '色彩' : 'PALETTE'}</span><div className="lc-palettes">{PALETTES.map((p, i) => <button key={i} aria-label={p.name[zh ? 0 : 1]} title={p.name[zh ? 0 : 1]} aria-pressed={palette === i} onClick={() => setPalette(i)} style={{ background: p.paper }}>{(study !== 'hanging' ? [p.compositionColors[0], p.compositionColors[2], p.compositionColors[1]] : [p.colors[0], p.colors[1], p.colors[3]]).map(color => <span key={color} style={{ background: color }} />)}</button>)}</div></div>
        <label className="lc-control-block lc-range"><span className="lc-control-label">{zh ? (isThread ? '节奏' : '风的速度') : 'TEMPO'}<output>{speed.toFixed(1)}×</output></span><input type="range" min=".2" max="2" step=".1" value={speed} onChange={event => setSpeed(Number(event.target.value))} /></label>
        {(study !== 'free' && study !== 'network' && (study !== 'hanging' || hanging === 'original')) && <label className="lc-control-block lc-range"><span className="lc-control-label">{study === 'hanging' ? (zh ? '挂点起伏' : 'HANG POINTS') : (zh ? '起伏' : 'AMPLITUDE')}<output>{study === 'hanging' ? rise : amount}%</output></span><input aria-label={study === 'hanging' ? (zh ? '挂点起伏' : 'Hang point variation') : (zh ? '起伏' : 'Amplitude')} type="range" min="0" max="100" step="1" value={study === 'hanging' ? rise : amount} onChange={event => (study === 'hanging' ? setRise : setAmount)(Number(event.target.value))} /></label>}

        <div className="lc-actions"><button className="lc-icon-button" onClick={() => setPaused(value => !value)} aria-label={paused ? (zh ? '播放' : 'Play') : (zh ? '暂停' : 'Pause')} title={zh ? '播放 / 暂停 · 空格' : 'Play / pause · Space'}>{paused ? <Play size={17} /> : <Pause size={17} />}</button><button className="lc-remix" onClick={shuffle}><Shuffle size={15} />{zh ? '重新组合' : 'Remix'}</button><button className="lc-icon-button" onClick={reset} aria-label={zh ? '恢复原始构图' : 'Reset composition'} title={zh ? '恢复原始构图' : 'Reset composition'}><RotateCcw size={15} /></button><button className="lc-icon-button" onClick={download} aria-label={zh ? '保存 SVG' : 'Save SVG'} title={zh ? '保存 SVG' : 'Save SVG'}><ArrowDownToLine size={17} /></button></div>
      </section>
    </main>
    <footer className="lc-footer"><span>LOOSE CONNECTIONS <span className="lc-footer-divider">/</span> {zh ? '松散的联结' : 'A STUDY IN PLAY'}</span><span className="lc-notice" role="status">{notice || (zh ? '没有标准答案，只有下一种可能。' : 'No right answers. Just another possibility.')}</span><span>COMPOSITION {String(edition).padStart(3, '0')}</span></footer>
  </div>;
}
const mount = document.getElementById('root')!;
const reactRoot = import.meta.hot?.data.looseConnectionsRoot ?? createRoot(mount);
if (import.meta.hot) import.meta.hot.data.looseConnectionsRoot = reactRoot;
reactRoot.render(<App />);
