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
  {id:'seesaw',name:['跷跷板','Seesaw'],travel:[[28,56],[38,75],[73,182],[80,193],[88,178],[121,65],[129,56]],
    weight:[[23,0],[31,18],[38,0],[73,0],[81,20],[88,0],[121,0],[128,14],[136,0]],
    spin:[[23,0],[34,-14],[73,129],[83,151],[91,130],[123,-19],[136,8],[160,0]],flights:[[38,73,49],[88,121,43]],
    cues:[[0,'悬停','Float'],[32,'压低','Load'],[55,'抛出','Fly'],[81,'接住','Catch'],[104,'反抛','Return'],[129,'落地','Land'],[170,'悬停','Float']]},
  {id:'surf',name:['浪尖','Surf'],travel:[[23,56],[40,68],[85,181],[98,202],[111,180],[145,64],[163,56]],
    weight:[[24,0],[33,12],[51,-16],[72,-23],[90,-15],[104,13],[111,0],[145,0],[152,14],[160,0]],
    spin:[[24,0],[40,-18],[66,24],[90,69],[109,87],[145,-12],[158,6],[176,0]],flights:[[111,145,44]],
    cues:[[0,'悬停','Float'],[34,'上板','Board'],[68,'随浪','Crest'],[94,'冲出','Coast'],[105,'压浪','Dip'],[129,'归航','Fly'],[145,'着陆','Land'],[186,'悬停','Float']]},
  {id:'catch',name:['藏进圈里','In the loop'],travel:[[15,56],[38,70],[68,83],[93,80],[107,70],[135,53],[153,56]],
    weight:[[26,0],[35,14],[56,1],[77,-3],[96,13],[104,0],[133,0],[139,13],[146,0]],
    spin:[[12,0],[32,-14],[66,31],[89,20],[113,-39],[137,11],[161,0]],flights:[[104,133,35]],
    cues:[[0,'悬停','Float'],[32,'落下','Drop'],[53,'卷入','Wrap'],[75,'藏好','Nest'],[100,'松开','Open'],[118,'跳出','Pop'],[137,'接回','Catch'],[168,'悬停','Float']]},
  {id:'skip',name:['跳房子','Hopscotch'],travel:[[22,56],[31,69],[53,102],[63,116],[86,147],[97,163],[120,194],[125,198],[131,187],[166,64],[177,56]],
    weight:[[20,0],[26,11],[31,0],[53,0],[58,12],[63,0],[86,0],[91,14],[97,0],[120,0],[125,16],[131,0],[166,0],[173,15],[181,0]],
    spin:[[20,0],[29,-10],[56,39],[89,87],[124,152],[166,-15],[180,6],[195,0]],flights:[[31,53,21],[63,86,30],[97,120,38],[131,166,48]],
    cues:[[0,'悬停','Float'],[26,'蓄力','Push'],[42,'小跳','Hop'],[75,'跨步','Skip'],[109,'大跳','Leap'],[125,'踩紧','Plant'],[149,'回跳','Home'],[204,'悬停','Float']]},
];
const rail=(x:number)=>145+5*Math.sin((x-42)*.022)-.026*(x-42);
// The same scalloped edge is used for the path and its contact surface.
const notch=(x:number)=>x<147?0:-3.25*(1-Math.cos((x-147)*Math.PI/14));
// A petal meeting a ridge flattens the grass, not the flight path. Use
// the mean surface for the centre and solve the last few units in the blade.
const deck=(x:number)=>rail(x)-14-3.25*ramp(133,164,x);
const bell=(x:number,width:number)=>Math.exp(-((x/width)**2));
export function meadowClips(zh:boolean) {
  return actions.map(({id,name,travel,weight,spin,flights,cues})=>{
    const end=cues.at(-1)![0],drop=weight[0][0],release=weight.at(-1)![0];
    const width=id==='surf'?32:39;
    const at=(f:number)=>channel(f,...travel);
    const arcs=flights.map(([a,b,h])=>({a,b,h,x:at(a),y:deck(at(a)),land:deck(at(b))}));
    const slope=(f:number)=>(deck(at(f+.01))-deck(at(f-.01)))*50;
    const entry=new Map<number,number>([[drop,50/(drop-6)]]),exit=new Map<number,number>([[release,-3.8]]);
    for(const {a,b,h,y,land} of arcs) {
      exit.set(a,(land-y-4*h)/(b-a)-slope(a));
      entry.set(b,(land-y+4*h)/(b-a)-slope(b));
    }
    // At impact the centre still has its incoming speed. Brake through
    // compression, then leave with exactly the tangent of the next throw.
    function load(f:number) {
      const i=weight.findIndex(([k])=>k>f);
      if(i<=0) return 0;
      const a=weight[i-1][0],b=weight[i][0],t=(f-a)/(b-a);
      return channel(f,...weight)+(b-a)*t*(1-t)*((1-t)*(entry.get(a)??0)-t*(exit.get(b)??0));
    }
    function pose(f:number,amount:number) {
      const x=at(f),rotation=channel(f,...spin);
      const loop=id==='catch'?channel(f,[24,0],[43,.28],[61,1.02],[76,1],[86,.98],[95,.48],[104,0]):0;
      const arc=arcs.find(({a,b})=>f>=a&&f<=b);
      const pressure=load(f),compression=.19*ramp(0,20,pressure);
      let y=deck(x)+pressure;
      if(arc) {
        const t=(f-arc.a)/(arc.b-arc.a),u=4*t*(1-t);
        // The extra height has zero derivative at both ends.
        y=arc.y+t*(arc.land-arc.y)-arc.h*u*(1+amount*.0018*u);
      } else if(f<drop) {
        y-=25*(1-(Math.max(0,f-6)/(drop-6))**2);
      } else if(f>release) {
        const t=Math.min(1,(f-release)/15);
        y-=30*t*(2-t)-3*t*(1-t)**2-5*ramp(release+15,end-2,f);
      }
      // A local compression smooths out the serrations under the petals.
      // The free end keeps the impulse at the launch site, even on a long jump.
      const age=arc?f-arc.a:f-release;
      const free=!!arc||f>=release;
      const source=arc?.x??at(release);
      const direction=arc?Math.sign(at(arc.b)-source):1;
      const recoil=free?exit.get(arc?.a??release)!*age*Math.exp(-age*.155)*Math.cos(age*.2)*(1-ramp(16,22,age)):0;
      // Prepare the receiving patch separately from the receding wake.
      // Round off the handover when the next petal rolls underneath.
      const engage=arc?1-ramp(0,7,age)+ramp(arc.b-7,arc.b,f):ramp(drop-6,drop,f)*(1-ramp(release,release+7,f));
      const angle=rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
      const foot=Math.hypot(6.4*s,4.7*c);
      let depth=0;
      for(const [px,py] of petals) {
        const dx=(px*c-py*s)*(1+compression);
        const reach=(px*s+py*c+foot)*(1-compression)+2.4-.04*dx;
        depth=Math.max(depth,reach)+Math.max(0,3-Math.abs(depth-reach))**2/12;
      }
      const bend=pressure+engage*(depth-14);
      const height=(u:number)=>{
        const flat=bell(u-x,27)*engage;
        const wake=recoil?recoil*bell(u-source-direction*age*1.8,width+age*.7):0;
        return rail(u)+notch(u)*(1-flat)-3.25*flat*ramp(133,164,u)+bend*bell(u-x,width)+wake;
      };
      return {x,y,rotation,compression,height,loop,bend,lift:height(x)-y-depth};
    }
    function draw(f:number,amount:number) {
      const {x,y,rotation,compression,height,loop}=pose(f,amount);
      // Curl around the outside of the bloom before releasing the handle.
      const h=height(47),q=loop;
      // Fold the short blade out of the way under the first landing.
      const fold=(1-q)*(1-ramp(58,81,x))*ramp(0,21,y-deck(x)+25);
      const start:XY=[36+74*q-12*fold,h-8-q-37*Math.sin(Math.PI*q)];
      const derivative=(u:number)=>(height(u+.1)-height(u-.1))*5;
      const stems:XY[]=[start,[28+74*q-10*fold,h-3-56*q-19*Math.sin(Math.PI*q)],
        [33-6*q,h-14*derivative(47)-48*q],[47,h]];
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
      grass:[['草叶','Grass'],[['下压','Bend'],f=>pose(f,0).bend,weight],[['左端高度','Handle lift'],f=>-pose(f,0).height(47)],
        ...(id==='catch'?[[['包裹','Wrap'],(f:number)=>pose(f,0).loop] as Lane]:[])],
      bloom:[['小花','Bloom'],[['高度','Height'],(f,a)=>-pose(f,a).y],[['横移','Travel'],travel],[['转动','Roll'],spin],
        [['压缩','Squash'],f=>pose(f,0).compression],[['离地','Clearance'],(f,a)=>pose(f,a).lift]],
    });
  });
}
