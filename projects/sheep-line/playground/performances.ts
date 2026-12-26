import { isIdleRig, type IdleRig, type MotionKey } from './idleRig';

type Beat = [number, number, MotionKey['ease']?];
function beats(...list: Beat[]): MotionKey[] {
  return list.map(([frame,value,ease='smooth']) => ({ frame, value, ease }));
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
export const studies = {
  glance: { name: { zh: '侧目', en: 'Glance' }, start: 0, duration: 130, loopDuration: 170, source: glance, loop: glanceLoop,
    stops: [stop(0,'正视','Rest'),stop(20,'预备','Lift'),stop(35,'低头','Dip'),stop(50,'转向','Turn'),stop(65,'挑眉','Arch'),stop(95,'侧目','Glance')] },
  shake: { name: { zh: '摇头', en: 'Shake' }, start: 220, duration: 80, loopDuration: 80, source: shake, loop: shake,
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
