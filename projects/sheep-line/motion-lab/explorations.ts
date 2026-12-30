import { tensionClips } from './tension';
import { meadowClips } from './meadow';
import { smileClips } from './smile';
import { woolClips } from './wool';
import type { Gesture } from './gestures';
import type { BreakdownStudy } from './studies';

export type Exploration=Omit<BreakdownStudy,'clips'> & {
  number:string;clips:Gesture[];starts:number[];duration:number;offset:number;
};
export function explorations(zh:boolean):Exploration[] {
  const line=zh?'只看线条':'Line only';
  function collect(id:string,number:string,title:string,clips:Gesture[],cover:number,part:string):Exploration {
    let duration=0;
    const starts=clips.map(c=>{const at=duration;duration+=c.duration;return at;});
    return {id,number,title,clips,starts,duration,offset:starts[cover]+clips[cover].cover,
      isolate:{id:part,label:line},headings:{loop:title}};
  }
  return [collect('tension','05',zh?'1OK · 拉力':'1OK · Tension',tensionClips(zh),3,'thread'),
    collect('meadow','06',zh?'线与花':'Line & bloom',meadowClips(zh),0,'grass'),
    collect('smile','07',zh?'写一个微笑':'Smile',smileClips(zh),0,'script'),
    collect('wool','08',zh?'一团羊毛':'Wool',woolClips(zh),0,'fleece')];
}
export function locateGesture(s:Exploration,f:number) {
  const frame=f%s.duration;
  let i=s.clips.length-1;
  while(i>0 && frame<s.starts[i]) i--;
  return {i,local:frame-s.starts[i],clip:s.clips[i]};
}
