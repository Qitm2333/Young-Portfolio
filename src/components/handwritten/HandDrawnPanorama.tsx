import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../../types';
import { performPanorama, type PanoramaPerformance } from './panoramaActions';
import explore from '../../../public/illustration-studies/panorama-explore.svg?raw';
import make from '../../../public/illustration-studies/panorama-make.svg?raw';
import read from '../../../public/illustration-studies/panorama-read.svg?raw';
import grow from '../../../public/illustration-studies/panorama-grow.svg?raw';
import connect from '../../../public/illustration-studies/panorama-connect.svg?raw';
import '../../styles/hand-drawn-panorama.css';

const scenes: Record<string, string> = {
  dashboard: explore, portfolio: make, explore: grow, articles: read, about: grow, contact: connect,
};

// Hold three slightly different ink contours; each scene has its own actors and actions.
const drawings = Object.fromEntries(Object.entries(scenes).map(([page, source]) => {
  const markup = source.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
    .replace(/<(title|desc)\b[^>]*>[\s\S]*?<\/\1>/g, '');
  const frames = [0, 1, 2].map(frame => {
    let point = 0;
    return markup.replace(/\bd="([^"]+)"/g, (_, path: string) => `d="${path.replace(/-?\d*\.?\d+/g,
      value => (Number(value) + Math.sin(++point * 11.73 + frame * 6.81) * .18).toFixed(2))}"`);
  });
  return [page, frames];
}));

function positionScene(markup: string, width: number) {
  const scale = Math.min(1, (width - 20) / 330);
  return markup
    .replace('data-anchor="center" transform="translate(320 0)"', `transform="translate(${width / 2} ${128 * (1 - scale)}) scale(${scale})"`)
    .replace('data-anchor="right" transform="translate(606 0)"', `transform="translate(${width - 34} 0)"`);
}

/** Shared spacing, independently drawn scenes, and a composition that follows its container. */
export function HandDrawnPanorama({ page, language = 'en' }: { page: string; language?: Language }) {
  const ref = useRef<HTMLButtonElement>(null);
  const playing = useRef<Animation[]>([]);
  const performance = useRef<PanoramaPerformance | null>(null);
  const [performing, setPerforming] = useState(false);
  const [viewport, setViewport] = useState({ width: 650, height: 100, mobile: false });
  // A shallower mobile banner reveals more scenery without stretching the figures.
  const width = viewport.mobile ? Math.round(viewport.width * 128 / viewport.height) : viewport.width;
  const frames = drawings[page] ?? drawings.dashboard;
  // Keep the SVG DOM intact when the performance state changes. Replacing the
  // raw markup would detach animated actors and restart their idle animations.
  const drawing = useMemo(() => <svg viewBox={`0 0 ${width} 128`} fill="none" stroke="#35372f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true">
    {frames.map((markup, index) => <g key={index} className={`hand-panorama-frame hand-panorama-frame-${index}`} dangerouslySetInnerHTML={{ __html: positionScene(markup, width) }} />)}
  </svg>, [frames, width]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      setViewport({
        width: Math.max(40, Math.round(bounds.width)),
        height: Math.max(1, bounds.height),
        mobile: window.matchMedia('(max-width: 700px)').matches,
      });
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    let visible = true;
    const pause = () => {
      element.dataset.motionPaused = String(!visible || document.hidden);
      if (!visible || document.hidden) playing.current.forEach(animation => animation.finish());
    };
    const visibility = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; pause(); });
    visibility.observe(element);
    document.addEventListener('visibilitychange', pause);
    pause();
    return () => {
      resize.disconnect(); visibility.disconnect(); document.removeEventListener('visibilitychange', pause);
      const previous = playing.current;
      playing.current = [];
      performance.current?.release();
      performance.current = null;
      previous.forEach(animation => animation.cancel());
    };
  }, []);

  const play = () => {
    if (!ref.current || playing.current.length) return;
    const scene = performPanorama(ref.current, page);
    const { animations } = scene;
    performance.current = scene;
    playing.current = animations;
    setPerforming(true);
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (playing.current !== animations) return;
      scene.release();
      performance.current = null;
      playing.current = [];
      setPerforming(false);
    });
  };
  const names: Record<string, string> = language === 'zh'
    ? { dashboard: '地图探索', portfolio: '一起画画', explore: '好奇心发芽', contact: '传话与回应', articles: '翻一页书' }
    : { dashboard: 'Explore the map', portfolio: 'Make a picture', explore: 'Grow an idea', contact: 'A message and a reply', articles: 'Turn a page' };
  return <button type="button" ref={ref} className="hand-panorama" data-compact={width < (viewport.mobile ? 440 : 540)} data-scene={page}
    data-performing={performing} onClick={play} aria-label={`${language === 'zh' ? '播放插画' : 'Play illustration'}: ${names[page] ?? names.dashboard}`}>
    {drawing}
  </button>;
}
