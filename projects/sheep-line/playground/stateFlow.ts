import { sampleRig, type IdleRig } from './idleRig';
import type { Values } from './idleMix';

export type FlowEase = 'smooth' | 'linear';
export type FlowState = 'idle' | 'glance';
export function flowEase(value: number, ease: FlowEase) {
  const t = Math.max(0, Math.min(1, value));
  return ease === 'linear' ? t : t * t * (3 - 2 * t);
}

/** Blend the few authored controls, not SVG paths or every individual point. */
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

export function sampleFlowTransition(from: Values, target: IdleRig, frame: number, duration: number, ease: FlowEase) {
  const t = flowEase(frame / Math.max(1, duration), ease);
  return blendValues(from, sampleStateLoop(target, frame), t);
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
