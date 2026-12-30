import type { XY } from '../playground/idleShape';
import { measure, ramp, split } from '../playground/lineFlow';
import { channel } from './channel';
import { chain, ellipse, gesture, pen, place, stroke, type Label, type Key } from './gestures';

// Glyphs are drawn around their own centres. The gap, not the glyph centre,
// is pinned to each moving end of the string.
const one='M-7 -13 L4 -13 L4 13 L-2 13 L-2 -8 L-7 -8 Z';
const ok=ellipse(-14,0,13.7)+
  ' M-14 -8.3 C-25 -8.3 -25 8.3 -14 8.3 C-3 8.3 -3 -8.3 -14 -8.3 Z '+
  'M4 -13 L10 -13 L10 -2 L21 -13 L29 -13 L17 -1 L30 13 L22 13 L13 3 L10 6 L10 13 L4 13 Z';
type Shape={id:string;name:Label;left:number;right:number;angles:XY;heights:XY;points:XY[];lead:number;pull:number;fold:number;wave:number};
// Horizontal coordinates are percentages of the open gap. Reverse travel
// through a loop is intentional. Sharp folds have independent hinges.
const shapes:Shape[]=[
  {id:'slack',name:['松弛','Slack'],left:67,right:51,angles:[29,-22],heights:[-10,-2],lead:6,pull:40,fold:34,wave:16,
    points:[[0,0],[24,22],[69,26],[100,0]]},
  {id:'zig',name:['折尺','Folding rule'],left:75,right:68,angles:[-13,-15],heights:[-7,4],lead:-5,pull:30,fold:27,wave:-8,
    points:[[0,0],[23,-7],[61,-17],[79,-22],[70,-12],[49,14],[42,22],[63,16],[85,6],[100,0]]},
  {id:'spring',name:['绷紧','Coil'],left:68,right:57,angles:[39,-31],heights:[24,-23],lead:3,pull:48,fold:29,wave:11,
    points:[[0,0],...Array.from({length:8},(_,i):XY[]=>[[i*12.5+3,-11],[i*12.5+10,-11],[i*12.5+12.5,0]]).flat()]},
  {id:'curl',name:['绕一圈','Loop'],left:72,right:59,angles:[43,18],heights:[-20,-4],lead:8,pull:48,fold:39,wave:20,
    points:[[0,0],[21,25],[57,22],[48,-9],[40,-36],[8,-13],[28,22],[44,50],[78,60],[100,0]]},
  {id:'scoop',name:['兜住','Scoop'],left:63,right:55,angles:[42,38],heights:[-30,-26],lead:-7,pull:54,fold:38,wave:19,
    points:[[0,0],[-13,25],[11,47],[25,25],[32,86],[78,83],[78,41],[78,13],[54,19],[68,35],[77,46],[94,32],[100,0]]},
  {id:'flip',name:['翻腕','Flip'],left:73,right:64,angles:[-63,25],heights:[-8,20],lead:-5,pull:42,fold:33,wave:-21,
    points:[[0,0],[5,-49],[54,-56],[54,-5],[54,27],[25,24],[41,-5],[54,-29],[78,-21],[100,0]]},
  {id:'taut',name:['拉直','Taut'],left:72,right:62,angles:[-6,-6],heights:[7,-7],lead:2,pull:27,fold:26,wave:4,
    points:[[0,0],[33,0],[67,0],[100,0]]},
  {id:'vault',name:['起跳','Vault'],left:76,right:64,angles:[-35,-26],heights:[-10,-6],lead:7,pull:41,fold:31,wave:-17,
    points:[[0,0],[24,-36],[28,-39],[41,-10],[49,7],[56,22],[64,39],[74,17],[83,1],[93,-14],[95,-10],[98,-4],[100,0]]},
  {id:'beads',name:['散珠','Beads'],left:73,right:64,angles:[-35,-17],heights:[-3,10],lead:-4,pull:51,fold:40,wave:15,
    points:[[0,0],[18,-44],[19,58],[39,27],[59,-4],[30,-36],[36,1],[42,38],[65,24],[66,-5],[67,-37],[85,-31],[100,0]]},
];
function beads(points:XY[],size:number) {
  const path=chain(points).map(measure),length=path.reduce((n,p)=>p.length+n,0);
  let d='',j=0,past=0;
  for(let i=0;i<30;i++) {
    const at=i*length/29;
    while(j<path.length-1 && at>past+path[j].length) past+=path[j++].length;
    const [x,y]=split(path[j].curve,path[j].parameter(at-past))[0][3];
    d+=ellipse(+x.toFixed(3),+y.toFixed(3),size);
  }
  return d;
}
export function tensionClips(zh:boolean) {
  return shapes.map(({id,name,left,right,angles,heights,points,lead,pull,fold,wave})=>{
    const open=18+pull,hold=open+34,shut=hold+fold,end=shut+24;
    const travel=(delay:number):Key[]=>{
      const first=15+delay,last=open+delay;
      const pulls:Key[]=id==='zig'?[[first+10,.5],[first+15,.57],[last-6,.98]]:
        id==='spring'?[[first+13,.47],[first+23,.38],[last-9,.93]]:
        id==='scoop'?[[first+18,.23],[last-17,.84]]:
        id==='vault'?[[first+9,.38],[first+16,.43],[last-8,.95]]:[[last-9,.91]];
      const snap=id==='taut'||id==='zig';
      return [[6,0],[first,-.021],...pulls,[last,snap?1.025:1.055],
        [open+19,1],[hold,1],[hold+7,1.045],[shut-8,.19],[shut,0]];
    };
    const a=travel(Math.max(0,-lead)),b=travel(Math.max(0,lead));
    function pose(f:number,amount:number) {
      const l=channel(f,...a),r=channel(f,...b),span=left*l+right*r;
      const drift=channel(f,[shut-12,0],[shut+2,lead*.94],[end-2,0]);
      const x=117.5-left*l+drift;
      const close=1-ramp(0,36,span);
      const turn=(i:number)=>channel(f,[8,0],[18,-.21],[open+ (i?lead:0)+4,1.18],[open+23,1],
        [hold+6,1],[shut-5,-.17],[shut+4,.08],[end,0])*angles[i];
      const u=turn(0),v=turn(1);
      const y=134+heights[0]*l-wave*channel(f,[12,0],[open-14,.59],[open+9,0],[hold,0],[shut-14,.76],[shut,0]);
      const z=134+heights[1]*r+wave*channel(f,[16,0],[open-8,.54],[open+14,0],[hold,0],[shut-12,.52],[shut,0]);
      const anchor=(px:number,py:number,angle:number,d:number):XY=>[px+d*Math.cos(angle*Math.PI/180),py+d*Math.sin(angle*Math.PI/180)];
      return {x,y,z,span,u,v,L:anchor(x,y,u,-10+2.25*close),R:anchor(x+span,z,v,34-2.25*close),gain:1+amount*(id==='scoop' ? .0015 : .004)};
    }
    function thread(f:number,{x,y,z,span,gain}:ReturnType<typeof pose>) {
      return points.map(([px,py],i):XY=>{
        const t=i/(points.length-1),lag=(lead>0?t:1-t)*pull*.34;
        // A travelling fold opens from the pulling hand. On the way back
        // the free length billows up before the hands actually meet.
        const tension=id==='slack' ? channel(f,[20,0],[open-7,-.16],[open+7,1.25],[open+24,1]) :
          channel(f,[17+lag,0],[open+lag-8,1.13],[open+24,1]);
        const roll=id==='spring'?Math.sin(2*Math.PI*(f/24-t))*channel(f,[23,0],[49,.73],[open+20,0],[hold,0],[hold+12,.6],[shut,0]):0;
        const bend=(tension+roll)*channel(f,[hold,1],[shut-7,.1],[shut,0]);
        const kick=channel(f,[15+lag,0],[open-16+lag,1],[open+lag,-.31],[open+25,0],
          [hold,0],[hold+fold*.48+6*t,-1.23],[shut,0]);
        const extent=ramp(0,31,span),q=t+(px/100-t)*bend;
        return [x+q*span,y+(z-y)*t+extent*gain*(py*bend+Math.sin(Math.PI*t)*wave*kick*(id==='slack' ? .35 : 1))];
      });
    }
    function draw(f:number,amount:number) {
      const state=pose(f,amount),{span,u,v,L,R}=state;
      const ink=[pen('one',one,undefined,place(...L,u)),pen('ok',ok,undefined,place(...R,v))];
      if(span<=0) return ink;
      const line=thread(f,state);
      const weight=ramp(0,8,span);
      ink.push(id==='beads'?pen('thread',beads(line,2.52*weight)):pen('thread',stroke(line),5.5*weight));
      return ink;
    }
    return gesture(zh,id,name,open+24,[[0,'贴合','Rest'],[15,'蓄力','Load'],[open-12,'牵引','Pull'],[open+4,'过冲','Overreach'],
      [open+24,'成形','Open'],[hold+10,'回抽','Reel'],[shut,'碰合','Meet'],[end,'归位','Settle']],['弯曲幅度','Bend'],draw,{
      one:[['1','1'],[['拉开','Pull'],a],[['倾斜','Tilt'],f=>pose(f,0).u],[['高度','Lift'],f=>-pose(f,0).L[1]]],
      thread:[['连线','Line'],[['跨度','Span'],f=>Math.max(0,pose(f,0).span)],
        [['弧长','Arc length'],(f,a)=>{
          const state=pose(f,a);
          return state.span<=0?0:chain(thread(f,state)).reduce((n,c)=>n+measure(c).length,0);
        }],[['高差','Rise'],f=>pose(f,0).y-pose(f,0).z]],
      ok:[['OK','OK'],[['拉开','Pull'],b],[['倾斜','Tilt'],f=>pose(f,0).v],[['高度','Lift'],f=>-pose(f,0).R[1]]],
    });
  });
}
