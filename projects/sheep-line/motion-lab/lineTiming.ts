import { PREVIEW_FPS } from '../playground/animation';
import { foldMotion, growth, lineKeys, reentry } from './lineBehaviour';
import { channel } from './channel';
import type { TimingTrack } from './studies';

export function lineTiming(id:string,zh:boolean,duration:number):TimingTrack[] {
  const offset=id==='stretchy'?64:id==='organic'?30:0;
  const ratio=id==='travelling'?duration:PREVIEW_FPS/24;
  function keyed(name:keyof typeof lineKeys,cn:string,en:string):TimingTrack {
    const keys=lineKeys[name];
    return {title:zh?cn:en,frames:keys.map(([t])=>Number(((t-offset)*ratio).toFixed(6))),value:f=>channel(f/ratio+offset,...keys)};
  }
  if(id==='flexible') return [
    keyed('pull','外弧舒展','Outer arc'),keyed('squeeze','内孔挤压','Squeeze'),
    keyed('lift','抬脚','Foot lift'),keyed('land','落地','Landing'),
  ];
  if(id==='organic') {
    // The authored rise and turn are modulated again on the added return.
    // Show their keys only in the source section; trim distances are derived.
    const read=(key:'rise'|'turn'|'release')=>(f:number)=>foldMotion(f)[key];
    return [
      {...keyed('rise','波峰','Crest'),range:[0,duration],value:read('rise')},
      {...keyed('turn','折返成圈','Fold'),range:[0,duration],value:read('turn')},
      {title:zh?'起点裁切':'Trim start',range:[0,duration],frames:[],computed:true,value:(f,a)=>growth(f,a).left},
      {title:zh?'终点裁切':'Trim end',range:[0,duration],frames:[],computed:true,value:(f,a)=>growth(f,a).right},
      {title:zh?'回收':'Retract',range:[85,duration],frames:[],value:read('release')},
    ];
  }
  if(id==='stretchy') return [
    keyed('unwind','解卷','Unwind'),keyed('reach','拉伸','Stretch'),keyed('tension','蓄力','Tension'),
    keyed('gather','聚拢','Gather'),keyed('close','回卷','Curl'),keyed('recoil','回摆','Recoil'),
    keyed('squash','挤压','Squash'),keyed('exit','抽离','Pull away'),
    {title:zh?'再入':'Re-entry',range:[160,duration],frames:[],value:reentry},
  ];
  return [keyed('centre','卷曲中心','Centre'),keyed('curl','卷曲力度','Curl'),keyed('height','波峰高度','Height')];
}
