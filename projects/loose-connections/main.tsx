import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Pause, Play, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { useEmbedSize } from '../../project-embeds/shared/useEmbedSize';
import { Glyph } from './Glyph';
import { FreeArtwork } from './FreeArtwork';
import { Experiments } from './Experiments';
import { NetworkArtwork } from './NetworkArtwork';
import { STUDIES, initialStudy, type Study } from './studies';
import { Paper, PrintDefinitions } from './Print';
import { HangingTypography } from './HangingTypography';
import { ORIGINAL, PALETTES, pieceHeight, randomStrand, waveY, hangingSway, hangingX, FORMATS, compositionScale, COMPOSITIONS, type Composition, type Format, type Motion, type Strand } from './score';
import './style.css';

const params = new URLSearchParams(location.search);
const embedded = params.has('embedId');
const initialLanguage = params.get('lang') !== 'en';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const modes: Motion[] = ['breeze', 'wave', 'breathe'];

function App() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const curve = useRef<SVGPathElement>(null);
  const anchors = useRef<(SVGGElement | null)[]>([]);
  const joints = useRef<(SVGGElement | null)[][]>([]);
  const drag = useRef({ active: false, x: 0, y: 0, strength: 0, velocity: 0, lastX: 0 });
  const time = useRef(0);
  const [zh, setZh] = useState(initialLanguage);
  const [format, setFormat] = useState<Format>(params.get('format') === 'portrait' ? 'portrait' : 'landscape');
  const size = FORMATS[format];
  const [study, setStudy] = useState<Study>(initialStudy(params.get('study')));
  const [typography, setTypography] = useState(params.get('type') !== '0');
  const [softLight, setSoftLight] = useState(params.get('glow') !== '0');
  const [composition, setComposition] = useState<Composition>(params.get('study') === 'slices' ? 'touch' : COMPOSITIONS.includes(params.get('composition') as Composition) ? params.get('composition') as Composition : 'drift');
  const [motion, setMotion] = useState<Motion>('breeze');
  const [palette, setPalette] = useState(() => Math.max(0, PALETTES.findIndex(item => item.id === params.get('palette'))));
  const [paused, setPaused] = useState(reduced.matches);
  const [speed, setSpeed] = useState(1);
  const [amount, setAmount] = useState(62);
  const [rise, setRise] = useState(10);
  const [wind, setWind] = useState(55);
  const [seed, setSeed] = useState(0);
  const [resetRevision, setResetRevision] = useState(0);
  const [edition, setEdition] = useState(1);
  const [notice, setNotice] = useState('');
  const [overrides, setOverrides] = useState<Record<number, Strand>>({});
  const count = 5;
  const strands = useMemo(() => Array.from({ length: count }, (_, i) => overrides[i] ?? (seed === 0 ? ORIGINAL[i] : randomStrand(seed, i))), [seed, overrides]);
  const scales = useMemo(() => strands.map(strand => compositionScale(format, strand)), [strands, format]);
  const colors = PALETTES[palette];
  const touching = study === 'free' && composition === 'touch';
  const config = useRef({ paused, motion, speed, amount, rise, wind });
  config.current = { paused, motion, speed, amount, rise, wind };
  useEmbedSize(root);

  function shuffle() {
    setSeed(value => value + 1);
    setOverrides({});
    setEdition(value => value + 1);
  }
  function reset() {
    time.current = 0;
    drag.current = { active: false, x: 0, y: 0, strength: 0, velocity: 0, lastX: 0 };
    setMotion('breeze'); setSpeed(1); setAmount(62); setRise(10); setWind(55); setPalette(0); setSoftLight(true);
    setSeed(0); setOverrides({}); setEdition(1); setPaused(reduced.matches);
    setResetRevision(value => value + 1);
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
    const normalizedStudy = initialStudy(study);
    if (normalizedStudy !== study) {
      if ((study as string) === 'slices') setComposition('touch');
      setStudy(normalizedStudy);
      return;
    }
    const url = new URL(location.href);
    url.searchParams.set('format', format);
    url.searchParams.set('study', study);
    url.searchParams.set('composition', composition);
    url.searchParams.set('type', typography ? '1' : '0');
    url.searchParams.set('glow', softLight ? '1' : '0');
    url.searchParams.set('palette', PALETTES[palette].id);
    history.replaceState(null, '', url);
    drag.current.active = false;
    drag.current.strength = 0;
    drag.current.velocity = 0;
  }, [format, palette, study, composition, typography, softLight]);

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
  }, []);

  useEffect(() => {
    if (study !== 'hanging') return;
    let frame = 0, last = 0, visible = true;
    const angles = strands.map(strand => strand.pieces.map(() => ({ angle: 0, velocity: 0 })));
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      if (visible && !document.hidden) { cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); }
      else cancelAnimationFrame(frame);
    });
    if (stage.current) observer.observe(stage.current);
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .035) : 0;
      last = stamp;
      const c = config.current;
      if (!c.paused) time.current += dt * c.speed;
      const t = time.current;
      const pointer = drag.current;
      if (!c.paused && !pointer.active) {
        pointer.strength *= Math.exp(-dt * 2.5);
        pointer.velocity *= Math.exp(-dt * 3);
      }
      const yAt = (x: number) => waveY(x, size.width, size.height, t, c.rise, c.wind, c.motion) + pointer.strength * Math.exp(-Math.pow((x - pointer.x) / (size.width * .19), 2));
      const points = Array.from({ length: 121 }, (_, i) => {
        const x = i * size.width / 120;
        return `${i ? 'L' : 'M'}${x.toFixed(2)} ${yAt(x).toFixed(2)}`;
      });
      curve.current?.setAttribute('d', points.join(' '));
      strands.forEach((strand, i) => {
        const x = hangingX(size.width, i, count);
        anchors.current[i]?.setAttribute('transform', `translate(${x} ${yAt(x)}) scale(${scales[i]})`);
        strand.pieces.forEach((_, j) => {
          const state = angles[i][j];
          const distance = Math.exp(-Math.pow((x - pointer.x) / (size.width * .22), 2));
          const target = hangingSway(t, x, size.width, strand.phase, i, j, c.wind, c.motion) + distance * pointer.velocity * .18 / (j + 1);
          if (!c.paused && dt) {
            state.velocity += ((target - state.angle) * 35 - state.velocity * 8) * dt;
            state.angle += state.velocity * dt;
          }
          joints.current[i]?.[j]?.setAttribute('transform', `rotate(${state.angle.toFixed(3)})`);
        });
      });
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame); last = 0;
      if (!document.hidden && visible) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [strands, size, count, scales, study]);

  function pointerPosition(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * size.width / rect.width, y: (event.clientY - rect.top) * size.height / rect.height };
  }
  function startDrag(event: React.PointerEvent<SVGSVGElement>) {
    const point = pointerPosition(event);
    const isAnchor = (event.target as Element).closest('[data-anchor]');
    if (!isAnchor) return;
    drag.current = { active: true, ...point, lastX: point.x, strength: 0, velocity: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveDrag(event: React.PointerEvent<SVGSVGElement>) {
    const point = pointerPosition(event);
    if (!drag.current.active) return;
    const d = drag.current;
    d.x = point.x;
    d.strength = Math.max(-85, Math.min(85, point.y - waveY(point.x, size.width, size.height, time.current, rise, wind, motion)));
    d.velocity = Math.max(-80, Math.min(80, (point.x - d.lastX) * 6));
    d.lastX = point.x;
  }
  function endDrag(event: React.PointerEvent<SVGSVGElement>) {
    drag.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function download() {
    if (!svg.current) return;
    const snapshot = svg.current.cloneNode(true) as SVGSVGElement;
    snapshot.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    snapshot.setAttribute('width', String(size.width)); snapshot.setAttribute('height', String(size.height));
    snapshot.setAttribute('font-family', 'Arial, sans-serif');
    snapshot.querySelectorAll('[data-hit]').forEach(node => node.remove());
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
    return <g ref={node => { (joints.current[i] ??= [])[j] = node; }}>
      {j === 0 && <path d="M0 15V43" stroke={colors.ink} strokeWidth=".85" />}
      <g transform={`translate(0 ${gap})`} role="button" tabIndex={0}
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
        {STUDIES.map(item => <button key={item.id} id={`lc-study-${item.id}`} role="tab" aria-selected={study === item.id} aria-controls="lc-study-panel" onClick={() => setStudy(item.id)}><span>{item.number}</span>{zh ? item.zh : item.en}</button>)}
      </nav>
      <section id="lc-study-panel" role="tabpanel" aria-labelledby={`lc-study-${study}`} className="lc-workspace" aria-label={zh ? '画幅与画板' : 'Format and artboard'}>
        <div className="lc-scene-tools">
          <div className="lc-formats" role="group" aria-label={zh ? '画幅比例' : 'Aspect ratio'}>
            <button aria-pressed={format === 'portrait'} onClick={() => setFormat('portrait')}>3:4 <span>{zh ? '竖版' : 'Portrait'}</span></button>
            <button aria-pressed={format === 'landscape'} onClick={() => setFormat('landscape')}>4:3 <span>{zh ? '横版' : 'Landscape'}</span></button>
          </div>
          {study === 'free' && <div className="lc-compositions" role="group" aria-label={zh ? '构图实验' : 'Composition studies'}>{COMPOSITIONS.map((item, i) => <button key={item} aria-pressed={composition === item} onClick={() => setComposition(item)}><span>0{i + 1}</span>{(zh ? ['涌流', '环游', '越界', '相切'] : ['Current', 'Orbit', 'Overflow', 'Touching'])[i]}</button>)}</div>}
          {((study === 'free' && !touching) || study === 'orbit') && <button className="lc-type-toggle" aria-pressed={typography} onClick={() => setTypography(value => !value)}><span>Aa</span>{zh ? '文字拼贴' : 'Cut-out type'}</button>}
          {study === 'hanging' && <button className="lc-type-toggle" aria-pressed={typography} onClick={() => setTypography(value => !value)}><span>Aa</span>{zh ? '花体混排' : 'Mixed type'}</button>}
          <button className="lc-soft-light-toggle" aria-pressed={softLight} onClick={() => setSoftLight(value => !value)} title={zh ? '切换柔光后处理，对比原画' : 'Toggle soft light post-processing'}><Sparkles size={13} />{zh ? '柔光' : 'Soft light'}</button>
          <span className="lc-dimensions">{size.width} × {size.height}</span>
        </div>
        <div ref={stage} className={`lc-stage lc-${format}`}>
        <div className="lc-postprocess" data-soft-light={softLight}>
        {study === 'network' ? <NetworkArtwork key={`${seed}-${resetRevision}`} format={format} palette={colors} seed={seed} motion={motion} speed={speed} amount={amount} paused={paused} zh={zh} svgRef={svg} onRemix={() => setEdition(value => value + 1)} /> : study === 'orbit' ? <Experiments key={`${study}-${seed}-${resetRevision}`} study={study} format={format} palette={colors} seed={seed} typography={typography} motion={motion} speed={speed} amount={amount} paused={paused} zh={zh} svgRef={svg} onRemix={() => setEdition(value => value + 1)} /> : study === 'free' ? <FreeArtwork key={`${seed}-${resetRevision}`} format={format} palette={colors} composition={composition} seed={seed} typography={typography} motion={motion} speed={speed} amount={amount} paused={paused} zh={zh} svgRef={svg} onRemix={() => setEdition(value => value + 1)} /> : <svg ref={svg} viewBox={`0 0 ${size.width} ${size.height}`} className="lc-canvas" aria-label={zh ? '彩色图形悬挂在一条流动的曲线上，拖动圆点可以拨动曲线' : 'Colorful shapes hang from a flowing line. Drag the dots to move the line.'} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={() => { drag.current.active = false; }}>
          <defs><linearGradient id="lc-thread" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={size.width} y2="0"><stop stopColor={colors.colors[3]} /><stop offset=".35" stopColor={colors.colors[1]} /><stop offset=".67" stopColor={colors.colors[1]} /><stop offset="1" stopColor={colors.colors[0]} /></linearGradient>
            <PrintDefinitions palette={colors} />
          </defs>
          <Paper width={size.width} height={size.height} palette={colors} />
          {typography && <HangingTypography format={format} palette={colors} />}
          <path ref={curve} fill="none" stroke="url(#lc-thread)" strokeWidth="2.3" />
          <g filter={colors.id === 'bloom' ? 'url(#lc-pastel-pigment)' : undefined}>
          {strands.map((strand, i) => <g key={`${seed}-${count}-${i}`} ref={node => { anchors.current[i] = node; }} transform={`translate(${hangingX(size.width, i, count)} ${waveY(hangingX(size.width, i, count), size.width, size.height, time.current, rise, wind, motion)}) scale(${scales[i]})`}>
            <g data-anchor="true" className="lc-anchor"><circle data-hit="true" r="24" fill="transparent" /><circle r="9.5" fill={colors.colors[[1, 3, 0, 1, 3][i]]} /></g>
            {renderPieces(strand, i)}
          </g>)}
          </g>
        </svg>}
        </div>
        </div>
        <div className="lc-stage-caption"><span className="lc-live-dot" data-paused={paused} />{paused ? (zh ? '这一刻，停一停' : 'A moment, held still') : study === 'network' ? (zh ? '轻轻牵动一个色块 · 点击换色，拖动牵线' : 'A color block, a little pull · Click to recolor, drag its threads') : touching ? (zh ? '色彩与形状，轻轻变化 · 点击图形，试试另一种组合' : 'Color and form, gently shifting · Click a motif to change it') : study !== 'hanging' ? (zh ? '同一组形状，另一种可能 · 拖动圆点，让画面游移' : 'Same forms, another possibility · Drag a dot to move the composition') : (zh ? '拖动圆点，拨动一阵风 · 点图形，换个组合' : 'Drag a dot to stir the air · Click a shape to remix')}</div>
      </section>
      <section className="lc-controls" aria-label={zh ? '动效控制' : 'Motion controls'}>
        <div className="lc-control-block lc-motion"><span className="lc-control-label">{zh ? '运动方式' : 'MOVEMENT'}</span><div className="lc-segmented">{modes.map((mode, i) => <button key={mode} aria-pressed={motion === mode} onClick={() => setMotion(mode)}>{(zh ? ['随风', '波浪', '呼吸'] : ['Breeze', 'Wave', 'Breathe'])[i]}</button>)}</div></div>
        <div className="lc-control-block lc-color"><span className="lc-control-label">{zh ? '色彩' : 'PALETTE'}</span><div className="lc-palettes">{PALETTES.map((p, i) => <button key={i} aria-label={p.name[zh ? 0 : 1]} title={p.name[zh ? 0 : 1]} aria-pressed={palette === i} onClick={() => setPalette(i)} style={{ background: p.paper }}>{(study !== 'hanging' ? [p.compositionColors[0], p.compositionColors[2], p.compositionColors[1]] : [p.colors[0], p.colors[1], p.colors[3]]).map(color => <span key={color} style={{ background: color }} />)}</button>)}</div></div>
        <label className="lc-control-block lc-range"><span className="lc-control-label">{zh ? '风的速度' : 'TEMPO'}<output>{speed.toFixed(1)}×</output></span><input type="range" min=".2" max="2" step=".1" value={speed} onChange={event => setSpeed(Number(event.target.value))} /></label>
        <label className="lc-control-block lc-range"><span className="lc-control-label">{study === 'hanging' ? (zh ? '挂点起伏' : 'HANG POINTS') : (zh ? '起伏' : 'AMPLITUDE')}<output>{study === 'hanging' ? rise : amount}%</output></span><input aria-label={study === 'hanging' ? (zh ? '挂点起伏' : 'Hang point variation') : (zh ? '起伏' : 'Amplitude')} type="range" min="0" max="100" step="1" value={study === 'hanging' ? rise : amount} onChange={event => (study === 'hanging' ? setRise : setAmount)(Number(event.target.value))} /></label>
        {study === 'hanging' && <label className="lc-control-block lc-range"><span className="lc-control-label">{zh ? '风力' : 'WIND'}<output>{wind}%</output></span><input aria-label={zh ? '风力' : 'Wind strength'} type="range" min="0" max="100" step="1" value={wind} onChange={event => setWind(Number(event.target.value))} /></label>}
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
