import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { useEmbedSize } from '../../project-embeds/shared/useEmbedSize';
import { Glyph } from './Glyph';
import { Paper, PrintDefinitions } from './Print';
import { ORIGINAL, PALETTES, pieceHeight, randomStrand, waveY, type Motion, type Strand } from './score';
import type { SpatialScene } from './SpatialScene';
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
  const canvas = useRef<HTMLCanvasElement>(null);
  const spatial = useRef<SpatialScene | null>(null);
  const look = useRef({ x: 0, y: 0 });
  const pointerDown = useRef({ x: 0, y: 0, dragged: false });
  const curve = useRef<SVGPathElement>(null);
  const anchors = useRef<(SVGGElement | null)[]>([]);
  const joints = useRef<(SVGGElement | null)[][]>([]);
  const drag = useRef({ active: false, x: 0, y: 0, strength: 0, velocity: 0, lastX: 0 });
  const time = useRef(0);
  const [zh, setZh] = useState(initialLanguage);
  const [size, setSize] = useState({ width: 1200, height: 620 });
  const [motion, setMotion] = useState<Motion>('breeze');
  const [palette, setPalette] = useState(0);
  const [paused, setPaused] = useState(reduced.matches);
  const [speed, setSpeed] = useState(1);
  const [amount, setAmount] = useState(62);
  const [seed, setSeed] = useState(0);
  const [edition, setEdition] = useState(1);
  const [notice, setNotice] = useState('');
  const [spatialStatus, setSpatialStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [view, setView] = useState<'space' | 'print'>('space');
  const [depth, setDepth] = useState(68);
  const showSpace = spatialStatus === 'ready' && view === 'space';
  const [overrides, setOverrides] = useState<Record<number, Strand>>({});
  const count = size.width < 600 ? 3 : 5;
  const strands = useMemo(() => Array.from({ length: count }, (_, i) => overrides[i] ?? (seed === 0 ? ORIGINAL[count === 3 ? i * 2 : i] : randomStrand(seed, i))), [count, seed, overrides]);
  const colors = PALETTES[palette];
  const config = useRef({ paused, motion, speed, amount, depth, showSpace });
  config.current = { paused, motion, speed, amount, depth, showSpace };
  useEmbedSize(root);

  function shuffle() {
    setSeed(value => value + 1);
    setOverrides({});
    setEdition(value => value + 1);
  }
  function reset() {
    time.current = 0;
    drag.current = { active: false, x: 0, y: 0, strength: 0, velocity: 0, lastX: 0 };
    setMotion('breeze'); setSpeed(1); setAmount(62); setPalette(0); setDepth(68); setView('space');
    setSeed(0); setOverrides({}); setEdition(1); setPaused(reduced.matches);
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
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(280, Math.round(entry.contentRect.width));
      setSize({ width, height: width < 600 ? 570 : 620 });
    });
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true, instance: SpatialScene | null = null;
    if (!canvas.current) return;
    import('./SpatialScene').then(({ SpatialScene: Scene }) => {
      if (!active || !canvas.current) return;
      try {
        instance = new Scene(canvas.current, () => { if (active) setSpatialStatus('fallback'); });
        spatial.current = instance;
        instance.resize(size.width, size.height);
        instance.setComposition(strands, palette);
        setSpatialStatus('ready');
      } catch (error) {
        console.warn('Spatial paper unavailable; using the print edition.', error);
        setSpatialStatus('fallback');
      }
    }).catch(error => {
      console.warn('Spatial paper unavailable; using the print edition.', error);
      if (active) setSpatialStatus('fallback');
    });
    return () => { active = false; instance?.dispose(); if (spatial.current === instance) spatial.current = null; };
  }, []);

  useEffect(() => { spatial.current?.resize(size.width, size.height); }, [size]);
  useEffect(() => { spatial.current?.setComposition(strands, palette); }, [strands, palette]);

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
      const yAt = (x: number) => waveY(x, size.width, t, c.amount, c.motion) + pointer.strength * Math.exp(-Math.pow((x - pointer.x) / (size.width * .19), 2));
      const points = Array.from({ length: 121 }, (_, i) => {
        const x = i * size.width / 120;
        return `${i ? 'L' : 'M'}${x.toFixed(2)} ${yAt(x).toFixed(2)}`;
      });
      curve.current?.setAttribute('d', points.join(' '));
      strands.forEach((strand, i) => {
        const x = size.width * (i + .7) / (count + .4);
        const scale = size.width < 600 ? .75 : Math.min(1.03, Math.max(.76, size.width / 1120));
        anchors.current[i]?.setAttribute('transform', `translate(${x} ${yAt(x)}) scale(${scale})`);
        strand.pieces.forEach((_, j) => {
          const state = angles[i][j];
          const distance = Math.exp(-Math.pow((x - pointer.x) / (size.width * .22), 2));
          const sway = c.motion === 'breathe' ? Math.sin(t * .7 + strand.phase) * 1.7 :
            c.motion === 'wave' ? Math.cos(t * .8 - x / size.width * Math.PI * 2 - j * .25) * 5 :
              Math.sin(t * 1.1 + strand.phase - j * .4) * 3 + Math.sin(t * .43 + i) * 2;
          const target = sway * c.amount / 62 + distance * pointer.velocity * .18 / (j + 1);
          if (!c.paused && dt) {
            state.velocity += ((target - state.angle) * 35 - state.velocity * 8) * dt;
            state.angle += state.velocity * dt;
          }
          joints.current[i]?.[j]?.setAttribute('transform', `rotate(${state.angle.toFixed(3)})`);
        });
      });
      if (c.showSpace) spatial.current?.render({ time: t, dt, motion: c.motion, amount: c.amount, depth: c.depth, paused: c.paused, pointer, look: look.current });
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame); last = 0;
      if (!document.hidden && visible) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, [strands, size, count]);

  function pointerPosition(event: React.PointerEvent<SVGSVGElement | HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * size.width / rect.width, y: (event.clientY - rect.top) * size.height / rect.height };
  }
  function startDrag(event: React.PointerEvent<SVGSVGElement | HTMLCanvasElement>) {
    const point = pointerPosition(event);
    pointerDown.current = { ...point, dragged: false };
    const isAnchor = event.currentTarget instanceof HTMLCanvasElement ? spatial.current?.pick(point.x, point.y)?.anchor : (event.target as Element).closest('[data-anchor]');
    if (!isAnchor) return;
    drag.current = { active: true, ...point, lastX: point.x, strength: 0, velocity: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveDrag(event: React.PointerEvent<SVGSVGElement | HTMLCanvasElement>) {
    const point = pointerPosition(event);
    look.current = { x: point.x / size.width * 2 - 1, y: point.y / size.height * 2 - 1 };
    if (Math.hypot(point.x - pointerDown.current.x, point.y - pointerDown.current.y) > 5) pointerDown.current.dragged = true;
    if (event.currentTarget instanceof HTMLCanvasElement) event.currentTarget.style.cursor = drag.current.active ? 'grabbing' : spatial.current?.pick(point.x, point.y) ? 'pointer' : 'default';
    if (!drag.current.active) return;
    const d = drag.current;
    d.x = point.x;
    d.strength = Math.max(-85, Math.min(85, point.y - waveY(point.x, size.width, time.current, amount, motion)));
    d.velocity = Math.max(-80, Math.min(80, (point.x - d.lastX) * 6));
    d.lastX = point.x;
  }
  function endDrag(event: React.PointerEvent<SVGSVGElement | HTMLCanvasElement>) {
    drag.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  async function download() {
    if (showSpace && spatial.current) {
      const image = await spatial.current.snapshot();
      if (image) { saveBlob(image, 'png'); setNotice(zh ? '已保存这一刻的立体画面 PNG' : 'Saved this spatial moment as a PNG'); }
      else setNotice(zh ? '暂时无法保存，请再试一次' : 'Could not save. Please try again.');
      return;
    }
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
    link.href = url; link.download = `loose-connections-${String(edition).padStart(3, '0')}.${extension}`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function clickCard(event: React.MouseEvent<HTMLCanvasElement>) {
    if (pointerDown.current.dragged) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const hit = spatial.current?.pick((event.clientX - rect.left) * size.width / rect.width, (event.clientY - rect.top) * size.height / rect.height);
    if (hit && !hit.anchor) changeStrand(hit.strand);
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
        <Glyph piece={piece} color={colors.colors[piece.color]} />
      </g>
      <g transform={`translate(0 ${gap + pieceHeight(piece)})`}>{renderPieces(strand, i, j + 1)}</g>
    </g>;
  }

  return <div ref={root} className={`lc-app${embedded ? ' lc-embedded' : ''}`} style={{ '--lc-paper': colors.paper, '--lc-ink': colors.ink, '--lc-accent': colors.colors[0] } as React.CSSProperties}>
    <header className="lc-header">
      <a href={`${import.meta.env.BASE_URL}#/explore`} target={embedded ? '_top' : undefined}><ArrowLeft size={14} /> Explore <span>/ Generative</span></a>
      <span className="lc-header-note">AN ONGOING PLAYGROUND</span>
      <button className="lc-language" onClick={() => setZh(value => !value)} aria-label={zh ? 'Switch to English' : '切换中文'}>{zh ? 'EN' : '中文'} <ArrowUpRight size={12} /></button>
    </header>
    <main>
      <div className="lc-intro"><div><p className="lc-eyebrow">N° 001 — PAPER, SPACE & A LITTLE CHANCE</p><h1>Loose <em>connections.</em><span className="lc-title-dot">✳</span></h1></div>
        <p className="lc-description">{zh ? <>一点联结，一点自由。<br />让纸片悬在光里，在空间里错落排开，各自转面，偶尔游离出原来的队列。</> : <>A little structure. A little freedom.<br />Paper forms, layered in space, each turning softly.</>}</p>
      </div>
      <div ref={stage} className={`lc-stage${showSpace ? ' lc-spatial' : ''}`}>
        <div className="lc-scene-tools">
          <div className="lc-view-switch" aria-label={zh ? '画面维度' : 'View'}>
            <button aria-pressed={view === 'space'} disabled={spatialStatus !== 'ready'} onClick={() => setView('space')}>{zh ? '立体' : 'Spatial'}<span>03D</span></button>
            <button aria-pressed={view === 'print' || spatialStatus === 'fallback'} onClick={() => setView('print')}>{zh ? '平面' : 'Print'}<span>02D</span></button>
          </div>
          {showSpace && <div className="lc-lens-controls">
            <label>{zh ? '空间层级' : 'LAYERS'}<input aria-label={zh ? '空间层级' : 'Spatial layers'} type="range" min="0" max="100" value={depth} onChange={event => setDepth(Number(event.target.value))} /><output>{depth}%</output></label>
          </div>}
        </div>
        <canvas ref={canvas} className="lc-webgl" aria-hidden={!showSpace} role="img" aria-label={zh ? '无字彩色图形在空间层级间各自转动；拖动圆点拨动，点击图形重新组合' : 'Unlettered colored forms turn independently at different depths. Drag a dot to stir the air; click a form to remix.'} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onPointerLeave={() => { look.current = { x: 0, y: 0 }; }} onLostPointerCapture={() => { drag.current.active = false; }} onClick={clickCard} />
        {showSpace && <div className="lc-strand-buttons">{strands.map((_, i) => <button key={i} style={{ left: `${(i + .7) / (count + .4) * 100}%` }} onClick={() => changeStrand(i)} aria-label={zh ? `重新组合第 ${i + 1} 串图形` : `Remix strand ${i + 1}`}>{String(i + 1).padStart(2, '0')} <span>↻</span></button>)}</div>}
        {spatialStatus === 'fallback' && <p className="lc-fallback" role="status">{zh ? '此设备暂不支持立体画面，已切换为平面版。' : 'Spatial rendering is unavailable. Showing the print edition.'}</p>}
        <svg ref={svg} aria-hidden={showSpace} viewBox={`0 0 ${size.width} ${size.height}`} className="lc-canvas" aria-label={zh ? '彩色图形悬挂在一条流动的曲线上，拖动圆点可以拨动曲线' : 'Colorful shapes hang from a flowing line. Drag the dots to move the line.'} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={() => { drag.current.active = false; }}>
          <defs><linearGradient id="lc-thread" x1="0" x2="1"><stop stopColor={colors.colors[3]} /><stop offset=".35" stopColor={colors.colors[1]} /><stop offset=".67" stopColor={colors.colors[1]} /><stop offset="1" stopColor={colors.colors[0]} /></linearGradient>
            <PrintDefinitions paper={colors.paper} />
          </defs>
          <Paper width={size.width} height={size.height} color={colors.paper} />
          <path ref={curve} fill="none" stroke="url(#lc-thread)" strokeWidth="2.3" />
          {strands.map((strand, i) => <g key={`${seed}-${count}-${i}`} ref={node => { anchors.current[i] = node; }}>
            <g data-anchor="true" className="lc-anchor"><circle data-hit="true" r="24" fill="transparent" /><circle r="9.5" fill={colors.colors[[1, 3, 0, 1, 3][i]]} /></g>
            {renderPieces(strand, i)}
          </g>)}
          {strands.map((_, i) => <text key={i} x={size.width * (i + .7) / (count + .4)} y={size.height - 22} fill={colors.ink} opacity=".36" fontSize="9" fontFamily="monospace" textAnchor="middle">{String(i + 1).padStart(2, '0')}</text>)}
        </svg>
        <div className="lc-stage-caption"><span className="lc-live-dot" data-paused={paused} />{paused ? (zh ? '这一刻，停一停' : 'A moment, held still') : (zh ? '拖动圆点，拨动一阵风 · 点图形，换个组合' : 'Drag a dot to stir the air · Click a shape to remix')}</div>
      </div>
      <section className="lc-controls" aria-label={zh ? '动效控制' : 'Motion controls'}>
        <div className="lc-control-block lc-motion"><span className="lc-control-label">{zh ? '运动方式' : 'MOVEMENT'}</span><div className="lc-segmented">{modes.map((mode, i) => <button key={mode} aria-pressed={motion === mode} onClick={() => setMotion(mode)}>{(zh ? ['随风', '波浪', '呼吸'] : ['Breeze', 'Wave', 'Breathe'])[i]}</button>)}</div></div>
        <div className="lc-control-block lc-color"><span className="lc-control-label">{zh ? '色彩' : 'PALETTE'}</span><div className="lc-palettes">{PALETTES.map((p, i) => <button key={i} aria-label={p.name[zh ? 0 : 1]} title={p.name[zh ? 0 : 1]} aria-pressed={palette === i} onClick={() => setPalette(i)} style={{ background: p.paper }}>{[p.colors[0], p.colors[1], p.colors[3]].map(color => <span key={color} style={{ background: color }} />)}</button>)}</div></div>
        <label className="lc-control-block lc-range"><span className="lc-control-label">{zh ? '风的速度' : 'TEMPO'}<output>{speed.toFixed(1)}×</output></span><input type="range" min=".2" max="2" step=".1" value={speed} onChange={event => setSpeed(Number(event.target.value))} /></label>
        <label className="lc-control-block lc-range"><span className="lc-control-label">{zh ? '起伏' : 'AMPLITUDE'}<output>{Math.round(amount / 100 * 100)}%</output></span><input type="range" min="0" max="100" step="1" value={amount} onChange={event => setAmount(Number(event.target.value))} /></label>
        <div className="lc-actions"><button className="lc-icon-button" onClick={() => setPaused(value => !value)} aria-label={paused ? (zh ? '播放' : 'Play') : (zh ? '暂停' : 'Pause')} title={zh ? '播放 / 暂停 · 空格' : 'Play / pause · Space'}>{paused ? <Play size={17} /> : <Pause size={17} />}</button><button className="lc-remix" onClick={shuffle}><Shuffle size={15} />{zh ? '重新组合' : 'Remix'}</button><button className="lc-icon-button" onClick={reset} aria-label={zh ? '恢复原始构图' : 'Reset composition'} title={zh ? '恢复原始构图' : 'Reset composition'}><RotateCcw size={15} /></button><button className="lc-icon-button" onClick={download} aria-label={showSpace ? (zh ? '保存 PNG' : 'Save PNG') : (zh ? '保存 SVG' : 'Save SVG')} title={showSpace ? (zh ? '保存 PNG' : 'Save PNG') : (zh ? '保存 SVG' : 'Save SVG')}><ArrowDownToLine size={17} /></button></div>
      </section>
    </main>
    <footer className="lc-footer"><span>LOOSE CONNECTIONS <span className="lc-footer-divider">/</span> {zh ? '松散的联结' : 'A STUDY IN PLAY'}</span><span className="lc-notice" role="status">{notice || (zh ? '没有标准答案，只有下一种可能。' : 'No right answers. Just another possibility.')}</span><span>COMPOSITION {String(edition).padStart(3, '0')}</span></footer>
  </div>;
}
const mount = document.getElementById('root')!;
const reactRoot = import.meta.hot?.data.looseConnectionsRoot ?? createRoot(mount);
if (import.meta.hot) import.meta.hot.data.looseConnectionsRoot = reactRoot;
reactRoot.render(<App />);
