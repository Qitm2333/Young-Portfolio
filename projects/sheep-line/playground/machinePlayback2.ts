import { createTransport, type Shot } from './machineTransport';
import { cycle } from './animation';
import { neutral, type Values } from './idleMix';
import { idleDrawing, sampleRig } from './idleRig';
import { ramp, type Ink } from './lineFlow';
import { studies } from './performances';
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
function upperFace(frame:number):Values {
  const f=cycle(frame,upperPeriods.face), a=2*Math.PI*f/upperPeriods.face;
  const blink=ramp(67,72,f)*(1-ramp(74,79,f));
  return {...neutral,press:6*Math.sin(a)+34*blink,blink:100*blink,lift:1.4*(1-Math.cos(a))};
}
export function upperShotDrawing(shot:UpperShot,frame:number,pickup?:number): Ink[] {
  if(!shot.to) return shot.from==='coil' ? writingLoop(frame) : idleDrawing(upperFace(frame));
  if(frame>=shot.length) return shot.to==='coil' ? writingLoop(frame-shot.length) : idleDrawing(upperFace(frame-shot.length));
  if(shot.from==='face') {
    const f=shot.start+frame;
    const source=upperFace((pickup??shot.start)+frame);
    const lift=6*ramp(105,112,f)*(1-ramp(112,121,f));
    const dip=ramp(111,122,f)*(1-ramp(122,130,f));
    const pose=blendValues(source,{...neutral,lift:lift-6*dip,tilt:2.5*lift/6-6*dip},ramp(105,111,f));
    return f<=120 ? idleDrawing(pose) : writeOut(f,pose);
  }
  // When triggered from a different letter, keep writing to its upstroke.
  // Borrow that time from the final rest, never reset the moving nib.
  const runway=cycle(-(pickup??0),writingPeriod);
  const f=shot.start+frame-runway;
  if(f<220) return catchStroke(f);
  if(f>=274) return idleDrawing(upperFace(0));
  const pose=sampleRig(studies.frown.source,f-220);
  // Ease the stretch out over the fall. The old rig loses all of it at
  // five degrees of tilt, making the eyes snap round before the head lands.
  if(f<232) {
    const tilt=10-5*ramp(220,227,f);
    pose.tilt=tilt+(pose.tilt-tilt)*ramp(227,232,f);
  }
  // As the pinched brows release, lift just past rest and come back down.
  pose.lift+=6*ramp(251,265,f)*(1-ramp(265,274,f));
  return idleDrawing(pose);
}
