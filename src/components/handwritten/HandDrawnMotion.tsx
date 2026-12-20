import { HANDWRITTEN_DESIGN } from '../../data/handwrittenDesign';
import React, { useEffect, useRef } from 'react';
import camera from '../../../public/icon-studies/little-camera.svg?raw';
import tea from '../../../public/icon-studies/little-tea.svg?raw';
import person from '../../../public/icon-studies/little-person.svg?raw';
import flower from '../../../public/icon-studies/little-flower.svg?raw';
import observer from '../../../public/illustration-studies/closer-look.svg?raw';
import letter from '../../../public/illustration-studies/a-little-letter.svg?raw';
import envelope from '../../../public/icon-studies/little-envelope.svg?raw';
import peek from '../../../public/illustration-studies/widget-peek.svg?raw';
import perch from '../../../public/illustration-studies/widget-perch.svg?raw';
import inspect from '../../../public/illustration-studies/widget-inspect.svg?raw';
import tinker from '../../../public/illustration-studies/widget-tinker.svg?raw';
import photographer from '../../../public/illustration-studies/widget-camera.svg?raw';
import hang from '../../../public/illustration-studies/widget-hang.svg?raw';
import hoist from '../../../public/illustration-studies/widget-hoist.svg?raw';
import balance from '../../../public/illustration-studies/widget-balance.svg?raw';
import nap from '../../../public/illustration-studies/widget-nap.svg?raw';
import climb from '../../../public/illustration-studies/widget-climb.svg?raw';
import swing from '../../../public/illustration-studies/widget-swing.svg?raw';
import dive from '../../../public/illustration-studies/widget-dive.svg?raw';
import handstand from '../../../public/illustration-studies/widget-handstand.svg?raw';
import fish from '../../../public/illustration-studies/widget-fish.svg?raw';
import stitch from '../../../public/illustration-studies/widget-stitch.svg?raw';
import float from '../../../public/illustration-studies/widget-float.svg?raw';
import bigEyeEdge from '../../../public/project-assets/torras-products/big-eye-edge.svg?raw';
import littleIceEdge from '../../../public/project-assets/torras-products/little-ice-edge.svg?raw';
import bubbleEdge from '../../../public/project-assets/torras-products/bubble-edge.svg?raw';
import type { HandCharacterPose } from '../../data/handwrittenCharacters';
import type { HomeProductId } from '../../data/handwrittenHome';
import '../../styles/hand-drawn-motion.css';

type MotionName = 'camera' | 'tea' | 'person' | 'flower' | 'envelope' | 'closer-look' | 'a-little-letter' | `widget-${HandCharacterPose}` | `product-${HomeProductId}`;

const drawings: Record<MotionName, { source: string; parts: Record<number, string>; authoredFrames?: boolean }> = {
  'product-big-eye': { source: bigEyeEdge, parts: {}, authoredFrames: true },
  'product-little-ice': { source: littleIceEdge, parts: {}, authoredFrames: true },
  'product-bubble': { source: bubbleEdge, parts: {}, authoredFrames: true },
  envelope: { source: envelope, parts: { 1: 'envelope-fold', 4: 'envelope-marks' } },
  camera: { source: camera, parts: { 0: 'camera-body', 1: 'camera-lens', 2: 'camera-lens', 3: 'camera-shutter', 4: 'camera-click' } },
  tea: {
    // Separate the steam from the saucer so the cup can stay on the table.
    source: tea.replace('M24 17', '"/><path d="M24 17').replace(' M36 16', '"/><path d="M36 16'),
    parts: { 4: 'steam steam-one', 5: 'steam steam-two' },
  },
  person: { source: person, parts: { 0: 'person-head', 1: 'person-body', 2: 'person-feet' } },
  flower: { source: flower, parts: { 0: 'flower-petals', 1: 'flower-center' } },
  // Character SVGs name their moving groups so contour edits cannot reassign an action.
  'closer-look': { source: observer, parts: {} },
  'a-little-letter': { source: letter, parts: {} },
  'widget-peek': { source: peek, parts: {} },
  'widget-perch': { source: perch, parts: {} },
  'widget-inspect': { source: inspect, parts: {} },
  'widget-tinker': { source: tinker, parts: {} },
  'widget-camera': { source: photographer, parts: {} },
  'widget-hang': { source: hang, parts: {} },
  'widget-hoist': { source: hoist, parts: {} },
  'widget-balance': { source: balance, parts: {} },
  'widget-nap': { source: nap, parts: {} },
  'widget-climb': { source: climb, parts: {} },
  'widget-swing': { source: swing, parts: {} },
  'widget-dive': { source: dive, parts: {} },
  'widget-handstand': { source: handstand, parts: {} },
  'widget-fish': { source: fish, parts: {} },
  'widget-stitch': { source: stitch, parts: {} },
  'widget-float': { source: float, parts: {} },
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
  const strokeWidth = Number(drawing.source.match(/stroke-width="([\d.]+)"/)?.[1] ?? HANDWRITTEN_DESIGN.icons.stroke);
  let pathIndex = 0;
  const markup = drawing.source
    .replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
    .replace(/<(title|desc)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<path /g, () => `<path class="hand-motion-part ${drawing.parts[pathIndex++] ?? ''}" `);
  const illustration = name === 'closer-look' || name === 'a-little-letter';
  const frames = drawing.authoredFrames
    ? [...markup.matchAll(/<g data-ink-frame="\d">([\s\S]*?)<\/g>/g)].map(match => match[1])
    : [0, 1, 2].map(frame => redraw(markup, frame, illustration ? .42 : .26));
  return [name, { viewBox, strokeWidth, frames }];
})) as Record<MotionName, { viewBox: string; strokeWidth: number; frames: string[] }>;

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
    <svg viewBox={drawing.viewBox} fill="none" stroke="currentColor" strokeWidth={drawing.strokeWidth} strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {drawing.frames.map((markup, index) => <g key={index} className={`hand-ink-frame hand-ink-frame-${index}`} dangerouslySetInnerHTML={{ __html: markup }} />)}
    </svg>
  </span>;
}
