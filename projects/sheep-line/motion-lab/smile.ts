import { measure, trim, ramp } from '../playground/lineFlow';
import type { XY } from '../playground/idleShape';
import { channel } from './channel';
import { chain, ellipse, gesture, pen, place, type Cue, type Key, type Label } from './gestures';

// S, m, i, the ascender, the mouth and the e belong to ONE pen stroke.
// Track landmarks in pen order so deepening the grin can't drag the S back.
const letters:XY[]=[
  [81,87],[94,75],[72,75],[53,82],[24,93],[17,109],[39,122],
  [61,136],[98,138],[77,164],[60,184],[20,191],[22,177],[24,161],[72,129],[99,125],
  [97,130],[94,137],[92,143],[108,119],[110,119],[104,137],
  [119,116],[117,131],[114,140],[112,148],[120,146],[132,127],
  [126,145],[127,152],[146,133],[161,117],[168,85],[160,94],
  [151,104],[143,143],[158,155],[177,171],[199,163],[218,143],
  [237,123],[220,119],[217,137],[214,154],[232,152],[243,130],
];
const rest=chain(letters).map(measure);
const lengths=[0];
for(const {length} of rest) lengths.push(lengths.at(-1)!+length);
const total=lengths.at(-1)!;
// Map cuts from the resting lettering to the moving bow of the smile.
function liveDistance(s:number,path:typeof rest) {
  let done=0;
  for(let i=0;i<path.length;i++) {
    if(s<=lengths[i+1]) return done+(s-lengths[i])*path[i].length/rest[i].length;
    done+=path[i].length;
  }
  return done;
}
type Phrase={id:string;name:Label;mouth:Key[];look:Key[];blink:Key[];right:Key[];cues:Cue[]};
const phrases:Phrase[]=[
  {id:'write',name:['写出笑脸','Write a smile'],mouth:[[63,0],[82,9],[99,-3],[116,0],[143,0],[158,5],[183,0]],
    look:[[7,0],[16,-6],[29,-5],[53,2],[79,0],[135,0],[149,4],[174,0]],
    blink:[[0,1],[83,1],[90,.12],[100,1],[143,1],[149,.1],[159,1]],right:[[0,1],[85,1],[92,.12],[103,1],[144,1],[150,.1],[160,1]],
    cues:[[0,'注视','Watch'],[31,'绕笔','Sweep'],[65,'点睛','Dot'],[74,'挑起','Rise'],[89,'接住','Catch'],[118,'微笑','Smile'],[168,'抽走','Pull'],[207,'回望','Rest']]},
  {id:'wink',name:['歪头眨眼','Wink'],mouth:[[60,0],[85,5],[106,0],[123,-9],[134,-6],[151,4],[169,0]],
    look:[[8,0],[18,-6],[33,-4],[59,2],[76,0],[104,0],[116,6],[133,5],[150,-2],[165,0]],
    blink:[[0,1],[75,1],[85,.72],[99,1],[122,1.14],[140,1]],right:[[0,1],[77,1],[88,.74],[99,1],[114,1],[121,.08],[130,.08],[140,1.12],[152,1]],
    cues:[[0,'注视','Watch'],[36,'回环','Loop'],[69,'上挑','Lift'],[92,'成字','Read'],[124,'眨眼','Wink'],[151,'回正','Relax'],[179,'收笔','Reel'],[207,'回望','Rest']]},
  {id:'laugh',name:['笑出声','Giggle'],mouth:[[62,0],[83,12],[99,-7],[111,10],[125,-5],[137,6],[152,0],[169,0]],
    look:[[8,0],[17,-6],[25,-6],[49,3],[74,0],[155,0],[179,4],[194,0]],
    blink:[[0,1],[74,1],[85,.13],[99,.64],[111,.18],[127,.82],[138,.34],[150,1]],right:[[0,1],[77,1],[87,.14],[100,.74],[113,.2],[129,.91],[139,.36],[153,1]],
    cues:[[0,'注视','Watch'],[42,'连写','Write'],[70,'挑起','Rise'],[85,'大笑','Laugh'],[111,'再笑','Echo'],[137,'余笑','Chuckle'],[164,'抽走','Pull'],[207,'回望','Rest']]},
];
const write:Key[]=[[15,0],[22,lengths[1]],[28,lengths[2]],[36,lengths[3]],[43,lengths[4]],[49,lengths[5]],
  [63,lengths[9]],[67,lengths[10]],[74,lengths[11]],[82,lengths[12]],[89,lengths[13]],[95,lengths[14]],[103,total]];
