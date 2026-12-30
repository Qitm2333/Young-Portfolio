import type { XY } from '../playground/idleShape';
import { measure, ramp, split, trim } from '../playground/lineFlow';
import { channel } from './channel';
import { chain, gesture, pen, place, stroke, type Label, type Key, type Cue, type Lane } from './gestures';

// Open at the left shoulder. Each tuft owns its incoming and outgoing
// handle: tightening a curl never drags the next scallop along with it.
const fleece:XY[]=[
  [90,113],[103,78],[157,77],[169,110],
  [179,138],[149,151],[151,131],
  [153,106],[199,104],[205,136],
  [223,131],[234,155],[222,165],
  [215,172],[205,170],[198,163],
  [188,186],[159,187],[146,171],
  [132,181],[98,185],[86,167],
  [70,186],[37,177],[42,154],
  [47,132],[72,133],[76,143],
  [80,153],[56,148],[60,130],
  [63,117],[76,112],[85,119],
];
const still:Key[]=[[0,0],[1,0]];
type Act={id:string;name:Label;cover:number;flow:Key[];rise:Key[];curl:Key[];push?:Key[];stretch?:Key[];look?:Key[];cues:Cue[]};
const acts:Act[]=[
  {id:'breathe',name:['呼吸','Breathe'],cover:62,flow:[[8,0],[39,.19],[68,.42],[88,.48],[131,.83],[174,1]],
    rise:[[8,0],[32,7],[64,17],[83,16],[134,-4],[176,0]],
    curl:[[12,0],[68,-.47],[110,.34],[149,.19],[178,0]],push:[[8,0],[57,4],[100,-2],[169,0]],
    cues:[[0,'松开','Rest'],[32,'吸气','Inhale'],[64,'蓬起','Swell'],[83,'停留','Hold'],[134,'吐气','Exhale'],[184,'复原','Rest']]},
  {id:'knot',name:['绷紧','Knot'],cover:68,flow:[[12,0],[42,-.14],[54,-.15],[79,-.31],[95,-.32],[117,-.14],[146,.022],[160,0]],
    rise:[[9,0],[22,6],[41,-12],[56,-9],[74,-16],[96,-17],[112,13],[135,-3],[159,0]],
    curl:[[14,0],[39,.6],[49,.42],[69,.92],[96,1],[110,-.52],[132,.13],[160,0]],
    stretch:[[13,0],[42,-14],[56,-11],[74,-24],[94,-25],[110,7],[134,-2],[159,0]],
    cues:[[0,'松开','Rest'],[22,'提气','Lift'],[41,'第一扣','Tuck'],[74,'挤紧','Knot'],[96,'憋住','Hold'],[112,'挣开','Pop'],[167,'复原','Rest']]},
  {id:'sneeze',name:['喷嚏','Sneeze'],cover:71,flow:[[9,0],[38,-.085],[56,-.12],[78,.155],[91,.205],[118,.064],[135,-.022],[150,0]],
    rise:[[8,0],[36,19],[47,14],[57,25],[70,-19],[83,-6],[104,10],[127,-3],[152,0]],
    curl:[[9,0],[37,.55],[54,.86],[71,-.9],[89,.49],[115,-.25],[146,0]],
    push:[[9,0],[39,-10],[54,-17],[68,17],[81,9],[99,-6],[127,2],[148,0]],
    stretch:[[10,0],[54,-12],[70,13],[92,-6],[115,2],[147,0]],
    cues:[[0,'松开','Rest'],[36,'吸气','Inhale'],[57,'憋住','Hold'],[70,'喷出','Sneeze'],[83,'翻卷','Roll'],[104,'弹回','Rebound'],[160,'复原','Rest']]},
  {id:'doze',name:['打盹','Doze'],cover:95,flow:[[12,0],[39,.104],[49,.098],[85,.137],[139,.165],[170,.055],[188,-.015],[207,0]],
    rise:[[10,0],[36,-11],[48,-6],[77,-36],[96,-38],[125,-34],[143,-37],[162,8],[182,-3],[211,0]],
    curl:[[10,0],[41,.32],[84,-.36],[133,-.22],[158,.59],[181,-.12],[209,0]],
    stretch:[[20,0],[47,3],[81,16],[142,14],[161,-5],[181,3],[208,0]],
    push:[[22,0],[39,-6],[54,-1],[83,-10],[141,-8],[157,4],[200,0]],
    cues:[[0,'松开','Rest'],[36,'点头','Nod'],[48,'惊醒','Stir'],[96,'趴下','Sleep'],[125,'轻呼吸','Breathe'],[162,'醒来','Wake'],[219,'复原','Rest']]},
  {id:'wind',name:['风吹散','Unspool'],cover:94,flow:[[10,0],[33,-.073],[61,.012],[81,.04],[109,-.042],[133,.023],[154,.091],[189,0]],
    rise:[[14,0],[36,11],[60,-6],[120,-8],[145,12],[162,-4],[190,0]],
    curl:[[16,0],[35,.56],[73,-.34],[129,-.33],[152,.37],[185,0]],
    push:[[10,0],[34,-12],[65,9],[119,6],[144,-11],[165,4],[191,0]],
    cues:[[0,'松开','Rest'],[34,'迎风','Lean'],[61,'解开','Unwind'],[94,'波浪','Wave'],[124,'卷入','Gather'],[149,'成团','Reform'],[203,'复原','Rest']]},
  {id:'peek',name:['探头','Peek'],cover:102,flow:[[11,0],[34,-.02],[62,-.19],[74,-.177],[104,.136],[119,.154],[148,.043],[169,-.052],[205,0]],
    rise:[[10,0],[24,-9],[42,5],[64,0],[89,13],[112,12],[128,-4],[150,0],[166,-6],[182,3],[203,0]],
    curl:[[10,0],[28,.65],[54,-.22],[82,.33],[119,-.4],[141,.24],[167,.49],[200,0]],
    push:[[14,0],[41,-3],[61,-14],[88,-6],[105,9],[121,13],[145,0],[182,2],[205,0]],
    look:[[28,0],[45,0],[53,-15],[76,-14],[90,4],[111,12],[133,-3],[145,0]],
    cues:[[0,'松开','Rest'],[24,'挤压','Press'],[42,'睁眼','Wake'],[61,'左看','Left'],[102,'抬眼','Look up'],[135,'眨眼','Blink'],[169,'缩回','Duck'],[214,'复原','Rest']]},
];
// The body stays put. The roots, crests and two loops feed around it
// on a soft oval; loft and pressure belong to the side being visited.
const tau=2*Math.PI;
const slots=[0,.167,.286,.39,.47,.58,.701,.814,.918,1];
function rollCloud(phase:number,top:number,lean:number,wide:number,big:number,small:number,peek:boolean) {
  const rx=80+wide*.81,ry=30+top*.27;
  const roots=slots.map((slot,i)=>{
    const u=slot+phase-.348+.013*Math.sin((slot*2+phase)*tau);
    // Spread out the roots on the narrow turns. A uniform angle bunches
    // the tufts together at the two sides and stretches the belly flat.
    const a=u*tau+.2*Math.sin(2*u*tau)+.048*Math.sin(4*u*tau);
    const cs=Math.cos(a),sn=Math.sin(a),up=(1-sn)*.5;
    const x=134+rx*cs+lean*(.4+.6*up),y=140+sn*ry-top*.39;
    const heading=Math.atan2(.68*cs,-sn),tx=Math.cos(heading),ty=Math.sin(heading);
    const loop=i===1||i===8;
    const depth=loop?1+10*cs**6:0;
    const pt=(along:number,out:number):XY=>[x+tx*along+ty*(out-depth),y+ty*along-tx*(out-depth)];
    const twist=i===1?big:i===8?small:0;
    const clearance=peek ? .82-.38*ramp(.16,.8,sn) : 1;
    const size=(i===1?1:.73)*(1+.26*twist)*(.41+.42*up+.24*sn*sn)*clearance;
    const gap=4+1.6*Math.sin(phase*tau*3);
    const inset=loop?size*9:i===0||i===9?-gap:0;
    return {entry:pt(inset,0),exit:pt(-inset,0),loop,pt,size,depth};
  });
  const points:XY[]=[roots[0].exit];
  for(let i=1;i<roots.length;i++) {
    const a=roots[i-1],b=roots[i];
    const [x,y]=a.exit,[u,v]=b.entry;
    const dx=u-x,dy=v-y,length=Math.hypot(dx,dy);
    const crown=1-ramp(96,158,(v+y)/2);
    const puff=.86+.17*Math.cos(i*4+phase*tau)+.29*crown;
    const loft=(11+length*.22)*puff*(1+top*.009);
    const nx=loft*dy/length,ny=-loft*dx/length;
    // Both handles at the base of each loop share its tangent, including
    // on the compressed sides where a vertical handle would form a spike.
    const h1=(loft+a.depth)*1.2,h2=(loft+b.depth)*1.2;
    const out:XY=a.loop?a.pt(-9*a.size+h1*10/32,h1):[x+dx*.19+nx,y+dy*.19+ny];
    const into:XY=b.loop?b.pt(9*b.size-h2*8/31,h2):[u-dx*.19+nx,v-dy*.19+ny];
    points.push(out,into,b.entry);
    if(b.loop) points.push(b.pt(17*b.size,-31*b.size),b.pt(-19*b.size,-32*b.size),b.exit);
  }
  return points;
}

