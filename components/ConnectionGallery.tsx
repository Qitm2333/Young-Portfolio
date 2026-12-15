import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { Language } from '../types';
import { connectionStudies as studies, connectionStudio, connectionPlayground } from '../src/data/connection';
import './connection-gallery.css';

const base = import.meta.env.BASE_URL;
const media = base + 'experiments/connection/';
const number = (i: number) => String(i + 1).padStart(2, '0');

function Loop({ id, playing }: { id: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const video = ref.current!;
    const sync = () => {
      if (playing && visible && !document.hidden) {
        if (!video.src) video.src = media + id + '.mp4';
        void video.play().catch(() => { /* The full-size player also offers manual playback. */ });
      } else video.pause();
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [id, playing, visible]);
  return <video ref={ref} muted playsInline loop aria-hidden="true" poster={media + id + '.webp'} />;
}

export function ConnectionGallery({ language }: { language: Language }) {
  const zh = language === 'zh';
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = index === null ? null : studies[index];
  const title = (study: typeof studies[number]) => zh ? study.zh : study.title;
  const studio = (query: string) => base + connectionStudio + '?lang=' + language + '&' + query + '&glow=1&paper=air&wash=spread&paperSpeed=0.65&paperDensity=80';
  const step = (delta: number) => setIndex(i => i === null ? null : (i + delta + studies.length) % studies.length);
  return <section className="connection" aria-labelledby="connection-title">
    <div className="connection-row">
      <Link to="/explore"><ArrowLeft />{zh ? '全部实验' : 'All experiments'}</Link>
      <button type="button" onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}
        {playing ? (zh ? '暂停全部' : 'Pause all') : (zh ? '播放全部' : 'Play all')}</button>
    </div>
    <h2 id="connection-title">Connection</h2>
    <p>{zh ? '一根绳子，几枚挂饰。拉开、松手，让风把字母和图形串起来。' : 'Shapes and letters strung together. Six studies in wind, inertia and growth.'}</p>
    <div className="connection-grid">{studies.map((study, i) => (
      <figure key={study.id}>
        <button type="button" aria-label={(zh ? '放大观看：' : 'View ') + title(study)} onClick={() => {
          setIndex(i);
          dialog.current?.showModal();
        }}><Loop id={study.id} playing={playing && !current} /></button>
        <figcaption className="connection-row"><span><small>{number(i)}</small>{title(study)}</span>
          <a href={studio(study.query)} aria-label={(zh ? '调节参数：' : 'Experiment with ') + title(study)}>{zh ? '动手试试' : 'Try it'}<ArrowUpRight /></a>
        </figcaption>
      </figure>
    ))}</div>
    <footer className="connection-row">
      <a href={base + connectionPlayground + '?lang=' + language}>{zh ? '早期实验' : 'Playground'}<ArrowUpRight /></a>
      <a href={base + connectionStudio + '?lang=' + language}>{zh ? '动态图版' : 'Motion edition'}<ArrowUpRight /></a>
    </footer>
    <dialog ref={dialog} aria-label={current ? title(current) : 'Connection'} onClose={() => setIndex(null)}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
      }}>
      {current && index !== null && <>
        <div className="connection-row"><span>{number(index)} / {number(studies.length)}　{title(current)}</span>
          <button onClick={() => dialog.current?.close()} aria-label={zh ? '关闭' : 'Close'}><X /></button></div>
        <video key={current.id} controls muted loop playsInline autoPlay poster={media + current.id + '.webp'} src={media + current.id + '.mp4'} />
        <div className="connection-row">
          <button onClick={() => step(-1)} aria-label={zh ? '上一张' : 'Previous'}><ChevronLeft /></button>
          <a href={studio(current.query)}>{zh ? '动手试试' : 'Try it'}<ArrowUpRight /></a>
          <button onClick={() => step(1)} aria-label={zh ? '下一张' : 'Next'}><ChevronRight /></button>
        </div>
      </>}
    </dialog>
  </section>;
}
