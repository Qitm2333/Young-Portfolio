import { motionValue, sampleRig, type IdleRig, type MotionKey } from './idleRig';
import type { Values } from './idleMix';

export type FlowEase = 'smooth' | 'linear';
export type FlowState = 'idle' | 'glance';
export type FlowDirection = 'idle-to-glance' | 'glance-to-idle';
export type FlowChannel = 'lift' | 'tilt' | 'press' | 'blink' | 'pitch' | 'look';

type OffsetTrack = { id: FlowChannel; name: string; color: string; keys: MotionKey[] };
export type TransitionClip = {
  direction: FlowDirection;
  name: string;
  duration: number;
  phases: { frame: number; label: string }[];
  tracks: OffsetTrack[];
};

export function flowEase(value: number, ease: FlowEase) {
  const t = Math.max(0, Math.min(1, value));
  return ease === 'linear' ? t : t * t * (3 - 2 * t);
}

/** Blend the authored controls, not SVG paths or every individual point. */
export function blendValues(from: Values, to: Values, amount: number): Values {
  const t = Math.max(0, Math.min(1, amount));
  const keys = new Set([...Object.keys(from), ...Object.keys(to)]) as Set<keyof Values>;
  const result = { ...from } as Values;
  for (const key of keys) {
    const a = from[key] ?? (key === 'scale' ? 1 : 0);
    const b = to[key] ?? (key === 'scale' ? 1 : 0);
    result[key] = a + (b - a) * t;
  }
  return result;
}

const k = (frame: number, value: number, ease: MotionKey['ease'] = 'smooth'): MotionKey => ({ frame, value, ease });
const track = (id: FlowChannel, name: string, color: string, keys: MotionKey[]): OffsetTrack => ({ id, name, color, keys });

/**
 * Transition clips are additive choreography. Their first and last values are
 * zero, so the source and destination poses remain the continuity anchors.
 * The clips intentionally have their own beats instead of using one easing for
 * every channel.
 */
export const transitionClips: Record<FlowDirection, TransitionClip> = {
  'idle-to-glance': {
    direction: 'idle-to-glance', name: '进入侧目 · 卷入', duration: 42,
    phases: [{ frame: 0, label: '接住' }, { frame: 10, label: '压缩' }, { frame: 22, label: '绕行' }, { frame: 34, label: '回弹' }, { frame: 42, label: '交接' }],
    tracks: [
      track('lift', '抬落', '#7d8f72', [k(0,0), k(8,-1.5,'lead'), k(20,4,'spring'), k(32,-1.2,'settle'), k(42,0)]),
      track('tilt', '倾斜', '#b38a62', [k(0,0), k(10,-4,'lead'), k(22,7,'spring'), k(34,-2,'settle'), k(42,0)]),
      track('press', '压眉', '#9b6f7d', [k(0,0), k(10,28,'linear'), k(20,76,'spring'), k(30,18,'settle'), k(42,0)]),
      track('blink', '眨眼', '#7b789d', [k(0,0), k(12,58,'lead'), k(18,100,'linear'), k(28,8,'settle'), k(42,0)]),
      track('pitch', '抬头', '#6f8e96', [k(0,0), k(12,10,'lead'), k(24,31,'spring'), k(34,5,'settle'), k(42,0)]),
      track('look', '转向', '#a07868', [k(0,0), k(12,-16,'lead'), k(25,-54,'spring'), k(35,-12,'settle'), k(42,0)]),
    ],
  },
  'glance-to-idle': {
    direction: 'glance-to-idle', name: '返回待机 · 松开', duration: 38,
    phases: [{ frame: 0, label: '接住' }, { frame: 9, label: '回收' }, { frame: 20, label: '展开' }, { frame: 31, label: '落稳' }, { frame: 38, label: '交接' }],
    tracks: [
      track('lift', '抬落', '#7d8f72', [k(0,0), k(8,2,'lead'), k(18,-3,'follow'), k(29,1,'settle'), k(38,0)]),
      track('tilt', '倾斜', '#b38a62', [k(0,0), k(8,5,'lead'), k(19,-6,'follow'), k(30,1.5,'settle'), k(38,0)]),
      track('press', '压眉', '#9b6f7d', [k(0,0), k(9,-22,'lead'), k(20,-58,'follow'), k(30,-10,'settle'), k(38,0)]),
      track('blink', '眨眼', '#7b789d', [k(0,0), k(10,35,'lead'), k(17,78,'linear'), k(27,5,'settle'), k(38,0)]),
      track('pitch', '抬头', '#6f8e96', [k(0,0), k(10,-8,'lead'), k(22,-25,'follow'), k(31,-4,'settle'), k(38,0)]),
      track('look', '转向', '#a07868', [k(0,0), k(9,18,'lead'), k(22,58,'follow'), k(31,10,'settle'), k(38,0)]),
    ],
  },
};

