import { bounded, cycle } from './animation';
import { expressionRig, idleDrawing, idleStudy, type IdleRig } from './idleRig';
import { neutral } from './idleMix';
import { coilInk, coilPeriod, foldInk, ramp, scatterInk, type Ink } from './lineFlow';
import { studies, type Performances } from './performances';
import { blendValues, defaultRecipe, direction, flowDrawingValues, flowEase, addTransitionOffset, sampleTransitionOffset,
  sampleStateLoop, tour, transitionClip, type FaceState, type FlowState, type Recipe, type Recipes } from './stateFlow';

export type Cast = { idle: IdleRig; performances?: Performances };
export type Loop = { state: FlowState; phase: number };
export type Edge = { source: Loop; to: FlowState; recipe: Recipe };
export type Cursor = { loop: Loop; elapsed: number; edge?: Edge; last?: Edge };
export function period(id: FlowState) {
  return id==='idle' ? idleStudy.duration : id==='coil' ? coilPeriod : studies[id].loopDuration;
}
export function rigFor(cast: Cast,id: FaceState) {
  return expressionRig(id==='idle' ? cast.idle : cast.performances?.[id]?.loop ?? studies[id].loop);
}
export const nextState = (id: FlowState) => tour[(tour.indexOf(id)+1)%tour.length];
export function recipeFor(recipes: Recipes,from: FlowState,to: FlowState) {
  return recipes[direction(from,to)] ?? defaultRecipe(from,to);
}
// A loop is a whole editable take. A performance only uses the phrase between
// two cues. The return to the initial pose belongs to solo playback, not to an
// automatic cut which is already taking the face somewhere else.
export const landing = {idle:40,glance:62,shake:5,dip:24,frown:0,coil:23};
export const departure = {idle:102,glance:106,shake:63,dip:34,frown:41,coil:70};

