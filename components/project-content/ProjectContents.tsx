import React, { useEffect, useId, useRef, useState } from 'react';
import type { ContentSection, Language } from '../../types';
import { getProjectChapters } from '../../src/data/projectChapters';
import './project-contents.css';

export function ProjectContents({ projectId, sections, language }: { projectId: string; sections?: ContentSection[]; language: Language }) {
  const chapters = getProjectChapters(projectId, sections);
  const [current, setCurrent] = useState(chapters[0]?.id || '');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const menuId = useId();
  const signature = chapters.map(chapter => chapter.id).join('|');
  useEffect(() => {
    if (chapters.length < 3) return;
    setOpen(false);
    let frame = 0;
    const update = () => {
      frame = 0;
      // The expanded list is an overlay, so it cannot change the reading threshold.
      const nav = ref.current;
      const threshold = (nav ? parseFloat(getComputedStyle(nav).top) + nav.offsetHeight : 60) + 30;
      const reached = chapters.filter(chapter => (document.getElementById(chapter.id)?.getBoundingClientRect().top ?? Infinity) <= threshold);
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      setCurrent(atEnd ? chapters.at(-1)!.id : reached.at(-1)?.id || chapters[0].id);
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(scroll);
    const content = document.getElementById(chapters[0].id)?.parentElement;
    if (content) observer.observe(content);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    update();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', scroll); };
  }, [projectId, signature]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  if (chapters.length < 3) return null;
  const navigate = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    setOpen(false); setCurrent(id);
    // Close the menu before moving focus into the chosen chapter.
    requestAnimationFrame(() => {
      const nav = ref.current;
      const offset = nav ? parseFloat(getComputedStyle(nav).top) + nav.offsetHeight : 60;
      const top = window.scrollY + element.getBoundingClientRect().top - offset - 28;
      window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      element.focus({ preventScroll: true });
    });
  };
  return <nav ref={ref} className="project-contents" data-open={open} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }} aria-label={language === 'zh' ? '本页目录' : 'On this page'}>
    <button type="button" className="project-contents-toggle" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(value => !value)} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
      <span>{language === 'zh' ? '目录' : 'Contents'}</span><span>{chapters.find(chapter => chapter.id === current)?.title}</span><span aria-hidden="true">{open ? '−' : '+'}</span>
    </button>
    <div className="project-contents-links" id={menuId} onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); ref.current?.querySelector<HTMLButtonElement>('button')?.focus(); } }}>
      {chapters.map(chapter => <button type="button" key={chapter.id} aria-current={chapter.id === current ? 'location' : undefined} onClick={() => navigate(chapter.id)}>{chapter.title}</button>)}
    </div>
  </nav>;
}