export function transitionClip(direction: FlowDirection) {
  return transitionClips[direction];
}

/** Keep the expression renderer on one geometry branch for every state pose. */
export function flowDrawingValues(values: Values): Values {
  return { ...values, look: values.look ?? 0, pitch: values.pitch ?? 0 };
}

/** Sample a looping state on its authored cycle instead of holding its last key. */
export function sampleStateLoop(rig: IdleRig, frame: number) {
  const duration = rig.lift.at(-1)?.frame ?? 1;
  const phase = ((frame % duration) + duration) % duration;
  return sampleRig(rig, phase);
}

function sampleOffset(track: OffsetTrack, frame: number) {
  return motionValue(track.keys, frame);
}

export function sampleTransitionOffset(clip: TransitionClip, frame: number, strength = 1): Values {
  const phase = Math.max(0, Math.min(clip.duration, frame));
  const values = { lift: 0, tilt: 0, press: 0, blink: 0, pitch: 0, look: 0, x: 0, y: 0, rotation: 0, scale: 1 } as Values;
  for (const item of clip.tracks) values[item.id] = sampleOffset(item, phase) * strength;
  return values;
}

function addTransitionOffset(values: Values, offset: Values): Values {
  const result = { ...values } as Values;
  for (const id of ['lift', 'tilt', 'press', 'blink', 'pitch', 'look'] as FlowChannel[]) result[id] = (values[id] ?? 0) + (offset[id] ?? 0);
  return result;
}

/**
 * Find an entry phase instead of forcing every destination state to start at
 * frame 0. This is deliberately coarse and semantic: it matches the authored
 * controls, not the SVG path points.
 */
export function findEntryPhase(from: Values, target: IdleRig) {
  const duration = target.lift.at(-1)?.frame ?? 1;
  const channels: { id: FlowChannel; weight: number; scale: number }[] = [
    { id: 'lift', weight: 1, scale: 18 }, { id: 'tilt', weight: 1, scale: 15 },
    { id: 'press', weight: .7, scale: 120 }, { id: 'blink', weight: .35, scale: 100 },
    { id: 'pitch', weight: .85, scale: 100 }, { id: 'look', weight: 1, scale: 100 },
  ];
  let best = 0, score = Infinity;
  for (let phase = 0; phase < duration; phase += 1) {
    const pose = sampleStateLoop(target, phase);
    const next = channels.reduce((total, item) => total + item.weight * ((((from[item.id] ?? 0) - (pose[item.id] ?? 0)) / item.scale) ** 2), 0);
    if (next < score) { score = next; best = phase; }
  }
  return best;
}

export function sampleAuthoredFlowTransition(from: Values, target: IdleRig, clip: TransitionClip, frame: number, duration: number, ease: FlowEase, targetPhase = 0, strength = 1) {
  const t = flowEase(frame / Math.max(1, duration), ease);
  const targetFrame = targetPhase + frame;
  const base = blendValues(from, sampleStateLoop(target, targetFrame), t);
  const clipFrame = Math.max(0, Math.min(clip.duration, frame / Math.max(1, duration) * clip.duration));
  return addTransitionOffset(base, sampleTransitionOffset(clip, clipFrame, strength));
}

/** Backward-compatible direct blend used by the earlier study checks. */
export function sampleFlowTransition(from: Values, target: IdleRig, frame: number, duration: number, ease: FlowEase) {
  return blendValues(from, sampleStateLoop(target, frame), flowEase(frame / Math.max(1, duration), ease));
}
