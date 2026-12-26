import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { exposure, exposureLength, idleStudy } from './idleRig';
import { REFERENCE_CROP, sourceURL, stillTime } from './referenceStudy';

// Cache the single fixed crop for this page, including when comparison is toggled.
const cache = new Map<string, Map<number, HTMLCanvasElement>>();

// Decode only the reference pane. The vector rig never reads these pixels.
// Holding decoded exposures in memory lets both panes use one clock, including
// at quarter speed and on the first frame after a wrap.
export function IdleReference({ frame, lang, start = 0, duration = idleStudy.duration, lower = false }: {
  frame: number; start?: number; duration?: number; lower?: boolean; lang: 'zh' | 'en' }) {
  const key = `${lower}:${start}:${duration}`;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stills, setStills] = useState<Map<number, HTMLCanvasElement> | null>(cache.get(key) ?? null);
  const [failed, setFailed] = useState(false);
  const { size, x, y } = lower ? { x: 60, y: 325, size: 326 } : REFERENCE_CROP;
  useEffect(() => {
    if (cache.has(key)) return;
    const video = document.createElement('video');
    const frames = new Map<number, HTMLCanvasElement>();
    let next = 0;
    video.muted = true;
    video.preload = 'auto';
    video.onloadedmetadata = () => { video.currentTime = stillTime(start); };
    video.onerror = () => setFailed(true);
    video.onseeked = () => {
      const tile = document.createElement('canvas');
      tile.width = tile.height = size;
      tile.getContext('2d')!.drawImage(video, x, y, size, size, 0, 0, size, size);
      frames.set(next, tile);
      next += exposureLength;
      if (next <= duration) video.currentTime = stillTime(start+next);
      else { cache.set(key,frames); setStills(frames); }
    };
    video.src = sourceURL;
    return () => {
      video.onloadedmetadata = video.onseeked = video.onerror = null;
      video.removeAttribute('src'); video.load();
    };
  }, [size, x, y, start, duration, key]);
  const held = exposure(frame,duration);
  useLayoutEffect(() => {
    const tile = stills?.get(held);
    if (tile) canvas.current?.getContext('2d')?.drawImage(tile, 0, 0);
  }, [held, stills]);
  if (!stills) return <p className="idle-loading">{failed ? (lang === 'zh' ? '原片载入失败' : 'Reference unavailable') : (lang === 'zh' ? '正在读取原片…' : 'Loading reference…')}</p>;
  return <canvas ref={canvas} width={size} height={size} data-exposure={held} />;
}