// Phase is always an editor frame (including when scrubbing). Give the fast
// reversals room on the playback clock without changing keys or source timing.
// Extra time is distributed continuously, with unit speed at each boundary.
const stretches: Partial<Record<FlowState, [number,number,number]>> = {
  shake:[12,44,34], frown:[0,12,11], dip:[10,24,5], glance:[20,38,5],
};
export function clockAt(state: FlowState, phase: number) {
  const span=stretches[state];
  return span ? phase+span[2]*ramp(span[0],span[1],phase) : phase;
}
function phaseAt(state: FlowState,time: number) {
  const span=stretches[state];
  if (!span || time<=span[0]) return time;
  if (time>=span[1]+span[2]) return time-span[2];
  let [lo,hi]=span;
  for (let i=0;i<32;i++) {
    const mid=(lo+hi)/2;
    if (clockAt(state,mid)<time) lo=mid; else hi=mid;
  }
  return (lo+hi)/2;
}
function tourPhase({state,phase}: Loop,delta: number) {
  const time=cycle(clockAt(state,phase)+delta,clockAt(state,period(state)));
  return phaseAt(state,time);
}
export function loopInk(cast: Cast,{state,phase}: Loop): Ink[] {
  if (state==='coil') return coilInk(phase);
  return idleDrawing(flowDrawingValues(sampleStateLoop(rigFor(cast,state),phase)),cast.idle.shape,cast.idle.blinkDesign);
}
export function edgeInk(cast: Cast,edge: Edge,frame: number): Ink[] {
  const {source,to,recipe:{style,duration,strength,travel,ease}}=edge;
  const t=bounded(frame/duration,0,1), start=source.state;
  if (t===0) return loopInk(cast,source);
  if (t===1) return loopInk(cast,{state:to,phase:landing[to]});
  const clip=transitionClip(direction(start,to));
  // Preserve the incoming velocity and pick up the outgoing one without
  // replaying a whole blink or head shake underneath the middle of the edge.
  const coast = (frames: number) => {
    const span=Math.min(10,duration/3), u=Math.min(1,frames/span);
    return span*(u-u*u+u*u*u/3);
  };
  const from=start==='coil' ? neutral : sampleStateLoop(rigFor(cast,start),source.phase+coast(frame));
  // Shake → dip crosses the lower symbol's loop seam. Finish the turn
  // first, then play the *approach* to the bow, not a blend to closed eyes.
  let clipFrame=t*clip.duration, mix=t, targetPhase=landing[to]-coast(duration-frame);
  if (clip.direction==='shake-to-dip' && style==='gesture') {
    const pickup=clip.duration-landing.dip;
    // A retimed bow still hands off at 1×. Hermite correction over the
    // last five playback frames leaves the earlier beats untouched.
    const remaining=duration-frame;
    const tail=Math.max(0,1-remaining/5);
    clipFrame+=(clip.duration/duration-1)*remaining*tail*tail;
    mix=clipFrame/pickup;
    targetPhase=Math.max(0,clipFrame-pickup);
  }
  const target=to==='coil' ? neutral : sampleStateLoop(rigFor(cast,to),targetPhase);
  const base=blendValues(from,target,flowEase(mix,ease));
  const values=addTransitionOffset(base,sampleTransitionOffset(clip,clipFrame,strength));
  // Keep the dots legible while the strokes are apart. Close them on the
  // way into a dip, not at the same time as the bridge passes their centre.
  if (style==='scatter') values.blink*=1-ramp(0,.24,t)*ramp(0,.26,1-t);
  const draw=(amount=0)=>idleDrawing(flowDrawingValues(blendValues(values,neutral,amount)),cast.idle.shape,cast.idle.blinkDesign);
  if (style==='gesture') return draw();
  if (style==='scatter') return scatterInk(draw(),t,travel,start==='shake'||to==='glance' ? -1 : 1);

  // At the coil boundaries the phase velocity is exactly one. Travel affects
  // the middle of a turn, never the speed of the adjoining loop.
  const leaving = start==='coil' || (to!=='coil' && t>.5);
  const single = start==='coil' || to==='coil';
  const amount = single ? ramp(.03,.87,leaving ? 1-t : t) : ramp(.02,.36,Math.min(t,1-t));
  const phase = start==='coil' ? source.phase+duration*(t-.5*t*t+(travel-1)*t*t*(.5-t/3))
    : to==='coil' ? landing.coil+duration*((t*t-1)/2+(travel-1)*t*t*(1-t)**2) : (t-.5)*duration*travel+18;
  return foldInk(draw(ramp(.16,.98,amount)),amount,phase,travel,leaving);
}
export function cursorInk(cast: Cast,c: Cursor) {
  return c.edge ? edgeInk(cast,c.edge,c.elapsed) : loopInk(cast,c.loop);
}
export function begin(source: Loop,to: FlowState,recipes: Recipes): Cursor {
  return {loop:source,elapsed:0,edge:{source,to,recipe:recipeFor(recipes,source.state,to)}};
}
export function advance(c: Cursor,delta: number,auto: boolean,recipes: Recipes): Cursor {
  if (c.edge) {
    const elapsed=c.elapsed+delta;
    if (elapsed<c.edge.recipe.duration) return {...c,elapsed};
    const {to,recipe}=c.edge, extra=elapsed-recipe.duration;
    const landed={loop:{state:to,phase:landing[to]},elapsed:0,last:c.edge};
    return extra>0 ? advance(landed,extra,auto,recipes) : landed;
  }
  const {state,phase}=c.loop;
  if (!auto) return {...c,loop:{state,phase:cycle(phase+delta,period(state))}};
  // Enabling the tour mid-loop never seeks to a canned starting pose.
  // If the cue already passed, catch the next one on the running cycle.
  const until=clockAt(state,departure[state])-clockAt(state,phase);
  const wait=until<0 ? until+clockAt(state,period(state)) : until;
  if (delta>=wait-1e-7) {
    const edge=begin({state,phase:departure[state]},nextState(state),recipes);
    return advance(edge,Math.max(0,delta-wait),auto,recipes);
  }
  return {...c,loop:{state,phase:tourPhase(c.loop,delta)}};
}
