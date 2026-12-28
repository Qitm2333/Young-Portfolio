import { pieceMotion, shotMotion, type Shot } from '../playground/machinePlayback';
import type { Take, TimingTrack } from './studies';

// Lines belong to the shared rig, not to separate copies of its parameters.
// When the bridge splits, its upper segment becomes the sixth selectable part.
const parts=['brow','arch','main','tip','eye-left','eye-right'];
export function expressionTiming(zh:boolean,shot:Shot,duration:number) {
  const names=zh?['左眉','右眉','鼻梁','鼻尖','左眼','右眼']:['Left brow','Right brow','Bridge','Tip','Left eye','Right eye'];
  const spinning=shot.from==='orbit' || shot.to==='orbit';
  const orbit=shot.from==='orbit' && !shot.to;
  const partTiming:Take['partTiming']={};
  const motion=(f:number)=>shotMotion(shot,f);
  const lane=(cn:string,en:string,value:TimingTrack['value'],computed=true,part?:string):TimingTrack=>
    ({title:zh?cn:en,frames:[],range:[0,duration],value,computed,part});
  const controls=[
    ['look','转向','Turn'],['tilt','倾斜','Tilt'],['lift','抬落','Lift'],
    ['pitch','俯仰','Pitch'],['press','眉压','Brow'],['blink','眨眼','Blink'],
  ] as const;
  const channels=controls.filter(([key])=>{
    if(orbit) return false;
    if(shot.to) return true;
    if(shot.from==='idle'&&key==='look') return false;
    return key!=='pitch'||shot.from==='shake';
  }).map(([key,cn,en])=>({key,track:lane(cn,en,f=>motion(f).values[key]??0,!!shot.to||key==='lift')}));
  const timing=channels.map(c=>c.track);
  const separation=lane('分离程度','Separation',f=>motion(f).amount??0,false);
  if(spinning&&!orbit) timing.unshift(separation);
  parts.forEach((id,i)=>{
    if(!spinning && id==='arch') return;
    const tracks=channels.filter(({key})=>{
      if(key==='blink') return id.startsWith('eye');
      if(key==='press') return i<3;
      return true;
    }).map(c=>c.track);
    if(spinning) {
      // Use the unwrapped endpoint (one turn), not the next lap's zero.
      // The first frame of a catch has the same winding as its following frames.
      const read=(f:number)=>{
        const {phase=0,amount=0,landing}=motion(f);
        return pieceMotion(i,orbit&&f===duration?1:phase,amount,
          !orbit && shot.from==='orbit' && f===0 ? phase : landing);
      };
      const height=orbit ? lane(`${names[i]}高度`,`${names[i]} Y`,f=>-read(f).y,true,id)
        : lane('纵向偏移','Offset Y',f=>-read(f).y);
      if(orbit) timing.push(height);
      tracks.unshift(lane('横向偏移','Offset X',f=>read(f).x),height,lane('自转','Spin',f=>read(f).turn));
      if(!orbit) tracks.unshift(separation);
    }
    partTiming[id]={title:names[i],tracks};
  });
  return {timing,partTiming};
}
