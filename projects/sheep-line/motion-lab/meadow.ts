import type { XY } from '../playground/idleShape';
import { ramp } from '../playground/lineFlow';
import { channel } from './channel';
import { ellipse, gesture, pen, place, stroke, xy, type Key, type Label, type Cue, type Lane } from './gestures';

// Four ways to lend weight to a floating rosette. Flights are specified by
// lift-off / landing, not by an eased key at the top of the parabola.
const green='#009743',blue='#008bcd';
const word='M-53 -5 L-53 1 C-53 7 -41 7 -41 1 L-41 -5 M-37 5 L-34 -5 L-28 4 L-22 -5 L-19 5 M-5 -5 L-15 -5 L-15 5 L-5 5 M-15 0 L-7 0 M-2 5 L5 -5 L12 5 M0 2 L10 2 M15 -5 L15 5 L20 5 C29 5 29 -5 20 -5 Z '+ellipse(36,0,6.6,5.1)+' M45 -5 L50 5 L55 -4 L60 5 L65 -5';
function petal(x:number,y:number) {
  return ellipse(x,y,6.4,4.7)+` M${x} ${y-2} C${x-1.1} ${y-2} ${x-1.1} ${y+2} ${x} ${y+2} C${x+1.1} ${y+2} ${x+1.1} ${y-2} ${x} ${y-2} Z`;
}
const petals=[[-5.7,-5.7],[5.7,-5.7],[10,1.8],[0,6],[-10,1.8]];
const flower=petals.map(([x,y])=>petal(x,y)).join(' ');
type Action={id:string;name:Label;travel:Key[];weight:Key[];spin:Key[];flights:[number,number,number][];cues:Cue[]};
const actions:Action[]=[
  {id:'seesaw',name:['跷跷板','Seesaw'],travel:[[28,56],[39,73],[67,177],[77,187],[88,176],[118,64],[128,56]],
    weight:[[13,0],[24,4],[32,19],[41,-15],[53,3],[64,0],[73,6],[81,22],[91,-18],[106,0],[121,5],[129,14],[142,-6],[161,0]],
    spin:[[23,0],[34,-14],[73,129],[83,151],[91,130],[123,-19],[136,8],[160,0]],flights:[[38,73,49],[88,121,43]],
    cues:[[0,'悬停','Float'],[32,'压低','Load'],[55,'抛出','Fly'],[81,'接住','Catch'],[104,'反抛','Return'],[129,'落地','Land'],[170,'悬停','Float']]},
  {id:'surf',name:['浪尖','Surf'],travel:[[23,56],[40,68],[85,181],[98,202],[114,188],[148,62],[163,56]],
    weight:[[13,0],[25,3],[34,12],[48,-14],[74,-25],[94,-11],[105,9],[116,-13],[130,0],[146,10],[160,-3],[178,0]],
    spin:[[24,0],[40,-18],[66,24],[90,69],[109,87],[145,-12],[158,6],[176,0]],flights:[[111,145,44]],
    cues:[[0,'悬停','Float'],[34,'上板','Board'],[68,'随浪','Crest'],[94,'冲出','Coast'],[105,'压浪','Dip'],[129,'归航','Fly'],[146,'着陆','Land'],[186,'悬停','Float']]},
  {id:'catch',name:['藏进圈里','In the loop'],travel:[[15,56],[38,70],[68,83],[93,80],[107,70],[135,53],[153,56]],
    weight:[[12,0],[27,8],[35,14],[55,4],[80,2],[96,13],[108,-12],[134,4],[153,0]],
    spin:[[12,0],[32,-14],[66,31],[89,20],[113,-39],[137,11],[161,0]],flights:[[104,133,35]],
    cues:[[0,'悬停','Float'],[32,'落下','Drop'],[53,'卷入','Wrap'],[75,'藏好','Nest'],[100,'松开','Open'],[118,'跳出','Pop'],[137,'接回','Catch'],[168,'悬停','Float']]},
  {id:'skip',name:['跳房子','Hopscotch'],travel:[[22,56],[37,83],[56,102],[67,115],[86,145],[101,165],[120,193],[132,180],[167,59],[177,56]],
    weight:[[11,0],[21,4],[26,12],[34,-10],[49,0],[57,13],[66,-14],[82,0],[90,16],[101,-17],[115,0],[124,19],[134,-20],[150,0],[168,9],[179,-4],[196,0]],
    spin:[[20,0],[29,-10],[56,39],[89,87],[124,152],[166,-15],[180,6],[195,0]],flights:[[31,53,21],[63,86,30],[97,120,38],[131,166,48]],
    cues:[[0,'悬停','Float'],[26,'蓄力','Push'],[42,'小跳','Hop'],[75,'跨步','Skip'],[109,'大跳','Leap'],[124,'踩紧','Plant'],[149,'回跳','Home'],[204,'悬停','Float']]},
];
const rail=(x:number)=>145+5*Math.sin((x-42)*.022)-.026*(x-42);
// The same scalloped edge is used for the path and its contact surface.
const notch=(x:number)=>x<147?0:-3.25*(1-Math.cos((x-147)*Math.PI/14));
const ground=(x:number)=>rail(x)+notch(x);
export function meadowClips(zh:boolean) {
  return actions.map(({id,name,travel,weight,spin,flights,cues})=>{
    const end=cues.at(-1)![0],drop=weight[1][0],last=flights.at(-1)![1];
    const width=id==='surf'?24:34;
    function contact(f:number) {
      const x=channel(f,...travel),pressure=channel(f,...weight),rotation=channel(f,...spin);
      const loop=id==='catch'?channel(f,[24,0],[43,.28],[61,1.05],[76,1],[88,.99],[99,.47],[113,0]):0;
      const compression=Math.max(0,pressure)*.01;
      const angle=rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
      // Project each petal onto the inclined surface. Squash acts along
      // the ground normal, not the rotating flower's local axes.
      let base=Infinity;
      for(const [px,py] of petals) {
        const dx=(px*c-py*s)*(1+compression),dy=(px*s+py*c)*(1-compression);
        const support=Math.hypot(6.4*s,4.7*c)*(1-compression);
        const edge=ground(x+dx)+pressure*Math.exp(-((dx/width)**2));
        const limit=edge-dy-support-2.9;
        // Round off the change of supporting petal while rolling.
        base=Math.min(base,limit)-Math.max(0,3-Math.abs(limit-base))**2/12;
      }
      return {x,y:base-loop*6,rotation,compression,pressure,loop};
    }
    const velocity=(f:number)=>(contact(f+.1).y-contact(f-.1).y)*5;
    const arcs=flights.map(([a,b,h])=>({a,b,h,from:contact(a),to:contact(b),out:velocity(a),into:velocity(b)}));
    function airborne(arc:typeof arcs[number],t:number,amount:number) {
      const {a,b,h,from,to,out,into}=arc,span=b-a,height=h*(1+amount*.0018);
      const dy=to.y-from.y;
      // Match the supporting petal's velocity over a short Hermite join.
      // The apex and the middle of the flight stay on the ballistic arc.
      const join=(d:number)=>d*Math.max(0,1-d/8)**2;
      return from.y+t*dy-4*t*(1-t)*height+
        join(span*t)*(out-(dy-4*height)/span)-join(span*(1-t))*(into-(dy+4*height)/span);
    }
    function pose(f:number,amount:number) {
      const {x,y:base,rotation,pressure,loop,compression}=contact(f);
      const arc=arcs.find(({a,b})=>f>=a&&f<=b);
      const t=arc?(f-arc.a)/(arc.b-arc.a):0;
      // Once released, the flower and the recoiling line no longer share y.
      const hover=25*(1-ramp(7,drop,f)+ramp(last+6,end-9,f));
      const y=arc?Math.min(base,airborne(arc,t,amount)):base-hover;
      const squash=arc?arc.from.compression*(1-ramp(0,.24,t))+arc.to.compression*ramp(.82,1,t):compression;
      const centre=arc?arc.from.x+(arc.to.x-arc.from.x)*ramp(.32,.71,t):x;
      const height=(at:number)=>ground(at)+pressure*Math.exp(-(((at-centre)/width)**2));
      return {x,y,rotation,compression:squash,height,loop,lift:base-y};
    }
    function draw(f:number,amount:number) {
      const {x,y,rotation,compression,height,loop}=pose(f,amount);
      // Curl around the outside of the bloom before releasing the handle.
      const h=height(47),q=loop;
      const start:XY=[36+74*q,h-8-q-37*Math.sin(Math.PI*q)];
      const stems:XY[]=[start,[28+74*q,h-3-56*q-19*Math.sin(Math.PI*q)],[33-6*q,h-1-48*q],[47,h]];
      const derivative=(u:number)=>(height(u+.1)-height(u-.1))*5;
      for(let u=47;u<231;) {
        const step=u<147?10:7,v=u+step;
        stems.push([u+step/3,height(u)+step/3*derivative(u)],
          [v-step/3,height(v)-step/3*derivative(v)],[v,height(v)]);
        u=v;
      }
      const cap=` M${xy([start[0]-10+q*2,start[1]+6-q*9])} L${xy([start[0]+10-q*2,start[1]-6+q*9])}`;
      const transform=place(x,y,0,1+compression,1-compression)+` rotate(${rotation})`;
      return [pen('grass',stroke(stems)+cap,4.7,'',green),pen('bloom',flower,undefined,transform,blue),
        pen('word',word,1.3,place(128,184))];
    }
    return gesture(zh,id,name,cues[2][0],cues,['抛起高度','Flight height'],draw,{
      grass:[['草叶','Grass'],[['下压','Bend'],weight],[['左端高度','Handle lift'],f=>-pose(f,0).height(47)],
        ...(id==='catch'?[[['包裹','Wrap'],(f:number)=>pose(f,0).loop] as Lane]:[])],
      bloom:[['小花','Bloom'],[['高度','Height'],(f,a)=>-pose(f,a).y],[['横移','Travel'],travel],[['转动','Roll'],spin],
        [['压缩','Squash'],f=>pose(f,0).compression],[['离地','Clearance'],(f,a)=>pose(f,a).lift]],
    });
  });
}
