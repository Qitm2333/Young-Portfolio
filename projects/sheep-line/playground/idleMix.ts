import { expressionIDs, type Channel, type sampleRig } from './idleRig';

export type Values = ReturnType<typeof sampleRig>;
export const neutral: Values = { lift: 0, tilt: 0, press: 0, blink: 0, x: 0, y: 0, rotation: 0, scale: 1 };
export type Mix = { solo: Channel[]; mute: Channel[] };
export const fullMix: Mix = { solo: [], mute: [] };
export function toggleMix(mix: Mix, id: Channel, mode: keyof Mix): Mix {
  const other = mode === 'solo' ? 'mute' : 'solo';
  return { ...mix,
    [mode]: mix[mode].includes(id) ? mix[mode].filter(c => c !== id) : [...mix[mode], id],
    [other]: mix[other].filter(c => c !== id),
  };
}
export function audible(mix: Mix, id: Channel) {
  return !mix.mute.includes(id) && (!mix.solo.length || mix.solo.includes(id));
}
export function compose(values: Values, mix: Mix) {
  const result = { ...values };
  // Solo/mute only applies to the expression channels that are actually exposed
  // in this workspace. Hidden PSR tracks remain part of the authored motion.
  for (const id of expressionIDs) if (id in values && !audible(mix,id)) result[id] = 0;
  return result;
}