// As the tips unwind they expose just the four lower scallops. Those
// scallops become the wave. Never cross the crown through the belly.
const bellyStart=4,bellyEnd=8;
const gust=(f:number)=>ramp(52,83,f)*(1-ramp(108,143,f));
function unspool(points:XY[],f:number,power:number) {
  const wave=gust(f);
  const head=channel(f,[32,0],[48,.21],[61,.68],[78,1],[112,1],[130,.34],[153,0]);
  const tail=channel(f,[40,0],[56,.52],[71,1],[108,1],[120,.73],[143,0]);
  const curves=chain(points);
  const front=curves.slice(0,bellyStart).map(measure),back=curves.slice(bellyEnd).map(measure);
  const length=(parts:typeof front)=>parts.reduce((n,c)=>n+c.length,0);
  const middle=curves.slice(bellyStart,bellyEnd).flatMap(c=>split(c,.5)).map((c,i)=>{
    const coords=c.map(([x,y],k):XY=>{
      const j=i+Math.round(k/3),offset=(k-3*Math.round(k/3))/24;
      const phase=j*Math.PI/2+(f-78)*.112;
      const targetX=244-220*(j/8+offset),targetY=134+17*power*(Math.sin(phase)+offset*4*Math.PI*Math.cos(phase));
      return [x+wave*(targetX-x),y+wave*(targetY-y)];
    });
    return measure(coords as typeof c);
  });
  // Keep the two cut pieces attached to the moving ends of the wave.
  function shift(parts:typeof front,from:XY,to:XY) {
    return parts.map(p=>({...p,curve:p.curve.map(([x,y])=>[x+to[0]-from[0],y+to[1]-from[1]]) as typeof p.curve}));
  }
  const path=[...shift(front,points[bellyStart*3],middle[0].curve[0]),...middle,
    ...shift(back,points[bellyEnd*3],middle.at(-1)!.curve[3])];
  return trim(path,head*length(front),length(front)+length(middle)+(1-tail)*length(back));
}

