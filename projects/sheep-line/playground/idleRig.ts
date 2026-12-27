import { turnPose } from './expressionRig';
import { drawEye, eyes, validBlink, type BlinkDesign } from './blink';
import { drawPart, isShape, type Shape, type Node } from './idleShape';
import { isTiming, timingAt, type Timing } from './idleTiming';
import { bounded } from './animation';

// The right-hand symbol in the supplied clip holds each exposure for two 24 fps
// frames. The 120f handoff is inspectable, not an invented return to neutral.
export const idleStudy = { id: 'idle', name: { zh: '待机研究', en: 'Idle study' }, duration: 120 };
export const exposureLength = 5;
export const exposure = (frame: number, duration = idleStudy.duration) => Math.floor(bounded(frame, 0, duration) / exposureLength) * exposureLength;
const baseChannels = {
  lift: { name: { zh: '抬落', en: 'Lift' }, min: -18, max: 18, step: .1, unit: '' },
  tilt: { name: { zh: '倾斜', en: 'Tilt' }, min: -15, max: 15, step: .1, unit: '°' },
  press: { name: { zh: '压眉', en: 'Brow' }, min: 0, max: 120, step: 1, unit: '%' },
  blink: { name: { zh: '眨眼', en: 'Blink' }, min: -15, max: 100, step: 1, unit: '%' },
};
const transformChannels = {
  x: { name: { zh: '整体 X', en: 'Object X' }, min: -60, max: 60, step: .5, unit: '' },
  y: { name: { zh: '整体 Y', en: 'Object Y' }, min: -60, max: 60, step: .5, unit: '' },
  rotation: { name: { zh: '整体旋转', en: 'Rotation' }, min: -180, max: 180, step: .1, unit: '°' },
  scale: { name: { zh: '整体缩放', en: 'Scale' }, min: .25, max: 3, step: .01, unit: '×' },
};
export const channels = { ...baseChannels, ...transformChannels, pitch: { name: { zh: '俯仰', en: 'Pitch' }, min: -30, max: 100, step: 1, unit: '%' }, look: { name: { zh: '转向', en: 'Turn' }, min: -100, max: 100, step: 1, unit: '%' } };
export type Channel = keyof typeof channels;
export const channelIDs = Object.keys(baseChannels) as (keyof typeof baseChannels)[];
export const transformIDs = Object.keys(transformChannels) as (keyof typeof transformChannels)[];
export const expressionIDs = [...channelIDs, 'pitch', 'look'] as Channel[];
export const workspaceIDs = [...expressionIDs, ...transformIDs] as Channel[];
export function channelDefault(id: Channel, duration = idleStudy.duration): MotionKey[] {
  const value = id === 'scale' ? 1 : 0;
  return [{ frame: 0, value, ease: 'smooth' }, { frame: duration, value, ease: 'smooth' }];
}
export function limits(id: Channel, expression: boolean) {
  if (id === 'press' && expression) return { ...channels.press, min: -100, max: 100 };
  return expression && id === 'lift' ? { ...channels.lift, min: -40, max: 40 } : channels[id];
}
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
export type MotionKey = { frame: number; value: number; ease: keyof typeof eases; curve?: Timing };
export type IdleRig = Record<keyof typeof baseChannels, MotionKey[]> & Partial<Record<keyof typeof transformChannels | 'look' | 'pitch', MotionKey[]>> & { shape?: Shape; blinkDesign?: BlinkDesign; objectMotion?: boolean };
const key = (frame: number, value: number, ease: MotionKey['ease'] = 'smooth'): MotionKey => ({ frame, value, ease });
export const initialRig: IdleRig = {
  lift: [key(0, 0), key(60, 0), key(70, -2.55, 'spring'), key(80, 5.6, 'settle'), key(100, 7.5, 'fall'), key(120, -2.45)],
  tilt: [key(0, 0), key(60, 0), key(70, -1.2, 'spring'), key(80, 2.68, 'settle'), key(100, 3.8, 'fall'), key(120, -5.3)],
  press: [key(0, 0), key(60, 0), key(70, 97, 'linear'), key(80, 40, 'settle'), key(120, 0)],
  // Negative closure is a slight anticipatory stretch, not a second blink.
  blink: [key(0, 0), key(60, 0), key(65, -7), key(70, -7), key(75, 100), key(80, 0), key(120, 0)],
  x: channelDefault('x'), y: channelDefault('y'), rotation: channelDefault('rotation'), scale: channelDefault('scale'),
};
/** Keep the source handoff intact. Only redirect the last leg of each channel. */
export function makeIdleLoop(source: IdleRig): IdleRig {
  const loop = structuredClone(source);
  for (const id of [...channelIDs, ...transformIDs]) {
    const keys = loop[id];
    if (!keys) continue;
    const last = keys[keys.length - 1], departure = keys[keys.length - 2];
    if (last.value === keys[0].value && departure.value === last.value) continue;
    last.value = keys[0].value;
    delete departure.curve;
    if (id === 'tilt') departure.ease = 'lead';
    else if (id === 'lift') departure.ease = 'follow';
    else if (departure.ease !== 'settle') departure.ease = 'smooth';
  }
  return loop;
}

