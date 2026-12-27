import { motionValue, sampleRig, type IdleRig, type MotionKey } from './idleRig';
import type { Values } from './idleMix';

export type FlowEase = 'smooth' | 'linear';
export const tour = ['idle','coil','frown','shake','dip','glance'] as const;
export type FlowState = typeof tour[number];
export type FaceState = Exclude<FlowState,'coil'>;
export type FlowDirection = { [F in FlowState]: `${F}-to-${Exclude<FlowState,F>}` }[FlowState];
export const styles = ['gesture','write','scatter'] as const;
export type FlowStyle = typeof styles[number];
export type Recipe = { style: FlowStyle; duration: number; ease: FlowEase; strength: number; travel: number };
export type Recipes = Partial<Record<FlowDirection,Recipe>>;
export function direction(from: FlowState,to: FlowState) {
  if (from===to) throw new Error('A transition needs two different states');
  return `${from}-to-${to}` as FlowDirection;
}
export function validRecipes(input: unknown) {
  if (!input || typeof input!=='object' || Array.isArray(input)) return false;
  return Object.entries(input).every(([key,r])=>{
    const [a,b,...extra]=key.split('-to-') as FlowState[];
    return !extra.length && tour.includes(a) && tour.includes(b) && a!==b && !!r &&
      styles.includes(r.style) && (!(a==='coil'||b==='coil') || r.style==='write') &&
      Number.isInteger(r.duration) && r.duration>=24 && r.duration<=144 && ['linear','smooth'].includes(r.ease) &&
      Number.isFinite(r.strength) && r.strength>=0 && r.strength<=1.5 && Number.isFinite(r.travel) && r.travel>=.25 && r.travel<=1.5;
  });
}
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
const transitionClips: Partial<Record<FlowDirection, TransitionClip>> = {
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

// The short links in the sequence carry one action each. In particular,
// don't blink a second time between the bowed pose and the sideways glance.
function link(id: FlowDirection, frames: number[], labels: string[], poses: number[][]): TransitionClip {
  return { direction:id, name:labels[2], duration:frames[4],
    phases:frames.map((frame,i)=>({frame,label:labels[i]})),
    tracks:transitionClips['idle-to-glance'].tracks.map(({id,name,color},axis)=>
      track(id,name,color,frames.map((frame,i)=>k(frame,poses[i-1]?.[axis] ?? 0)))) };
}
transitionClips['idle-to-coil']=link('idle-to-coil',[0,6,12,27,46],['接住','压缩','起笔','卷入','书写'],[
  [-3,-3,12,6,7,0], [-6,-4,18,95,32,0], [0,0,0,0,0,0],
]);
// The lower face settles intact before the next nod. The dip rig supplies
// the actual closure and compression; these are only small lead/follow beats.
transitionClips['shake-to-dip']=link('shake-to-dip',[0,10,24,32,38],['回落','回正','提起','合眼','低头'],[
  [-1.5,-.4,0,0,0,0], [1,-.6,-4,-2,0,0], [0,.4,5,6,3,0],
]);
transitionClips['dip-to-glance']=link('dip-to-glance',[0,6,16,25,32],['接住','下沉','转向','挑眉','交接'],[
  [-2,1,0,0,0,0], [1,3,18,-13,-8,-19], [1,1,-5,-6,-4,-7],
]);
transitionClips['frown-to-shake']=link('frown-to-shake',[0,6,13,20,26],['接住','抬头','偏转','收势','交接'],[
  [2,1,0,-3,0,2], [5,4,-16,-6,0,16], [2,2,-7,0,0,7],
]);

// A small vocabulary of anticipation, accent and recoil. The state on each
// side chooses the accents, not a single mirrored blend for all directions.
const accents: Record<FlowState,number[][]> = {
  idle: [[3,6,-14,14,-5,10],[-5,-5,45,86,14,32],[2,1,-7,0,0,0]],
  glance: [[-4,3,20,18,8,12],[7,-6,-28,92,9,-36],[1,2,0,0,0,-8]],
  shake: [[5,-4,5,0,0,14],[-8,6,-40,98,26,-44],[3,-3,6,22,-4,22]],
  dip: [[6,-4,-12,-4,0,0],[-9,2,55,95,32,0],[2,0,8,10,6,-5]],
  frown: [[-3,3,12,0,8,4],[12,-6,-20,-14,4,-14],[-3,2,28,15,-5,6]],
  coil: [[3,4,0,0,2,0],[-5,-8,44,98,18,10],[0,0,0,0,0,0]],
};
function makeClip(id: FlowDirection): TransitionClip {
  const [from,to]=id.split('-to-') as FlowState[];
  const duration={idle:38,glance:42,dip:34,frown:36,shake:40,coil:48}[to];
  const beats=[0,.21,.48,.77,1].map(t=>Math.round(duration*t));
  const labels=['接住','蓄力',{idle:'松开',glance:'转向',dip:'下压',frown:'扬起',shake:'反打',coil:'卷入'}[to],'回弹','交接'];
  return {direction:id, name:labels[2], duration, phases:beats.map((frame,i)=>({frame,label:labels[i]})),
    tracks:transitionClips['idle-to-glance'].tracks.map(({id,name,color},i)=>{
      const values=[0,accents[from][0][i],accents[to][1][i],accents[to][2][i],0];
      return track(id,name,color,beats.map((f,j)=>k(f+(j===2?[2,1,-2,-3,0,2][i]:0),values[j])));
    })};
}
export function transitionClip(id: FlowDirection) {
  return transitionClips[id] ??= makeClip(id);
}
export function defaultRecipe(from: FlowState,to: FlowState,style?: FlowStyle): Recipe {
  const clip=transitionClip(direction(from,to));
  const reel=from==='coil'||to==='coil';
  const mode = reel ? 'write' : style ?? (from==='glance' && (to==='shake'||to==='idle') ? 'scatter' :
    from==='idle' && to==='frown' || from==='frown' && to==='glance' ? 'write' : 'gesture');
  const duration=mode==='write' ? (reel ? 46 : 102) : mode==='scatter' ? 62 : clip.duration;
  return {style:mode,duration,ease:'smooth',strength:1,travel:1};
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

export function addTransitionOffset(values: Values, offset: Values): Values {
  const result = { ...values } as Values;
  for (const id of ['lift', 'tilt', 'press', 'blink', 'pitch', 'look'] as FlowChannel[]) result[id] = (values[id] ?? 0) + (offset[id] ?? 0);
  // Avoid inverted lids and runaway perspective during additive accents.
  result.look = Math.max(-100, Math.min(100,result.look));
  result.pitch = Math.max(-30, Math.min(100,result.pitch));
  result.blink = Math.max(-15, Math.min(100,result.blink));
  result.press = Math.max(-100, Math.min(120,result.press));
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
