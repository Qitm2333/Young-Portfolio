import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HANDWRITTEN_VARIABLES } from '../../../src/data/handwrittenDesign';
import { VIBE_DESIGN_EPISODE as episode, type VibeSlide } from '../../../src/data/vibeDesign';
import { Poster } from './Posters';
import './poster.css';
import { projectCaseUrl, YOUNG25_PROJECT_ID } from '../../../src/data/projectResources';

const params = new URLSearchParams(location.search);
const initialPage = Number(params.get('page'));
const capture = params.get('capture') === '1';
const initialIndex = Number.isInteger(initialPage) && initialPage >= 1 && initialPage <= episode.slides.length ? initialPage - 1 : capture ? 0 : null;

function PosterFrame({ slide, index }: { slide: VibeSlide; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const element = ref.current!;
    const measure = () => setScale(element.getBoundingClientRect().width / episode.width);
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' });
    observer.observe(element);
    measure();
    return () => { resize.disconnect(); observer.disconnect(); };
  }, []);
  return <div ref={ref} className="poster-frame" data-visible={visible} style={{ aspectRatio: '3 / 4' }}>
    <div className="poster-scale" style={{ transform: `scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}><Poster slide={slide} index={index} /></div>
  </div>;
}

function App() {
  const [selected, setSelected] = useState<number | null>(initialIndex);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const restart = () => document.getAnimations().forEach(animation => {
    const target = (animation.effect as KeyframeEffect | null)?.target;
    if (target instanceof Element && target.closest('.poster')) animation.currentTime = 0;
  });
  const select = (index: number | null) => {
    setSelected(index);
    const url = new URL(location.href);
    if (index === null) { url.searchParams.delete('page'); url.searchParams.delete('capture'); }
    else url.searchParams.set('page', String(index + 1));
    history.replaceState(null, '', url);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    let active = true;
    void document.fonts.ready.then(() => { if (active) { setReady(true); restart(); } });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.code === 'Space') { event.preventDefault(); setPaused(value => !value); }
      if (event.code === 'KeyR') restart();
      if (event.code === 'Escape') { if (capture) location.href = './'; else select(null); }
      if (selected !== null && event.code === 'ArrowRight') select((selected + 1) % episode.slides.length);
      if (selected !== null && event.code === 'ArrowLeft') select((selected + episode.slides.length - 1) % episode.slides.length);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [selected]);
  const shown = selected === null ? episode.slides.map((slide, index) => ({ slide, index })) : [{ slide: episode.slides[selected], index: selected }];
  return <main className={`vibe-edition${selected !== null ? ' single-edition' : ''}${capture ? ' capture-edition' : ''}${paused ? ' is-paused' : ''}`} style={HANDWRITTEN_VARIABLES} data-ready={ready}>
    {!capture && <>
      <header className="edition-header"><div><a href={projectCaseUrl(YOUNG25_PROJECT_ID)} className="edition-brand">← Young 25</a><h1>VibeDesign 的第一天</h1><p>8 张动态画面 · 3:4 · 1080 × 1440</p></div><div className="edition-actions"><button onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? '继续播放' : '暂停'}</button><button onClick={restart}>重新播放</button>{selected !== null && <button onClick={() => select(null)}>查看全部</button>}</div></header>
      <nav className="edition-nav" aria-label="画册页面">{episode.slides.map((slide, index) => <button key={slide.id} aria-current={selected === index ? 'page' : undefined} onClick={() => selected === null ? document.getElementById(`sheet-${slide.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : select(index)}>{String(index + 1).padStart(2, '0')} <span>{slide.label}</span></button>)}</nav>
    </>}
    <div className="edition-sheets">{shown.map(({ slide, index }) => <section className="edition-sheet" id={`sheet-${slide.id}`} key={slide.id}>
      {!capture && <div className="sheet-meta"><span>{String(index + 1).padStart(2, '0')} / {slide.section}</span><div><button onClick={() => select(index)}>单张</button><a href={`?page=${index + 1}&capture=1`} target="_blank" rel="noreferrer">录制画面 ↗</a></div></div>}
      <PosterFrame slide={slide} index={index} />
    </section>)}</div>
    {!capture && <footer className="edition-footer"><span>{ready ? '字体已就绪' : '字体准备中…'} · 空格暂停 / R 重播 / 单张模式下 ← → 翻页</span><span>Young / Day 01</span></footer>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