export function progress(key: MotionKey, t: number) {
  if (t >= 1) return 1;
  return key.curve ? timingAt(t, key.curve) : eases[key.ease](t);
}
export function motionValue(keys: MotionKey[], frame: number) {
  const i = keys.findIndex(k => k.frame > frame);
  if (i < 0) return keys[keys.length - 1].value;
  if (!i) return keys[0].value;
  const a = keys[i - 1], b = keys[i];
  const t = progress(a, (frame - a.frame) / (b.frame - a.frame));
  return a.value + t * (b.value - a.value);
}
// Preserve dormant PSR keys on disk. The old object layer is opt-in in the
// expression workspace, separately for each take, before solo or state mixing.
export function expressionRig(rig: IdleRig): IdleRig {
  if (rig.objectMotion) return rig;
  return {...rig,x:undefined,y:undefined,rotation:undefined,scale:undefined};
}
export function sampleRig(rig: IdleRig, frame: number) {
  return { ...(rig.look ? {look:motionValue(rig.look,frame),pitch:motionValue(rig.pitch!,frame)} : {}), lift: motionValue(rig.lift, frame), tilt: motionValue(rig.tilt, frame),
    press: motionValue(rig.press, frame), blink: motionValue(rig.blink, frame), x:rig.x ? motionValue(rig.x,frame) : 0, y:rig.y ? motionValue(rig.y,frame) : 0,
    rotation:rig.rotation ? motionValue(rig.rotation,frame) : 0, scale:rig.scale ? motionValue(rig.scale,frame) : 1 };
}

export function idleDrawing({ lift, tilt, press, blink, look, pitch, x, y, rotation, scale }: ReturnType<typeof sampleRig>, shape?: Shape, design?: BlinkDesign) {
  const p = press / 100;
  // Both arches bend between their attachments. The nose bridge and its
  // flat-cut terminal travel as a single rigid stroke under the head transform.
  const object = x || y || rotation || scale !== 1 ? `translate(${x} ${y}) translate(134 134) rotate(${rotation}) scale(${scale}) translate(-134 -134) ` : '';
  const head = `${object}translate(${.14 * tilt} ${-lift}) rotate(${tilt} 135 125)`;
  if (look !== undefined) {
    const pose = turnPose(look,press,pitch ?? 0,tilt);
    return [drawPart('brow',pose.brow,head,shape,9.65), drawPart('main',pose.nose,head,shape,9.65),
      drawPart('tip',pose.tip,head,shape), ...eyes.map((id,i) => drawEye(id,blink,tilt,head,shape,design,pose.eyes[i],pose.angle,pose.stretch))];
  }
  const brow: Node[] = [
    { at: [83.8, 84.3], outgoing: [96, 67.3+6*p] },
    { at: [135, 81.9], incoming: [122-3.5*p, 60.7+11.5*p] },
  ];
  const nose: Node[] = [
    { at: [194.1, 91.2], outgoing: [181.2-2.6*p, 72.4+5*p] },
    { at: [138, 100], incoming: [154.6-6.8*p, 66.9+7.4*p], outgoing: [121.9, 129.5] },
    { at: [89.7, 193.9], incoming: [106.7, 163.1] },
  ];
  const tip: Node[] = [
    { at: [90, 186.2] }, { at: [135.6, 191.5] }, { at: [134.3, 204.1] },
    { at: [89, 199.3], outgoing: [82.5, 198.2] }, { at: [86.1, 190.4] },
  ];
  return [
    drawPart('brow', brow, head, shape, 9.65),
    drawPart('main', nose, head, shape, 9.65),
    drawPart('tip', tip, head, shape),
    ...eyes.map(id => drawEye(id, blink, tilt, head, shape, design)),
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

export function isIdleRig(input: unknown, loop = false, duration = idleStudy.duration, expression = false): input is IdleRig {
  if (!input || typeof input !== 'object') return false;
  if ('objectMotion' in input && typeof input.objectMotion !== 'boolean') return false;
  if ('blinkDesign' in input && input.blinkDesign !== undefined && !validBlink(input.blinkDesign)) return false;
  if ('shape' in input && input.shape !== undefined && !isShape(input.shape)) return false;
  if (!expression && ('look' in input || 'pitch' in input)) return false;
  return (expression ? expressionIDs : channelIDs).every(id => {
    const keys = (input as IdleRig)[id];
    const { min, max } = limits(id,expression);
    return Array.isArray(keys) && keys[0]?.frame === 0 && keys.at(-1)?.frame === duration &&
      (!loop || keys[0].value === keys.at(-1)?.value) &&
      keys.every((k, i) => k && Number.isInteger(k.frame) && (!i || k.frame > keys[i - 1].frame) &&
        Number.isFinite(k.value) && k.value >= min && k.value <= max &&
        (k.curve === undefined || isTiming(k.curve)) && typeof k.ease === 'string' && Object.hasOwn(eases, k.ease));
  }) && transformIDs.every(id => {
    const keys = (input as IdleRig)[id];
    if (keys === undefined) return true;
    const { min,max } = limits(id,expression);
    return Array.isArray(keys) && keys[0]?.frame === 0 && keys.at(-1)?.frame === duration && (!loop || keys[0].value === keys.at(-1)?.value) &&
      keys.every((k,i)=>k && Number.isInteger(k.frame) && (!i || k.frame>keys[i-1].frame) && Number.isFinite(k.value) && k.value>=min && k.value<=max && (k.curve===undefined || isTiming(k.curve)) && typeof k.ease==='string' && Object.hasOwn(eases,k.ease));
  });
}
