import { measure, trim, ramp } from '../playground/lineFlow';
import type { XY } from '../playground/idleShape';
import { outline } from './duetArt';
import { ball } from './duetMotion';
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
    cues:[[0,'注视','Watch'],[31,'绕笔','Orbit'],[65,'点睛','Dot'],[74,'挑起','Rise'],[89,'接住','Catch'],[118,'微笑','Smile'],[168,'抽走','Pull'],[207,'回望','Rest']]},
  {id:'wink',name:['歪头眨眼','Wink'],mouth:[[60,0],[85,5],[106,0],[123,-9],[134,-6],[151,4],[169,0]],
    look:[[8,0],[18,-6],[33,-4],[59,2],[76,0],[104,0],[116,6],[133,5],[150,-2],[165,0]],
    blink:[[0,1],[75,1],[85,.72],[99,1],[122,1.14],[140,1]],right:[[0,1],[77,1],[88,.74],[99,1],[114,1],[121,.08],[130,.08],[140,1.12],[152,1]],
    cues:[[0,'注视','Watch'],[36,'偷看','Peek'],[69,'上挑','Lift'],[92,'成字','Read'],[124,'眨眼','Wink'],[151,'回正','Relax'],[179,'翻身','Flip'],[207,'回望','Rest']]},
  {id:'laugh',name:['笑出声','Giggle'],mouth:[[62,0],[83,12],[99,-7],[111,10],[125,-5],[137,6],[152,0],[169,0]],
    look:[[8,0],[17,-6],[25,-6],[49,3],[74,0],[155,0],[179,4],[194,0]],
    blink:[[0,1],[74,1],[85,.13],[99,.64],[111,.18],[127,.82],[138,.34],[150,1]],right:[[0,1],[77,1],[87,.14],[100,.74],[113,.2],[129,.91],[139,.36],[153,1]],
    cues:[[0,'注视','Watch'],[42,'追跳','Chase'],[70,'挑起','Rise'],[85,'大笑','Laugh'],[111,'再笑','Echo'],[137,'余笑','Chuckle'],[164,'抽走','Pull'],[207,'回望','Rest']]},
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
      const dot=channel(f,[62,0],[68,1.12],[77,1],[wink?170:174,1],[wink?183:181,0]);
      const dotY=channel(f,[62,128],[71,109],[81,117],[90,115],[166,115],[174,110],[183,137]);
      return {grin,lean,start,finish,dot,dotY};
    }
    // Two actors, one gaze. Take the squashable outline from Dot duet;
    // here the sweep of the S, the wink and the bowl each cue a different act.
    function eye(f:number,i:number,amount:number) {
      const side=i?1:-1,{grin,lean}=pose(f,amount);
      const t=f-(i?0:5); // the right eye leads the leap over the ascender
      // On the return trip the left eye leads. In the wink they tumble
      // back as a pair: a delayed orbit would collapse their separation.
      const clock=f<100?t:f-(wink?2:i*3);
      const gather=channel(clock,[26,0],[41,.22],[58,1.04],[70,1],[166,1],[181,.85],[194,-.05],[202,0]);
      let x=134+gather*54+channel(f,...look),y=134-15*gather-.47*grin-side*lean*4;
      let gap=11-1.2*gather,turn=0,round=0,stretch=0,tilt=9-lean*11;
      const lid=channel(f,...(i?right:blink));
      if(id==='write') {
        // Wind up, separate around the pen, then catch the upward flick.
        turn=channel(f,[5,0],[15,-22],[26,107],[39,304],[54,360]);
        gap+=channel(f,[6,0],[16,-4],[31,9],[49,-2],[64,0]);
        round=channel(f,[7,0],[17,.94],[32,.55],[47,1],[63,0]);
        y+=channel(f,[7,0],[16,7],[32,-20],[51,3],[61,0]);
        y+=channel(t,[61,0],[70,7],[80,-17],[88,6],[100,-2],[113,0],[143,0],[149,5],[159,-4],[169,0]);
        stretch=channel(t,[59,0],[70,-.56],[75,.53],[81,0],[88,-.4],[96,.25],[109,0]);
        tilt+=channel(t,[56,0],[72,-16],[80,17],[90,-8],[108,0]);
      } else if(wink) {
        const peek=channel(f,[6,0],[15,-.18],[25,1],[35,.94],[49,-.23],[62,0]);
        x+=peek*8; y-=side*peek*7; tilt-=peek*19;
        y+=channel(t,[28,0],[36,6],[51,-23],[64,5],[74,-2],[83,0]);
        stretch=channel(t,[28,0],[36,-.74],[43,.48],[52,0],[60,.41],[65,-.36],[77,0]);
        round=channel(t,[38,0],[51,1],[61,0]);
        // The open eye lifts off the closed one, which stays low for a beat.
        const hop=channel(f,[106,0],[115,-.22],[125,1],[139,-.22],[153,0]);
        y+=hop*(i?4:-14); tilt+=hop*(i?8:-18); gap+=hop*1.6;
        if(!i) stretch+=hop*.29;
        turn=channel(f,[152,0],[163,18],[175,-151],[189,-339],[201,-360]);
        gap+=channel(f,[152,0],[163,-3],[176,7],[193,-3],[205,0]);
        round+=channel(f,[155,0],[167,.92],[181,.43],[191,.97],[204,0]);
        y+=channel(f,[154,0],[164,6],[179,-22],[194,3],[205,0]);
      } else {
        // Stagger two vaults. The compression, strike and release then
        // repeat on a diminishing scale, timed to the changing smile.
        y+=channel(t,[9,0],[16,8],[28,-15],[37,6],[53,-26],[67,0]);
        stretch=channel(t,[8,0],[16,-.66],[21,.38],[28,0],[37,-.69],[44,.56],[54,0],[62,.46],[70,0]);
        round=channel(t,[19,0],[28,.93],[37,0],[53,1],[66,0]);
        tilt+=channel(t,[16,0],[23,19],[35,-22],[46,28],[58,-31],[70,0]);
        const beat=f-i*3;
        y+=channel(beat,[72,0],[84,15],[97,-19],[110,12],[123,-12],[137,8],[151,0]);
        x+=side*channel(beat,[72,0],[84,2],[97,-3],[110,2],[123,-2],[137,1],[151,0]);
        stretch+=channel(beat,[72,0],[84,-.4],[92,.52],[98,0],[110,-.32],[118,.38],[125,0],[137,-.23],[149,0]);
        tilt+=side*channel(beat,[72,0],[84,8],[97,-22],[110,9],[123,-13],[137,6],[151,0]);
      }
      if(!wink) {
        y+=channel(clock,[165,0],[172,6],[184,-16],[194,5],[202,0]);
        tilt+=channel(clock,[165,0],[175,-18],[185,-52],[196,9],[202,0]);
        round+=channel(clock,[171,0],[186,.92],[196,0]);
      }
      const phase=turn*Math.PI/180,closed=1-Math.min(1,lid);
      const w=5+5.3*round+7.8*closed-2.2*stretch;
      const h=(15-4.7*round+6*stretch)*lid+2.5*closed;
      return ball(x+side*gap*Math.cos(phase),y+side*gap*Math.sin(phase),w,h,tilt+turn,3.8*closed,.6);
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
      for(const i of [0,1]) {
        const p=eye(f,i,amount);
        ink.push(pen(i?'eye-right':'eye-left',outline(p),undefined,place(p.x,p.y,(p.angle+360)%360)));
      }
      return ink;
    }
    const eyeLanes=(i:number):Parameters<typeof gesture>[7][string]=>[
      i?['右眼','Right']:['左眼','Left'],[['高度','Lift'],(f,a)=>-eye(f,i,a).y],
      [['横移','Travel'],(f,a)=>eye(f,i,a).x],[['开合','Lid'],i?right:blink],
      [['转动','Turn'],(f,a)=>eye(f,i,a).angle],[['宽度','Width'],(f,a)=>eye(f,i,a).w],
      [['纵长','Length'],(f,a)=>eye(f,i,a).h]];
    return gesture(zh,id,name,wink?124:116,cues,['笑弧深度','Smile depth'],draw,{
      script:[['笔画','Pen'],[['线长','Length'],(f,a)=>{const s=pose(f,a);return s.finish-s.start;}],
        [['写入','Write'],write],[['收笔','Erase'],erase],[['嘴角','Smile'],(f,a)=>pose(f,a).grin,mouth]],
      accent:[['圆点','Dot'],[['高度','Lift'],f=>-pose(f,0).dotY],[['大小','Size'],f=>pose(f,0).dot]],
      'eye-left':eyeLanes(0),'eye-right':eyeLanes(1),
    });
  });
}
