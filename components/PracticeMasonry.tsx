import React, { useEffect, useRef, useState } from 'react';
import type { Language } from '../types';
import { PRACTICE_ITEMS } from '../src/data/practice';
import { toJsDelivr } from '../src/utils/cdn';
import './practice-masonry.css';

// Shuffle once per page load, so switching filters or languages keeps the arrangement.
const fragments = [...PRACTICE_ITEMS];
for (let i = fragments.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [fragments[i], fragments[j]] = [fragments[j], fragments[i]];
}

function PracticeClip({ url, label }: { url: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const syncPlayback = () => {
      if (visible && !document.hidden && !preference.matches) {
        void element.play().catch(() => { /* Autoplay can be disabled by the browser. */ });
      } else {
        element.pause();
      }
    };
    const updatePreference = () => {
      setReducedMotion(preference.matches);
      syncPlayback();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) setLoad(true);
      syncPlayback();
    });
    observer.observe(element);
    element.addEventListener('canplay', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    preference.addEventListener('change', updatePreference);
    return () => {
      observer.disconnect();
      element.removeEventListener('canplay', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
      preference.removeEventListener('change', updatePreference);
      element.pause();
    };
  }, []);

  return <video ref={video} src={load ? toJsDelivr(url) : undefined} muted loop playsInline
    controls={reducedMotion} preload="metadata" aria-label={label} />;
}

/** Shared media source and intrinsic proportions, independent of the site's visual edition. */
export function PracticeMasonry({ language }: { language: Language }) {
  const label = language === 'zh' ? '片段' : 'Fragments';
  return <section className="practice-masonry" aria-label={label}>
    {fragments.map((item, index) => <div className="practice-masonry-item" key={item.id} data-fragment-id={item.id}>
      <PracticeClip url={item.url} label={`${label} ${index + 1}`} />
    </div>)}
  </section>;
}
