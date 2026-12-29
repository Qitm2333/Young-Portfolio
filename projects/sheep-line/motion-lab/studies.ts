import { writingTiming } from './writingTiming';
import { expressionTiming } from './expressionTiming';
import * as expression from '../playground/machinePlayback';
import { upperStates, upperPeriods, upperShots, upperShotDrawing, upperTransport } from '../playground/machinePlayback2';
import type { Shot, createTransport } from '../playground/machineTransport';
import type { Ink } from '../playground/lineFlow';

// A mark is a named pose to inspect, not an animation key. Loop marks use
// the complete node period, not the excerpt used in the sequence.
type Beat = [frame:number, zh:string, en:string];
type Entry = [id:string, zh:string, en:string, beats:Beat[], variation?:Clip['variation']];
// One authored channel in clip-local preview frames. Samples between keys
// draw the graph only; they must never appear as extra animation keys.
export type TimingTrack = {
  title:string; frames:number[]; value:(frame:number,amount?:number)=>number; autoEnd?:boolean;
  part?:string;
  computed?:boolean;
  // Procedural curves have a visible span but no authored keys.
  range?:[number,number];
};
export type Take = {
  camera?:(frame:number)=>{x:number;y:number;zoom:number};
  timing?:TimingTrack[];
  partTiming?:Record<string,{title:string;tracks:TimingTrack[];also?:string[]}>;
  id:string; title:string; duration:number;
  group:'loop'|'transition'|'reference'|'original';
  draw:(frame:number)=>Ink[];
  poses:{ frame:number; title:string }[];
  variation?:{ label:string; draw:(frame:number,amount:number)=>Ink[] };
};
export type Clip = Take & { shot:Shot<string> };
export type BreakdownStudy = {
  id:string; title:string; clips:Take[]; version?:string;
  headings?:Partial<Record<Take['group'],string>>;
  isolate?:{id:string;also?:string[];label:string};
};
export type Study = {
  id:string; number:string; title:string; upper:boolean; offset:number;
  states:readonly string[]; shots:Shot<string>[]; periods:Record<string,number>;
  transport:ReturnType<typeof createTransport<string>>;
  shotDrawing:(shot:Shot<string>,frame:number,pickup?:number)=>Ink[];
  names:Record<string,string>; links:Record<string,string>; clips:Clip[];
};
function study<S extends string>(zh:boolean, info:Pick<Study,'id'|'number'|'title'|'upper'|'offset'>,
  player:{ states:readonly S[]; shots:Shot<S>[]; periods:Record<S,number>; transport:ReturnType<typeof createTransport<S>>;
    shotDrawing:(s:Shot<S>,f:number,pickup?:number)=>Ink[] },
  nodes:Record<S,Entry>, edges:Record<S,Entry>,
  inspect:(zh:boolean,shot:Shot<S>,duration:number)=>Pick<Take,'timing'|'partTiming'>):Study {
  const names:Record<string,string>={}, links:Record<string,string>={};
  const clips:Clip[]=player.shots.map(shot=>{
    const [id,cn,en,beats,variation]=(shot.to?edges:nodes)[shot.from];
    const title=zh?cn:en;
    (shot.to ? links : names)[shot.from]=title;
    const duration=shot.to ? shot.length : player.periods[shot.from];
    const poses=beats.map(([frame,cn,en])=>({frame,title:zh?cn:en}));
    return {id,title,shot,duration,poses,variation,...inspect(zh,shot,duration),group:shot.to?'transition':'loop',
      draw:frame=>player.shotDrawing(shot,frame)};
  });
  const {states,shots,periods,transport,shotDrawing}=player;
  return {...info,states,shots,periods,transport,shotDrawing,names,links,clips};
}
export const notionNumber={expression:'01',writing:'02',gaze:'03'};
export function studies(zh:boolean):Study[] {
  const write=upperShots.find(s=>s.from==='face' && s.to==='coil')!;
  return [
    study<expression.State>(zh,{id:'expression',number:notionNumber.expression,title:zh?'表情与拆转':'Expression & orbit',upper:false,offset:72},
      {...expression,transport:expression},{
        idle:['idle','常规','Idle',[[0,'常规','Rest'],[77,'预备','Lift'],[83,'闭眼','Blink'],[92,'睁眼','Open'],[180,'回环','Loop']]],
        brow:['brow','皱眉','Frown',[[0,'侧目','Glance'],[56,'挑眉','Lift'],[99,'眯眼','Squint'],[156,'回环','Loop']]],
        orbit:['orbit','零件旋转','Orbit',[[0,'起点','Start'],[19,'四分之一','Quarter'],[38,'半圈','Half'],[57,'四分之三','¾ turn'],[76,'回环','Loop']]],
        shake:['shake','摇头','Shake',[[0,'站稳','Settle'],[25,'抬头','Lift'],[38,'右摆','Right'],[49,'左摆','Left'],[78,'收势','Settle'],[228,'回环','Loop']]],
      },{
        idle:['dip','下压 · 挑眉','Dip & lift',[[0,'正视','Rest'],[6,'预备','Lift'],[19,'下压','Dip'],[37,'转向','Turn'],[67,'挑眉','Lift brow']]],
        brow:['release','拆散','Release',[[0,'皱眉','Frown'],[4,'蓄力','Load'],[10,'抛出','Toss'],[17,'散开','Release']]],
        orbit:['catch','重组 · 回弹','Catch & spring',[[0,'旋转','Orbit'],[10,'下坠','Fall'],[18,'聚拢','Gather'],[25,'回弹','Bounce'],[41,'落稳','Settle']]],
        shake:['settle','回正','Settle',[[0,'转向','Turn'],[11,'回摆','Swing'],[29,'睁眼','Open'],[48,'回正','Rest']]],
      },expressionTiming),
    study(zh,{id:'writing',number:notionNumber.writing,title:zh?'卷写与回脸':'Loop & return',upper:true,offset:145},
      {states:upperStates,periods:upperPeriods,shots:upperShots,transport:upperTransport,shotDrawing:upperShotDrawing},{
        face:['face','五官待机','Face idle',[[0,'待机','Rest'],[60,'微抬','Rise'],[73,'闭眼','Blink'],[80,'睁眼','Open'],[120,'回环','Loop']]],
        coil:['coil','卷写线形','Coil',[[0,'入笔','Entry'],[8,'绕顶','Crest'],[15,'落笔','Down'],[23,'上行','Up'],[30,'回环','Loop']]],
      },{
        face:['write','闭眼 · 起笔','Blink & write',[[0,'待机','Rest'],[7,'预备','Lift'],[20,'闭眼','Blink'],[25,'展开','Unfold'],[30,'成圈','Curl'],[60,'连写','Write']],{
          label:zh?'第一圈宽度':'First loop width',
          draw:(f,amount)=>upperShotDrawing(write,f,undefined,amount*.14),
        }],
        coil:['return','收圈 · 蹙眉','Catch & frown',[[0,'卷写','Coil'],[10,'抛弧','Toss'],[20,'收圈','Catch'],[25,'回脸','Face'],[40,'蹙眉','Frown'],[70,'回弹','Lift'],[110,'待机','Rest']]],
      },writingTiming),
  ];
}

// Preview timing only. A zero slope on the offset at both ends preserves
// the original entry and exit velocities. Even ±100 stays monotone.
export function retime(frame:number, duration:number, bias:number) {
  const u=frame/duration;
  return frame+duration*(bias/100)*4*u*u*(1-u)*(1-u);
}

// A 5-frame cut is not a seamless state. Leave a little viewing time on
// either side of a replay, without stretching the animation itself.
export function inspectionFrame(elapsed:number,length:number,bias:number,loop:boolean,speed:number) {
  const hold=loop?0:Math.max(0,36*speed-length)/2;
  const phase=elapsed%(length+2*hold);
  const local=phase<=length?phase:phase<length+hold?length:0;
  return retime(local,length,bias);
}
