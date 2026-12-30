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
  {id:'slack',name:['松弛','Slack'],left:67,right:51,angles:[29,-22],heights:[-10,-2],lead:3,pull:23,fold:21,wave:16,
    points:[[0,0],[24,22],[69,26],[100,0]]},
  {id:'zig',name:['折尺','Folding rule'],left:75,right:68,angles:[-13,-15],heights:[-7,4],lead:-3,pull:20,fold:18,wave:-8,
    points:[[0,0],[23,-7],[61,-17],[79,-22],[70,-12],[49,14],[42,22],[63,16],[85,6],[100,0]]},
  {id:'spring',name:['绷紧','Coil'],left:68,right:57,angles:[39,-31],heights:[24,-23],lead:2,pull:29,fold:19,wave:11,
    points:[[0,0],...Array.from({length:8},(_,i):XY[]=>[[i*12.5+3,-11],[i*12.5+10,-11],[i*12.5+12.5,0]]).flat()]},
  {id:'curl',name:['绕一圈','Loop'],left:72,right:59,angles:[43,18],heights:[-20,-4],lead:4,pull:26,fold:22,wave:20,
    points:[[0,0],[21,25],[57,22],[48,-9],[40,-36],[8,-13],[28,22],[44,50],[78,60],[100,0]]},
  {id:'scoop',name:['兜住','Scoop'],left:63,right:55,angles:[42,38],heights:[-30,-26],lead:-4,pull:29,fold:23,wave:19,
    points:[[0,0],[-13,25],[11,47],[25,25],[32,86],[78,83],[78,41],[78,13],[54,19],[68,35],[77,46],[94,32],[100,0]]},
  {id:'flip',name:['翻腕','Flip'],left:73,right:64,angles:[-63,25],heights:[-8,20],lead:-3,pull:24,fold:20,wave:-21,
    points:[[0,0],[5,-49],[54,-56],[54,-5],[54,27],[25,24],[41,-5],[54,-29],[78,-21],[100,0]]},
  {id:'taut',name:['拉直','Taut'],left:72,right:62,angles:[-6,-6],heights:[7,-7],lead:1,pull:17,fold:17,wave:4,
    points:[[0,0],[33,0],[67,0],[100,0]]},
  {id:'vault',name:['起跳','Vault'],left:76,right:64,angles:[-35,-26],heights:[-10,-6],lead:4,pull:24,fold:19,wave:-17,
    points:[[0,0],[24,-36],[28,-39],[41,-10],[49,7],[56,22],[64,39],[74,17],[83,1],[93,-14],[95,-10],[98,-4],[100,0]]},
  {id:'beads',name:['散珠','Beads'],left:73,right:64,angles:[-35,-17],heights:[-3,10],lead:-2,pull:28,fold:23,wave:15,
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
    const load=10,open=load+pull,read=open+15,hold=read+10,shut=hold+fold,end=shut+15;
    // One velocity peak per stroke. The spring and hinges trail this pull;
    // they must not put a second wind-up into the motion of the hands.
    const sweep=(u:number)=>u**3*(20+u*(-45+u*(36-10*u)));
    const travel=(delay:number)=>{
      const first=load+delay,last=open+delay;
      const peak=id==='taut'||id==='zig'?1.025:1.058;
      const keys:Key[]=[[3,0],[first,-.018],[last,peak],[read,1],[hold,1],[hold+4,1.033],[shut,0]];
      function value(f:number) {
        if(f>first && f<last) return -.018+(peak+.018)*sweep((f-first)/pull);
        if(f>hold+4 && f<shut) return 1.033*sweep((shut-f)/(fold-4));
        return channel(f,...keys);
      }
      return {keys,value};
    };
    const delays=[Math.max(0,-lead),Math.max(0,lead)];
    const a=travel(delays[0]),b=travel(delays[1]);
    function pose(f:number,amount:number) {
      const l=a.value(f),r=b.value(f),span=left*l+right*r;
      const drift=channel(f,[shut-9,0],[shut+2,lead*1.45],[end,0]);
      const x=117.5-left*l+drift;
      const close=1-ramp(0,36,span);
      const turn=(i:number)=>channel(f,[4,0],[load+delays[i],-.16],[open+delays[i]-2,1.13],[read,1],
        [hold+4,1],[shut-2,-.14],[shut+5,.06],[end,0])*angles[i];
      const u=turn(0),v=turn(1);
      const y=134+heights[0]*l-wave*channel(f,[8,0],[open-10,.59],[open+6,0],[hold,0],[shut-9,.76],[shut,0]);
      const z=134+heights[1]*r+wave*channel(f,[10,0],[open-6,.54],[open+9,0],[hold,0],[shut-7,.52],[shut,0]);
      const anchor=(px:number,py:number,angle:number,d:number):XY=>[px+d*Math.cos(angle*Math.PI/180),py+d*Math.sin(angle*Math.PI/180)];
      return {x,y,z,span,u,v,L:anchor(x,y,u,-10+2.25*close),R:anchor(x+span,z,v,34-2.25*close),gain:1+amount*(id==='scoop' ? .0015 : .004)};
    }
    function thread(f:number,{x,y,z,span,gain}:ReturnType<typeof pose>) {
      // The opening itself draws the shape. Only the small amount of
      // follow-through travels down the line, never the whole bend.
      const reach=span/(left+right);
      return points.map(([px,py],i):XY=>{
        const t=i/(points.length-1),lag=(lead>0?t:1-t)*pull*.21;
        if(id==='slack') {
          const sag=channel(f,[load+lag,.92],[open+lag,1.12],[read,1],[hold,1],[hold+fold*.5,1.18],[shut,1]);
          return [x+span*px/100,y+(z-y)*t+py*reach*gain*sag];
        }
        const roll=id==='spring'?Math.sin(2*Math.PI*(f/24-t))*channel(f,[load+5,0],[open-6,.34],[read,0],[hold,0],[hold+9,.29],[shut,0]):0;
        const flex=channel(f,[load+lag,.8],[open+lag-4,id==='zig'?1.045:1.08],[read,1]);
        const bend=(flex+roll)*(1-ramp(hold+3,shut-1,f));
        const kick=channel(f,[load+lag,0],[open-10+lag,id==='taut'?1:.42],[open-2+lag,-.31],[read,0],
          [hold+3,0],[hold+fold*.48+3*t,-1.23],[shut,0]);
        // On the return, let the free length billow before the ends meet.
        const extent=f<=hold?reach:1-ramp(hold+fold*.48,shut,f),q=t+(px/100-t)*bend;
        return [x+q*span,y+(z-y)*t+extent*gain*(py*bend+Math.sin(Math.PI*t)*wave*kick)];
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
    return gesture(zh,id,name,read,[[0,'贴合','Rest'],[load,'蓄力','Load'],[open-9,'牵引','Pull'],[open+4,'过冲','Overreach'],
      [read,'成形','Open'],[hold+10,'回抽','Reel'],[shut,'碰合','Meet'],[end,'归位','Settle']],['弯曲幅度','Bend'],draw,{
      one:[['1','1'],[['拉开','Pull'],a.value,a.keys],[['倾斜','Tilt'],f=>pose(f,0).u],[['高度','Lift'],f=>-pose(f,0).L[1]]],
      thread:[['连线','Line'],[['跨度','Span'],f=>Math.max(0,pose(f,0).span)],
        [['弧长','Arc length'],(f,a)=>{
          const state=pose(f,a);
          return state.span<=0?0:chain(thread(f,state)).reduce((n,c)=>n+measure(c).length,0);
        }],[['高差','Rise'],f=>pose(f,0).y-pose(f,0).z]],
      ok:[['OK','OK'],[['拉开','Pull'],b.value,b.keys],[['倾斜','Tilt'],f=>pose(f,0).v],[['高度','Lift'],f=>-pose(f,0).R[1]]],
    });
  });
}