const tail:Key[]=[[148,0],[158,lengths[2]],[169,lengths[5]],[179,lengths[11]],[187,lengths[13]],[195,total]];
export function smileClips(zh:boolean) {
  return phrases.map(({id,name,mouth,look,blink,right,cues})=>{
    const wink=id==='wink';
    const erase:Key[]=wink?[[151,total],[161,lengths[13]],[169,lengths[11]],[177,lengths[6]],[186,lengths[3]],[196,0]]:tail;
    function pose(f:number,amount:number) {
      const grin=channel(f,...mouth)*(1+amount*.005),lean=wink?channel(f,[101,0],[125,1],[146,0]):0;
      const start=wink?0:channel(f,...tail),finish=wink&&f>=151?channel(f,...erase):channel(f,...write);
      const gather=channel(f,[17,0],[44,.26],[64,.95],[75,1.06],[88,1],[166,1],[182,.85],[198,-.05],[207,0]);
      const centre=134+gather*54+channel(f,...look);
      const bob=channel(f,[15,0],[30,-5],[46,2],[67,0],[77,5],[89,-7],[105,0],[169,0],[183,-7],[197,3],[207,0]);
      const eye=(side:number):XY=>[centre+side*(11-1.2*gather),134-15*gather+bob-.53*grin-side*lean*4];
      const dot=channel(f,[62,0],[68,1.12],[77,1],[wink?170:174,1],[wink?183:181,0]);
      const dotY=channel(f,[62,128],[71,109],[81,117],[90,115],[166,115],[174,110],[183,137]);
      return {grin,lean,start,finish,left:eye(-1),right:eye(1),dot,dotY};
    }
    function draw(f:number,amount:number) {
      const s=pose(f,amount),ink=[];
      if(s.finish>s.start) {
        const path=rest.slice();
        // Both handles at each junction ride the same displacement.
        const before=-s.grin*.25,after=s.grin*.33-7*s.lean;
        const moves=[0,0,before,before,before,s.grin*1.35,after,after,after,after,after,after,after];
        const bend=letters.slice(33).map(([x,y],i):XY=>[x,y+moves[i]]);
        path.splice(11,4,...chain(bend).map(measure));
        const d=trim(path,liveDistance(s.start,path),liveDistance(s.finish,path));
        if(d) ink.push(pen('script',d,4.35*ramp(0,5,s.finish-s.start)));
      }
      if(s.dot>.001) ink.push(pen('accent',ellipse(0,0,2.7),undefined,place(135,s.dotY,0,s.dot)));
      for(const [i,open] of [blink,right].entries()) {
        const height=channel(f,...open),shut=1-height;
        const d=`M${-shut*3.4} ${-height*5} Q${-shut*1.9} ${shut*2.7} ${shut*3.4} ${height*5}`;
        ink.push(pen(i?'eye-right':'eye-left',d,4.6,place(...(i?s.right:s.left),9-s.lean*11)));
      }
      return ink;
    }
    const eyeLanes=(i:number):Parameters<typeof gesture>[7][string]=>[
      i?['右眼','Right']:['左眼','Left'],[['开合','Lid'],i?right:blink],[['视线','Gaze'],look],
      [['高度','Lift'],(f,a)=>-pose(f,a)[i?'right':'left'][1]]];
    return gesture(zh,id,name,wink?124:116,cues,['笑弧深度','Smile depth'],draw,{
      script:[['笔画','Pen'],[['线长','Length'],(f,a)=>{const s=pose(f,a);return s.finish-s.start;}],
        [['写入','Write'],write],[['收笔','Erase'],erase],[['嘴角','Smile'],(f,a)=>pose(f,a).grin,mouth]],
      accent:[['圆点','Dot'],[['高度','Lift'],f=>-pose(f,0).dotY],[['大小','Size'],f=>pose(f,0).dot]],
      'eye-left':eyeLanes(0),'eye-right':eyeLanes(1),
    });
  });
}
