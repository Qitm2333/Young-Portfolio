import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { projectCaseUrl } from '../../../src/data/projectResources';
import { Poster, STUDIES } from './Posters';
import { LOOP_MS, mod } from './motion';
import './style.css';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
const review = params.get('review') === '1';
const REVIEW_TIMES = [0, 520, 620, 750, 950, 1400, 2700, 4780, 4880, 5060, 5260, 5750, 6350, 6730, 7000, 7199];
const page = Number(params.get('page'));
const initialPage = page >= 1 && page <= STUDIES.length && Number.isInteger(page) ? page - 1 : capture ? 0 : null;
const startTime = params.has('time') ? mod(Number(params.get('time')) || 0, LOOP_MS) : 2700;

function App() {
  const [selected, setSelected] = useState<number | null>(initialPage);
  const [paused, setPaused] = useState(() => review || params.get('paused') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [time, setTime] = useState(startTime);
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const clock = useRef({ time: startTime, last: 0 });
  const seek = useCallback((value: number) => { clock.current.time = value; setTime(value); }, []);
  const select = useCallback((index: number | null) => {
    setSelected(index);
    const url = new URL(location.href);
    if (index === null) { url.searchParams.delete('page'); url.searchParams.delete('capture'); }
    else url.searchParams.set('page', String(index + 1));
    history.replaceState(null, '', url);
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    let active = true;
    void document.fonts.ready.then(() => { if (active) setReady(true); });
    const visibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    return () => { active = false; document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (paused || hidden || !ready) return;
    let id: number;
    clock.current.last = 0;
    const animate = (now: number) => {
      if (clock.current.last) clock.current.time = mod(clock.current.time + Math.min(64, now - clock.current.last), LOOP_MS);
      clock.current.last = now;
      setTime(clock.current.time);
      id = requestAnimationFrame(animate);
    };
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [paused, ready, hidden]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) return;
      if (event.code === 'Space') { event.preventDefault(); setPaused(p => !p); }
      if (event.code === 'KeyR') seek(0);
      if (event.code === 'Escape') { if (capture) location.href = './'; else select(null); }
      if (selected !== null && event.code === 'ArrowRight') select((selected + 1) % STUDIES.length);
      if (selected !== null && event.code === 'ArrowLeft') select((selected + STUDIES.length - 1) % STUDIES.length);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [selected, select, seek]);
  const indices = selected === null ? STUDIES.map((_, i) => i) : [selected];
  return <main className={`lab${selected !== null ? ' lab-single' : ''}${capture ? ' lab-capture' : ''}${review ? ' lab-review' : ''}`} data-ready={ready}>
    {!capture && <>
      <header className="lab-header">
        <a className="lab-back" href={projectCaseUrl('torras-little-ice')}>↖ 小冰块 <span>/ DESIGN LAB</span></a>
        <div className="lab-tools"><a href="../playground/index.html?lang=en">互动实验 ↗</a><button onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? '播放' : '暂停'} <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span></button></div>
      </header>
      <div className="lab-intro"><div className="intro-title"><span className="lab-eyebrow">DESIGN STUDY / 03</span><h1>In between<span className="title-period">.</span></h1></div><p>字、图像与一点余地。<br /><span>Three experiments with a shape in motion.</span></p></div>
      <nav className="lab-nav" aria-label="设计实验">{STUDIES.map((study, index) => <button key={study.id} className={selected === index ? 'active' : ''} onClick={() => select(index)}><span>0{index + 1}</span> {study.label}</button>)}<button className={`nav-all${selected === null ? ' active' : ''}`} onClick={() => select(null)}>全部 ↗</button></nav>
    </>}
    {review ? <div className="review-frames">{REVIEW_TIMES.map(frame => <figure key={frame}><Poster index={selected ?? 0} time={frame} /><figcaption>{frame}ms</figcaption></figure>)}</div> : <div className="lab-sheets">{indices.map(index => <section className="lab-sheet" key={STUDIES[index].id}>
      <button className="poster-wrap" aria-label={capture ? '播放或暂停海报' : `查看 ${STUDIES[index].name}`} onClick={() => capture ? setPaused(p => !p) : select(index)}>
        <Poster index={index} time={time} />
      </button>
      {!capture && <div className="sheet-label"><div><span className="sheet-section">0{index + 1} / {STUDIES[index].section}</span><h2>{STUDIES[index].name}</h2></div><div className="sheet-links"><button onClick={() => select(index)} aria-label={`单张查看 ${STUDIES[index].name}`}>放大 ↗</button><a href={`?page=${index + 1}&review=1`} target="_blank" rel="noreferrer">序列帧 ↗</a><a href={`?page=${index + 1}&capture=1`} target="_blank" rel="noreferrer">纯画面 ↗</a></div></div>}
    </section>)}</div>}
    {!capture && <>
      <div className="transport"><button className="restart" onClick={() => { seek(0); setPaused(false); }} aria-label="从头播放">↺</button><span className="transport-title">{paused ? 'PAUSED' : 'PLAYING'}</span><input aria-label="逐帧时间轴" type="range" min="0" max={LOOP_MS - 1} step="1" value={Math.round(time)} onChange={event => { setPaused(true); seek(Number(event.target.value)); }} /><output>{(time / 1000).toFixed(2)} <span>/ 7.20s</span></output><button className="keyframe" onClick={() => { setPaused(true); seek(2700); }}>看构图</button></div>
      <footer className="lab-footer"><span>1080 × 1440 · 3:4 · {ready ? 'READY' : 'LOADING'}</span><span>空格暂停 · R 重播 · 单张 ← → 翻页</span><span>YOUNG © 2026</span></footer>
    </>}
  </main>;
}

// The entry can be evaluated again while tuning a poster. Reuse the React root
// across Vite updates so the preview stays mounted without duplicate roots.
const root = import.meta.hot?.data.root ?? createRoot(document.getElementById('root')!);
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<App />);
