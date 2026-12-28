import { entryPose, upperFace, type UpperShot } from '../playground/machinePlayback2';
import { landingPose, travel, writingControls as controls, writingKeys } from '../playground/upperWriting';
import { studies as performances } from '../playground/performances';
import type { Take, TimingTrack } from './studies';

// Links use the same default pickup as the breakdown, never a manual graph exit.
export function writingTiming(zh:boolean,shot:UpperShot,duration:number) {
  const label=(cn:string,en:string)=>zh?cn:en;
  const lane=(cn:string,en:string,value:TimingTrack['value'],start=0,end=duration,computed=false):TimingTrack=>
    ({title:label(cn,en),frames:[],range:[start,end],value,computed});
  function travelLane(cn:string,en:string,key:keyof typeof writingKeys,origin=0):TimingTrack {
    const keys:Parameters<typeof travel>[1]=writingKeys[key];
    const frames=keys.map(([f])=>f-origin).filter(f=>f>=0&&f<=duration);
    return {title:label(cn,en),frames,value:f=>travel(f+origin,keys)};
  }
  function control(cn:string,en:string,key:keyof typeof controls) {
    const read=controls[key];
    return lane(cn,en,f=>read(shot.start+f),read.start-shot.start,read.end-shot.start);
  }
  const partTiming:Take['partTiming']={};
  function part(id:string,cn:string,en:string,...tracks:TimingTrack[]) {
    partTiming[id]={title:label(cn,en),tracks};
  }
  if(!shot.to && shot.from==='coil') {
    // A loop advances one whole cell. Plot through 30f, not a jump to 0f.
    const tail=travelLane('尾端裁切','Tail cut','trailing');
    const head=travelLane('笔尖行进','Pen travel','leading');
    const span=lane('可见跨度','Cell span',f=>head.value(f)-tail.value(f),0,duration,true);
    return {timing:[tail,head,span]};
  }
  if(!shot.to) {
    const lift=lane('抬落','Lift',f=>upperFace(f).lift);
    const blink=lane('眨眼','Blink',f=>upperFace(f).blink);
    const press=lane('眉压','Brow',f=>upperFace(f).press,0,duration,true);
    part('brow','眉弓','Brow',press,lift);
    part('main','眉鼻','Bridge',press,lift);
    part('tip','鼻尖','Tip',lift);
    part('eye-left','左眼','Left eye',blink,lift);
    part('eye-right','右眼','Right eye',blink,lift);
    return {timing:[lift,press,blink],partTiming};
  }
  if(shot.from==='face') {
    const lift=lane('抬落','Lift',f=>entryPose(shot,f).lift,0,30,true);
    const tilt=lane('倾斜','Tilt',f=>entryPose(shot,f).tilt,0,30,true);
    const blink=control('闭眼','Blink','blink');
    const close=control('笔端展开','Unfold','close');
    const bend=control('鼻梁弯曲','Bend','bend');
    const join=control('成圈','Join','join');
    const lid=control('眼睑延展','Unroll lid','lid');
    const merge=control('接笔','Merge','merge');
    const head=travelLane('笔尖行进','Pen travel','openingHead',shot.start);
    const tail=travelLane('尾端裁切','Tail cut','openingTail',shot.start);
    part('main','鼻梁 → 线','Bridge → line',lift,tilt,close,bend,join,head,tail);
    part('tip','鼻尖','Tip',lift,tilt,close,control('压平','Flatten','flatten'));
    part('brow','眉弓','Brow',lift,tilt,close,control('下扫','Sweep','sweep'),join);
    part('lid','眼睑','Lid',lid,merge);
    part('eye-left','左眼','Left eye',lift,tilt,blink,control('收眼','Shrink','leftShrink'));
    part('eye-right','右眼','Right eye',lift,tilt,blink,control('收眼','Shrink','rightShrink'));
    return {timing:[lift,tilt,blink,close,bend,lid,join,merge,head,tail],partTiming};
  }
  const tighten=control('收圈','Gather','tighten');
  const toss=travelLane('抛弧','Toss','toss');
  const spring=control('上弹','Spring','spring');
  const tuck=control('收小圈','Tuck','tuck');
  const head=control('回脸','Face','head');
  const open=control('展眉','Reveal','open');
  const lift=travelLane('抬落','Lift','lift',shot.start);
  const square=control('鼻尖收平','Square tip','square');
  const reach=control('鼻尖伸出','Reach','reach');
  const tail=travelLane('尾端裁切','Tail cut','catchTail');
  const nib=travelLane('笔尖行进','Pen travel','catchHead');
  const frown=(key:'press'|'blink',title:string):TimingTrack=>({title,
    frames:performances.frown.source[key].map(k=>k.frame+performances.frown.start-shot.start),
    value:f=>landingPose(f+shot.start)[key]});
  const press=frown('press',label('眉压','Brow')), blink=frown('blink',label('眨眼','Blink'));
  part('main','线 → 眉鼻','Line → bridge',tail,nib,tighten,toss,spring,tuck,head,lift,press);
  part('tip','鼻尖','Tip',reach,square,lift);
  part('brow','眉弓','Brow',open,head,lift,press);
  part('eye-left','左眼','Left eye',control('显现','Reveal','leftOpen'),lift,blink);
  part('eye-right','右眼','Right eye',control('显现','Reveal','rightOpen'),lift,blink);
  return {timing:[tail,nib,tighten,toss,spring,tuck,head,lift,press,blink],partTiming};
}
