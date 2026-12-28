import { createTransport, type Shot } from './machineTransport';
import { cycle } from './animation';
import { neutral, type Values } from './idleMix';
import { idleDrawing } from './idleRig';
import { ramp, type Ink } from './lineFlow';
import { blendValues } from './stateFlow';
import { catchStroke, writeOut, writingLoop, writingPeriod } from './upperWriting';

export type UpperState = 'face' | 'coil';
export type UpperShot = Shot<UpperState>;
export const upperStates: UpperState[] = ['face','coil'];
export const upperPeriods = { face: 120, coil: writingPeriod };
export const upperShots: UpperShot[] = [
  {from:'face',start:0,length:105},
  {from:'face',to:'coil',start:105,length:60},
  {from:'coil',start:165,length:30},
  {from:'coil',to:'face',start:195,length:110},
];
export const upperTransport=createTransport(upperShots,upperPeriods);
export const {totalFrames:upperTotalFrames,locate:upperLocate}=upperTransport;
export function upperFace(frame:number):Values {
  const f=cycle(frame,upperPeriods.face), a=2*Math.PI*f/upperPeriods.face;
  const blink=ramp(67,72,f)*(1-ramp(74,79,f));
  return {...neutral,press:6*Math.sin(a)+34*blink,blink:100*blink,lift:1.4*(1-Math.cos(a))};
}
export function entryPose(shot:UpperShot,frame:number,pickup?:number) {
  const f=shot.start+frame;
  const source=upperFace((pickup??shot.start)+frame);
  const lift=6*ramp(105,112,f)*(1-ramp(112,121,f));
  const dip=ramp(111,122,f)*(1-ramp(122,130,f));
  return blendValues(source,{...neutral,lift:lift-6*dip,tilt:2.5*lift/6-6*dip},ramp(105,111,f));
}
export function upperShotDrawing(shot:UpperShot,frame:number,pickup?:number,bowlWidth=0): Ink[] {
  if(!shot.to) return shot.from==='coil' ? writingLoop(frame) : idleDrawing(upperFace(frame));
  if(frame>=shot.length) return shot.to==='coil' ? writingLoop(frame-shot.length) : idleDrawing(upperFace(frame-shot.length));
  if(shot.from==='face') {
    const f=shot.start+frame;
    const pose=entryPose(shot,frame,pickup);
    return f<=120 ? idleDrawing(pose) : writeOut(f,pose,bowlWidth);
  }
  // When triggered from a different letter, keep writing to its upstroke.
  // Borrow that time from the final rest, never reset the moving nib.
  const runway=cycle(-(pickup??0),writingPeriod);
  const f=shot.start+frame-runway;
  return f<274 ? catchStroke(f) : idleDrawing(upperFace(0));
}
