import { flexible, organic, stretchy, travelling } from './lineBehaviour';
import { lineTiming } from './lineTiming';
import type { Take } from './studies';

type Mark = [number,string,string];
export function lineSamples(zh:boolean) {
  function sample(id:string,cn:string,en:string,draw:typeof flexible,control:[string,string],
    beats:Mark[],cover:number,group:'reference'|'original'='reference') {
    const poses=beats.map(([frame,cn,en])=>({frame,title:zh?cn:en}));
    const duration=poses.at(-1)!.frame;
    return {id,title:zh?cn:en,en,group,poses,cover,draw,duration,timing:lineTiming(id,zh,duration),
      variation:{label:control[zh?0:1],draw}} satisfies Take & {en:string;cover:number};
  }
  const studies=[
    sample('flexible','柔韧','Flexible',flexible,['舒展高度','Reach'],[
      [0,'落脚','Rest'],[13,'收紧','Pinch'],[35,'舒展','Reach'],[50,'下落','Drop'],[55,'挤压','Squash'],[75,'落稳','Settle']],9),
    sample('organic','生长','Organic',organic,['开圈宽度','Aperture'],[
      [0,'起笔','Start'],[10,'成弧','Arc'],[22,'波峰','Crest'],[30,'折返','Fold'],[38,'开圈','Open'],[48,'定型','Set'],[85,'停留','Hold'],[120,'回收','Retract']],42),
    sample('stretchy','拉伸','Stretchy',stretchy,['拉伸幅度','Stretch'],[
      [0,'小卷','Curl'],[18,'解卷','Unwind'],[43,'拉开','Stretch'],[65,'蓄力','Load'],[80,'回卷','Coil'],[118,'停稳','Rest'],[135,'抽离','Pull'],[160,'出画','Exit'],[185,'再入','Re-entry']],84),
  ];
  const original=sample('travelling','游圈','Travelling loop',travelling,['卷曲力度','Curl'],[
    [0,'松弛','Slack'],[25,'冒头','Rise'],[52,'成环','Loop'],[90,'游动','Drift'],[115,'探高','Lift'],[146,'滑出','Slip'],[180,'落稳','Rest']],65,'original');
  const reference=studies.map((clip,i)=>({...clip,duration:[75,85,160][i]}));
  const duration=reference.reduce((sum,c)=>sum+c.duration,0);
  // The reference has two hard edits, not interpolated transitions. The
  // original study is deliberately excluded from this 128 × 2.5 frame reel.
  function locate(frame:number) {
    let local=frame%duration;
    for(const clip of reference) {
      if(local<clip.duration) return {clip,local};
      local-=clip.duration;
    }
    throw new Error('Invalid reel frame');
  }
  return {id:'behaviour',title:zh?'线条性格':'Line behaviour',clips:[...studies,original],reference,original,duration,locate};
}
