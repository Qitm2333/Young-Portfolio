import { bounded } from './animation';

// The right-hand symbol in the supplied clip holds each exposure for two 24 fps
// frames. The 120f handoff is inspectable, not an invented return to neutral.
export const idleStudy = { id: 'idle', name: { zh: '待机研究', en: 'Idle study' }, duration: 120 };
export const exposureLength = 5;
export const exposure = (frame: number) => Math.floor(bounded(frame, 0, idleStudy.duration) / exposureLength) * exposureLength;
export const channels = {
  lift: { name: { zh: '抬落', en: 'Lift' }, min: -18, max: 18, step: .1, unit: '' },
  tilt: { name: { zh: '倾斜', en: 'Tilt' }, min: -15, max: 15, step: .1, unit: '°' },
  press: { name: { zh: '压眉', en: 'Brow' }, min: 0, max: 120, step: 1, unit: '%' },
  blink: { name: { zh: '眨眼', en: 'Blink' }, min: -15, max: 100, step: 1, unit: '%' },
};
export type Channel = keyof typeof channels;
export const channelIDs = Object.keys(channels) as Channel[];
// Skew the same quintic in opposite directions: the face straightens just
// before it finishes dropping. Both velocity and acceleration vanish at rest.
function returnCurve(t: number, bias: number) {
  return t ** 3 * (10 - 15 * t + 6 * t ** 2 + bias * (1 - t) ** 3);
}
export const eases = {
  lead: (t: number) => returnCurve(t, 6),
  follow: (t: number) => returnCurve(t, -6),
  linear: (t: number) => t,
  smooth: (t: number) => t * t * (3 - 2 * t),
  spring: (t: number) => t * t * (3 - 2 * t) + .96 * t ** 2 * (1 - t) ** 2,
  settle: (t: number) => 1 - (1 - t) ** 2.4,
  fall: (t: number) => .65 * t ** 2 + .35 * t ** 5,
  hold: () => 0,
};
export type MotionKey = { frame: number; value: number; ease: keyof typeof eases };
export type IdleRig = Record<Channel, MotionKey[]>;
const key = (frame: number, value: number, ease: MotionKey['ease'] = 'smooth'): MotionKey => ({ frame, value, ease });
export const initialRig: IdleRig = {
  lift: [key(0, 0), key(60, 0), key(70, -2.55, 'spring'), key(80, 5.6, 'settle'), key(100, 7.5, 'fall'), key(120, -2.45)],
  tilt: [key(0, 0), key(60, 0), key(70, -1.2, 'spring'), key(80, 2.68, 'settle'), key(100, 3.8, 'fall'), key(120, -5.3)],
  press: [key(0, 0), key(60, 0), key(70, 97, 'linear'), key(80, 40, 'settle'), key(120, 0)],
  // Negative closure is a slight anticipatory stretch, not a second blink.
  blink: [key(0, 0), key(60, 0), key(65, -7), key(70, -7), key(75, 100), key(80, 0), key(120, 0)],
};
/** Keep the source handoff intact. Only redirect the last leg of each channel. */
export function makeIdleLoop(source: IdleRig): IdleRig {
  const loop = structuredClone(source);
  for (const id of channelIDs) {
    const keys = loop[id];
    const last = keys[keys.length - 1], departure = keys[keys.length - 2];
    if (last.value === keys[0].value && departure.value === last.value) continue;
    last.value = keys[0].value;
    if (id === 'tilt') departure.ease = 'lead';
    else if (id === 'lift') departure.ease = 'follow';
    else if (departure.ease !== 'settle') departure.ease = 'smooth';
  }
  return loop;
}

export function motionValue(keys: MotionKey[], frame: number) {
  const i = keys.findIndex(k => k.frame > frame);
  if (i < 0) return keys[keys.length - 1].value;
  if (!i) return keys[0].value;
  const a = keys[i - 1], b = keys[i];
  const t = eases[a.ease]((frame - a.frame) / (b.frame - a.frame));
  return a.value + t * (b.value - a.value);
}
export function sampleRig(rig: IdleRig, frame: number) {
  return { lift: motionValue(rig.lift, frame), tilt: motionValue(rig.tilt, frame),
    press: motionValue(rig.press, frame), blink: motionValue(rig.blink, frame) };
}

