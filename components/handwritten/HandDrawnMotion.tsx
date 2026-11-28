import { HANDWRITTEN_DESIGN } from '../../src/data/handwrittenDesign';
import React, { useEffect, useRef } from 'react';
import camera from '../../public/icon-studies/little-camera.svg?raw';
import tea from '../../public/icon-studies/little-tea.svg?raw';
import person from '../../public/icon-studies/little-person.svg?raw';
import flower from '../../public/icon-studies/little-flower.svg?raw';
import observer from '../../public/illustration-studies/closer-look.svg?raw';
import letter from '../../public/illustration-studies/a-little-letter.svg?raw';
import envelope from '../../public/icon-studies/little-envelope.svg?raw';
import '../../src/styles/hand-drawn-motion.css';

type MotionName = 'camera' | 'tea' | 'person' | 'flower' | 'envelope' | 'closer-look' | 'a-little-letter';

const drawings: Record<MotionName, { source: string; parts: Record<number, string> }> = {
  envelope: { source: envelope, parts: { 1: 'envelope-fold', 4: 'envelope-marks' } },
  camera: { source: camera, parts: { 0: 'camera-body', 1: 'camera-lens', 2: 'camera-lens', 3: 'camera-shutter', 4: 'camera-click' } },
  tea: {
    // Separate the steam from the saucer so the cup can stay on the table.
    source: tea.replace('M24 17', '"/><path d="M24 17').replace(' M36 16', '"/><path d="M36 16'),
    parts: { 4: 'steam steam-one', 5: 'steam steam-two' },
  },
  person: { source: person, parts: { 0: 'person-head', 1: 'person-body', 2: 'person-feet' } },
  flower: { source: flower, parts: { 0: 'flower-petals', 1: 'flower-center' } },
  'closer-look': { source: observer, parts: {
    2: 'observer-head', 3: 'observer-arm', 4: 'observer-arm', 5: 'observer-arm', 6: 'observer-arm', 7: 'observer-arm',
    11: 'observer-sprout', 12: 'observer-sprout', 13: 'observer-sprout', 14: 'observer-sprout',
  } },
  'a-little-letter': { source: letter, parts: { 0: 'letter-foot-left', 1: 'letter-foot-right', 3: 'letter-head', 4: 'letter-hand' } },
};

// Three fixed redraws, rather than random changes during rendering. Each control
// point shifts a fraction of a pixel; the silhouette and the ink colour stay put.
function redraw(markup: string, frame: number, scale: number) {
  let point = 0;
  return markup.replace(/\bd="([^"]+)"/g, (_, path: string) => {
    const redrawn = path.replace(/-?\d*\.?\d+/g, coordinate => {
      const drift = Math.sin(++point * 12.9898 + frame * 78.233) * scale;
      return (Number(coordinate) + drift).toFixed(2);
    });
    return `d="${redrawn}"`;
  });
}

const artwork = Object.fromEntries(Object.entries(drawings).map(([name, drawing]) => {
  const viewBox = drawing.source.match(/viewBox="([^"]+)"/)![1];
  let pathIndex = 0;
  const markup = drawing.source
    .replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
    .replace(/<(title|desc)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<path /g, () => `<path class="hand-motion-part ${drawing.parts[pathIndex++] ?? ''}" `);
  const illustration = name === 'closer-look' || name === 'a-little-letter';
  const frames = [0, 1, 2].map(frame => redraw(markup, frame, illustration ? 1.05 : .26));
  return [name, { viewBox, frames }];
})) as Record<MotionName, { viewBox: string; frames: string[] }>;

/** Decorative, local SVG animation. Text and navigation icons stay still. */
export function HandDrawnMotion({ name, className = '' }: { name: MotionName; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const drawing = artwork[name];
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let visible = true;
    const update = () => { element.dataset.motionPaused = String(!visible || document.hidden); };
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      update();
    }, { rootMargin: '24px' });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  return <span ref={ref} className={`hand-motion-art hand-motion-${name} ${className}`} aria-hidden="true">
    <svg viewBox={drawing.viewBox} fill="none" stroke="currentColor" strokeWidth={HANDWRITTEN_DESIGN.icons.stroke} strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {drawing.frames.map((markup, index) => <g key={index} className={`hand-ink-frame hand-ink-frame-${index}`} dangerouslySetInnerHTML={{ __html: markup }} />)}
    </svg>
  </span>;
}
