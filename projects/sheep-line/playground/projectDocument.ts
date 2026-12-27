import { validRecipes, type Recipes } from './stateFlow';
import { validPerformances, type Performances } from './performances';
import { isIdleRig, type IdleRig } from './idleRig';
import type { Clip, Pose } from './animation';

export type StudyDocument = { version: 2; clips: Clip[]; idle?: IdleRig; idleLoop?: IdleRig; performances?: Performances; transitions?: Recipes };
export const STUDY_STORAGE_KEY = 'sheep-line:notion-study:authored-3';
const pointCounts = { main: 10, brow: 4, 'eye-left': 4, 'eye-right': 4 };
const trackIDs = Object.keys(pointCounts);
const pointFields = ['x', 'y', 'inX', 'inY', 'outX', 'outY', 'width'];
const poseFields = ['opacity', 'thickness', 'x', 'y', 'rotation', 'flatEnd'];
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const name = (v: unknown) => object(v) && typeof v.zh === 'string' && typeof v.en === 'string';

/** Shared validation for disk import and local recovery. Validate before touching edits. */
export function isStudyDocument(value: unknown): value is StudyDocument {
  if (!object(value) || value.version !== 2 || !Array.isArray(value.clips) || value.clips.length !== 2) return false;
  if (value.idle !== undefined && !isIdleRig(value.idle)) return false;
  if (value.idleLoop !== undefined && !isIdleRig(value.idleLoop, true)) return false;
  if (value.transitions !== undefined && !validRecipes(value.transitions)) return false;
  if (value.performances !== undefined && !validPerformances(value.performances)) return false;
  return value.clips.every((clip, clipIndex) => {
    if (!object(clip) || clip.id !== ['notion-study', 'coil-loop'][clipIndex] || !name(clip.name) || !Number.isInteger(clip.duration) || (clip.duration as number) <= 0 || !Array.isArray(clip.tracks) || clip.tracks.length !== 4) return false;
    const ids = new Set<string>();
    return clip.tracks.every(track => {
      if (!object(track) || typeof track.id !== 'string' || !trackIDs.includes(track.id) || ids.has(track.id) || !name(track.name) || track.kind !== (track.id.startsWith('eye') ? 'fill' : 'stroke') || !Array.isArray(track.keys) || track.keys.length < 2) return false;
      ids.add(track.id);
      const keys = track.keys;
      let previous = -1, count = 0;
      const valid = keys.every((key, index) => {
        if (!object(key) || !Number.isInteger(key.frame) || (key.frame as number) <= previous || (key.frame as number) > (clip.duration as number) || (index === 0 && key.frame !== 0) || (index === keys.length - 1 && key.frame !== clip.duration) || !['flow', 'ease', 'linear', 'hold', 'turn'].includes(key.ease as string)) return false;
        previous = key.frame as number;
        if (key.ease === 'turn' && !key.turn) return false;
        if (key.turn !== undefined && (!object(key.turn) || !['angle', 'x', 'y'].every(p => finite(key.turn[p])))) return false;
        const pose = key.pose;
        if (!object(pose) || !poseFields.every(p => finite(pose[p])) || (pose.opacity as number) < 0 || (pose.opacity as number) > 1 || (pose.thickness as number) <= 0 || (pose.flatEnd as number) < 0 || (pose.flatEnd as number) > 1 || !Array.isArray(pose.points) || pose.points.length < (track.kind === 'fill' ? 3 : 2)) return false;
        if (object(key.turn) && key.turn.range !== undefined) {
          const range = key.turn.range;
          if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isInteger) || range[0] < 0 || range[1] < range[0] || range[1] >= pose.points.length) return false;
        }
        count ||= pointCounts[track.id as keyof typeof pointCounts];
        return pose.points.length === count && pose.points.every(p => object(p) && pointFields.every(f => finite(p[f])) && (p.width as number) > 0);
      });
      if (!valid) return false;
      const first = (keys[0] as { pose: Pose }).pose, last = (keys[keys.length - 1] as { pose: Pose }).pose;
      return poseFields.every(f => first[f] === last[f]) && first.points.every((p, i) => pointFields.every(f => p[f] === last.points[i][f]));
    });
  });
}