// In the local eye axis the lid is a bowed capsule. Closure increases the
// span, lowers the lid and bends its two edges together, retaining ink weight.
function eyelid(blink: number) {
  const closed = Math.max(0, blink), stretch = Math.max(0, -blink);
  const h = 10.4 * (1 + stretch) - 4.2 * closed;
  const w = 10.4 + 2.1 * closed, k = .552285;
  const edge = -1.05 * closed, center = .35 * closed;
  // Horizontal tangents at both midpoints avoid a pinched seam as the eye shuts.
  const top = center - h, bottom = center + h;
  const upper = k * w + 3.6 * closed, lower = k * w + .45 * closed;
  const side = k * h + .6 * closed;
  return `M${-w} ${edge} C${-w} ${edge-side} ${-upper} ${top} 0 ${top}
    C${upper} ${top} ${w} ${edge-side} ${w} ${edge}
    C${w} ${edge+side} ${lower} ${bottom} 0 ${bottom}
    C${-lower} ${bottom} ${-w} ${edge+side} ${-w} ${edge}Z`;
}

export function idleDrawing({ lift, tilt, press, blink }: ReturnType<typeof sampleRig>) {
  const p = press / 100, lid = blink / 100;
  // Both arches bend between their attachments. The nose bridge and its
  // flat-cut terminal travel as a single rigid stroke under the head transform.
  const head = `translate(${.14 * tilt} ${-lift}) rotate(${tilt} 135 125)`;
  const brow = `M83.8 84.3 C96 ${67.3+6*p} ${122-3.5*p} ${60.7+11.5*p} 135 81.9`;
  const nose = `M194.1 91.2 C${181.2-2.6*p} ${72.4+5*p} ${154.6-6.8*p} ${66.9+7.4*p} 138 100
    C121.9 129.5 106.7 163.1 89.7 193.9`;
  const eye = eyelid(lid);
  const drop = 3.85 * Math.max(0, lid) + 25 * Math.min(0, lid) - tilt * .08;
  const gaze = `translate(${-tilt * .41 - .45 * Math.max(0, lid)} ${drop})`;
  return [
    { id: 'brow', d: brow, stroke: 9.65, transform: head },
    { id: 'main', d: nose, stroke: 9.65, transform: head },
    { id: 'tip', d: 'M90 186.2 L135.6 191.5 L134.3 204.1 L89 199.3 Q82.5 198.2 86.1 190.4 Z', transform: head },
    ...[false, true].map(right => ({ id: right ? 'eye-right' : 'eye-left', d: eye,
      transform: `${head} ${gaze} translate(${right ? '158.5 113.8' : '112 106.5'}) rotate(8.9)` })),
  ];
}

export const idlePhases = [
  { start: 0, name: { zh: '静止', en: 'Rest' } },
  { start: 70, name: { zh: '压眉', en: 'Press' } },
  { start: 75, name: { zh: '闭眼', en: 'Shut' } },
  { start: 80, name: { zh: '睁眼', en: 'Open' } },
  { start: 100, name: { zh: '抬头', en: 'Peak' } },
  { start: 120, name: { zh: '接展开', en: 'Exit' } },
];

export const loopPhases = [
  ...idlePhases.slice(0, -1),
  { start: idleStudy.duration, name: { zh: '归位', en: 'Rest pose' } },
];

export function isIdleRig(input: unknown, loop = false): input is IdleRig {
  if (!input || typeof input !== 'object') return false;
  return channelIDs.every(id => {
    const keys = (input as IdleRig)[id];
    const { min, max } = channels[id];
    return Array.isArray(keys) && keys[0]?.frame === 0 && keys.at(-1)?.frame === idleStudy.duration &&
      (!loop || keys[0].value === keys.at(-1)?.value) &&
      keys.every((k, i) => k && Number.isInteger(k.frame) && (!i || k.frame > keys[i - 1].frame) &&
        Number.isFinite(k.value) && k.value >= min && k.value <= max &&
        typeof k.ease === 'string' && Object.hasOwn(eases, k.ease));
  });
}