export function woolClips(zh:boolean) {
  return acts.map(({id,name,cover,flow,rise,curl,push=still,stretch=still,look,cues})=>{
    const end=cues.at(-1)![0];
    function pose(f:number,amount:number) {
      const power=1+amount*.0035;
      const phase=channel(f,...flow);
      const top=channel(f,...rise)*power,lean=channel(f,...push),wide=channel(f,...stretch);
      const small=channel(f-6,...curl)*power,big=channel(f,...curl)*power;
      const rolling=ramp(6,31,f)*(1-ramp(end-36,end-6,f));
      const ring=rollCloud(phase,top,lean,wide,big,small,id==='peek');
      const points=fleece.map(([x,y],i):XY=>[x+(ring[i][0]-x)*rolling,y+(ring[i][1]-y)*rolling]);
      return {points,small,big,top};
    }
    function gaze(f:number,i:number) {
      const t=f-i*2;
      const open=channel(t,[24,0],[35,1.14],[46,1],[130,1],[135,.08],[143,1],[157,1],[169,0]);
      const x=123+(i?9:-9)+channel(f,...(look??still));
      const y=147+channel(f,[25,5],[37,-3],[52,0],[76,0],[90,-9],[114,-8],[136,1],[153,0],[171,6]);
      return {x,y,open};
    }
    function draw(f:number,amount:number) {
      const {points}=pose(f,amount);
      const path=id==='wind' && f>32 && f<153?unspool(points,f,1+amount*.0035):stroke(points);
      const ink=[pen('fleece',path,2.85)];
      if(look) for(const i of [0,1]) {
        const {x,y,open}=gaze(f,i);
        if(open>.001) ink.push(pen(i?'eye-right':'eye-left','M0 -3.4 L0 3.4',4.1,place(x,y,5,Math.min(1,open*5),open)));
      }
      return ink;
    }
    const tracks:Lane[]=[[['起伏','Lift'],(f,a)=>pose(f,a).top,rise],[['大卷','Large curl'],(f,a)=>pose(f,a).big,curl],
      [['小卷','Small curl'],(f,a)=>pose(f,a).small],];
    if(push!==still) tracks.push([['侧倾','Lean'],push]);
    if(stretch!==still) tracks.push([['展宽','Spread'],stretch]);
    tracks.unshift([['翻滚','Roll'],flow]);
    if(id==='wind') tracks.unshift([['解卷','Unroll'],gust]);
    const parts:Parameters<typeof gesture>[7]={fleece:[['羊毛','Wool'],...tracks]};
    if(look) for(const i of [0,1]) parts[i?'eye-right':'eye-left']=[i?['右眼','Right']:['左眼','Left'],
      [['开合','Lid'],f=>gaze(f,i).open],[['视线','Gaze'],look],[['高度','Lift'],f=>-gaze(f,i).y]];
    return gesture(zh,id,name,cover,cues,['蓬松幅度','Loft'],draw,parts);
  });
}
