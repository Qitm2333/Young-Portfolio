import { authoredClip, authoredLoop } from './authoredStudy';

export const sourceURL = new URL('./reference/notion-ai.mp4', import.meta.url).href;
export const REFERENCE_CROP = { x: 376, y: 165, size: 268, width: 720, height: 900 };
export const phases = [
  { start: 0, end: 120, name: { zh: '待机', en: 'Idle' } },
  { start: 120, end: 135, name: { zh: '展开', en: 'Unfold' } },
  { start: 135, end: 205, name: { zh: '卷动', en: 'Coil' } },
  { start: 205, end: 235, name: { zh: '复原', en: 'Return' } },
  { start: 235, end: 305, name: { zh: '表情', en: 'Expression' } },
];
export { authoredClip as referenceClip, authoredLoop as coilLoop } from './authoredStudy';
export const defaultClips = [authoredClip, authoredLoop];

/** Seek into the source frame, not onto a rounded video timestamp boundary. */
export function stillTime(frame: number) {
  return (Math.min(121, Math.floor(frame * 24 / 60)) + .5) / 24;
}
