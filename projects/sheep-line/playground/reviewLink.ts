import { type Channel, exposure } from './idleRig';
import type { Mix } from './idleMix';

// A review link is a position in an existing project, not a second file format.
export function readPosition(params: URLSearchParams, ids: Channel[], duration: number, stepped: boolean) {
  const list = (name: string) => ids.filter(id => params.get(name)?.split(',').includes(id));
  const solo = list('solo'), mute = list('mute').filter(id => !solo.includes(id));
  const frame = Math.max(0, Math.min(duration, Math.round(Number(params.get('frame')) || 0)));
  return { frame: stepped ? exposure(frame,duration) : frame, channel: list('track')[0] ?? 'blink', mix: {solo,mute} };
}

export function reviewLink(href: string, frame: number, channel: Channel, mix: Mix, view: string) {
  const url = new URL(href);
  url.searchParams.set('frame',String(frame));
  url.searchParams.set('track',channel);
  url.searchParams.set('view',view);
  for (const key of ['solo','mute'] as const) {
    if (mix[key].length) url.searchParams.set(key,mix[key].join(','));
    else url.searchParams.delete(key);
  }
  return url.href;
}
