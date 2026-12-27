import { isIdleRig, type IdleRig, type MotionKey } from './idleRig';

type Beat = [number, number, MotionKey['ease']?];
function beats(...list: Beat[]): MotionKey[] {
  const keys: MotionKey[]=list.map(([frame,value,ease='smooth']) => ({ frame, value, ease }));
  // A pose on a continuing rise/fall isn't a stop. Store ordinary, editable
  // cubic handles with a shared monotone tangent on either side of that pose.
  const slopes=keys.slice(1).map((k,i)=>(k.value-keys[i].value)/(k.frame-keys[i].frame));
  const tangent=keys.map((k,i)=>{
    const a=slopes[i-1], b=slopes[i];
    return a*b>0 && keys[i-1].ease==='smooth' && k.ease==='smooth' ? 2*a*b/(a+b) : 0;
  });
  slopes.forEach((s,i)=>{
    if (s && (tangent[i] || tangent[i+1])) keys[i].curve=[1/3,tangent[i]/(3*s),2/3,1-tangent[i+1]/(3*s)];
  });
  return keys;
}
const stop = (start: number, zh: string, en: string) => ({ start, name: { zh, en } });
// All times here are in 60 fps workspace frames, including the source offset.
// The authored return is separate from the reference's subsequent disassembly.
const glance: IdleRig = {
  lift: beats([0,0],[10,0],[20,8],[35,-31],[60,3,'settle'],[95,19],[130,19]),
  tilt: beats([0,0],[10,0],[20,-3],[35,0],[50,5],[65,0],[90,1],[130,1]),
  press: beats([0,0],[20,0],[35,100],[50,98],[55,85,'settle'],[75,0],[130,0]),
  blink: beats([0,0],[20,0],[25,-6],[30,100],[45,100,'settle'],[55,-6],[70,0],[130,0]),
  pitch: beats([0,0],[20,0],[35,100],[45,97],[65,15],[85,0],[130,0]),
  look: beats([0,0],[35,0],[55,-82,'settle'],[85,-100],[130,-100]),
};
const shake: IdleRig = {
  lift: beats([0,0],[5,0],[15,-10],[25,-6,'linear'],[40,12,'linear'],[55,34],[70,0],[80,0]),
  tilt: beats([0,0],[5,0],[15,2],[25,0],[30,1],[35,-3],[45,0],[55,4],[70,0],[80,0]),
  press: beats([0,0],[10,0],[15,-78],[20,-69],[25,0],[30,-35],[40,0],[80,0]),
  blink: beats([0,0],[10,0],[15,100],[35,100],[40,0],[80,0]),
  pitch: beats([0,0],[5,0],[20,54],[25,0],[30,8],[40,29],[55,-1],[70,0],[80,0]),
  look: beats([0,0],[5,0],[15,-52],[20,-36],[25,100],[30,-83],[35,67],[40,-5],[50,-18],[70,0],[80,0]),
};
const glanceLoop: IdleRig = {
  lift: beatsFrom(glance.lift,[140,13],[150,-3],[170,0]),
  tilt: beatsFrom(glance.tilt,[145,-2],[165,0],[170,0]),
  press: beatsFrom(glance.press,[143,28],[162,0],[170,0]),
  blink: beatsFrom(glance.blink,[136,0],[143,100],[150,0],[170,0]),
  pitch: beatsFrom(glance.pitch!,[145,20],[165,0],[170,0]),
  look: beatsFrom(glance.look!,[160,0],[170,0]),
};
function beatsFrom(base: MotionKey[], ...tail: Beat[]) { return [...base, ...beats(...tail)]; }
// The dip starts on the lower symbol's lift. Its exit precedes the glance.
const dip: IdleRig = {
  lift: beats([0,0],[10,8],[25,-31],[35,-29],[50,3]),
  tilt: beats([0,0],[10,-3],[25,0],[40,5],[50,2]),
  press: beats([0,0],[10,0],[25,100],[40,98],[50,64]),
  blink: beats([0,0],[15,-6],[20,100],[35,100,'settle'],[45,-6],[50,0]),
  pitch: beats([0,0],[10,0],[20,85],[25,100],[35,97],[50,34]),
  look: beats([0,0],[25,0],[45,-82],[50,-91]),
};
const dipLoop: IdleRig = {
  lift: beatsFrom(dip.lift,[61,8],[84,0]), tilt: beatsFrom(dip.tilt,[64,-3],[84,0]),
  press: beatsFrom(dip.press,[66,0],[84,0]), blink: beatsFrom(dip.blink,[57,55],[65,0],[84,0]),
  pitch: beatsFrom(dip.pitch!,[66,-6],[84,0]), look: beatsFrom(dip.look!,[70,0],[84,0]),
};
// On the upper symbol the open, stretched look precedes a short angular frown.
const frown: IdleRig = {
  lift: beats([0,22],[5,-2],[10,-21],[15,-27],[25,-27],[30,-23],[35,-12],[40,0],[50,0]),
  tilt: beats([0,10],[5,3],[10,-2],[15,0],[25,0],[35,1],[50,0]),
  press: beats([0,0],[10,8],[15,100],[25,100],[30,84],[35,17],[40,0],[50,0]),
  blink: beats([0,-15],[5,-15],[10,-11],[15,100],[25,100],[30,92],[35,48],[40,0],[50,0]),
  pitch: beats([0,5],[5,8],[10,0],[15,-30],[25,-30],[30,-9],[35,0],[50,0]),
  look: beats([0,0],[10,-6],[15,0],[25,0],[35,3],[50,0]),
};
const frownLoop: IdleRig = {
  lift: beatsFrom(frown.lift,[76,0],[87,-3],[104,22]), tilt: beatsFrom(frown.tilt,[80,0],[104,10]),
  press: beatsFrom(frown.press,[86,23],[104,0]), blink: beatsFrom(frown.blink,[83,0],[89,86],[99,-15],[104,-15]),
  pitch: beatsFrom(frown.pitch!,[84,0],[104,5]), look: beatsFrom(frown.look!,[104,0]),
};
export const studies = {
  dip: { name: { zh: '低头', en: 'Dip' }, lower: true, start: 10, duration: 50, loopDuration: 84, source: dip, loop: dipLoop,
    stops: [stop(0,'正视','Rest'), stop(10,'预备','Lift'), stop(25,'下压','Dip'), stop(35,'停顿','Hold'), stop(45,'侧抬','Rise')] },
  frown: { name: { zh: '蹙眉', en: 'Frown' }, lower: false, start: 220, duration: 50, loopDuration: 104, source: frown, loop: frownLoop,
    stops: [stop(0,'扬起','Stretch'), stop(10,'回落','Drop'), stop(15,'蹙眉','Pinch'), stop(25,'停顿','Hold'), stop(40,'放松','Relax')] },
  glance: { name: { zh: '侧目', en: 'Glance' }, lower: true, start: 0, duration: 130, loopDuration: 170, source: glance, loop: glanceLoop,
    stops: [stop(0,'正视','Rest'),stop(20,'预备','Lift'),stop(35,'低头','Dip'),stop(50,'转向','Turn'),stop(65,'挑眉','Arch'),stop(95,'侧目','Glance')] },
  shake: { name: { zh: '摇头', en: 'Shake' }, lower: true, start: 220, duration: 80, loopDuration: 80, source: shake, loop: shake,
    stops: [stop(0,'正视','Rest'),stop(15,'闭眼','Close'),stop(25,'向右','Right'),stop(30,'向左','Left'),stop(40,'睁眼','Open'),stop(55,'扬起','Peak'),stop(75,'归位','Rest')] },
};
export type Study = keyof typeof studies;
export type Performances = Partial<Record<Study, Partial<Record<'source' | 'loop', IdleRig>>>>;
export function validPerformances(value: unknown) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(([id, takes]) => {
    if (!Object.hasOwn(studies,id) || !takes || typeof takes !== 'object' || Array.isArray(takes)) return false;
    const s = studies[id as Study];
    return Object.entries(takes).every(([take, rig]) => (take === 'source' || take === 'loop') &&
      isIdleRig(rig,take === 'loop',take === 'loop' ? s.loopDuration : s.duration, true) && !rig.shape && !rig.blinkDesign);
  });
}
