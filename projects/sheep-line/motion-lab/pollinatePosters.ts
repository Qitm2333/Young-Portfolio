import { measure, split, type Cubic, type Ink } from '../playground/lineFlow';
import type { XY } from '../playground/idleShape';
import { channel } from './channel';
import { doubleLeaf, leafEnd, leafFold, leafIn, leafRelease, leafTracks, leafTuck, pCatch, posterEye } from './doubleLeaf';
import { posterLetters } from './posterLetters';
import { glyphs } from './pollinate';
import type { BreakdownStudy, Take, TimingTrack } from './studies';

// Twelve independent pen routes in the supplied contact sheet's reading order.
// The drawing area is 200 × 320. A row is two handles and the next anchor.
// Beats are travel fractions, not curve indices: linger at turns, race the straights.
type Span=[number,number,number,number,number,number];
type Plate={cn:string;en:string;dot:XY;beats:[number,number,number];spans:Span[]};
const plates:Plate[]=[
  {cn:'双叶',en:'Leaves',dot:[137,189],beats:[.18,.4,.61],spans:[
    [90,111,181,26,158,24],[137,22,86,100,130,94],[167,89,205,43,155,64],
    [103,86,15,163,15,232],[15,301,106,307,127,225]]},
  {cn:'涡流',en:'Eddy',dot:[94,59],beats:[.29,.51,.74],spans:[
    [58,74,32,49,25,80],[16,120,-8,240,49,244],[90,247,72,164,63,188],
    [53,215,130,259,117,182],[105,109,43,85,67,151],[88,209,185,268,183,188],[182,147,144,104,111,74]]},
  {cn:'折返',en:'Hook',dot:[77,151],beats:[.19,.38,.72],spans:[
    [80,106,156,98,171,57],[182,22,131,27,117,88],[103,149,155,145,146,119],
    [135,86,35,92,16,185],[-8,300,99,320,107,230],[109,208,101,186,91,171]]},
  {cn:'跳步',en:'Skip',dot:[145,208],beats:[.25,.45,.73],spans:[
    [68,166,196,162,187,135],[175,99,49,180,24,231],[6,268,95,216,101,196],
    [107,176,47,214,23,257],[8,284,10,297,29,297],[65,298,109,253,128,233]]},
  {cn:'三叠',en:'Trefoil',dot:[143,205],beats:[.2,.52,.76],spans:[
    [77,141,204,158,183,106],[165,57,22,86,36,156],[45,204,140,210,136,176],
    [132,137,13,151,12,226],[11,306,100,310,137,224]]},
  {cn:'长环',en:'Orbit',dot:[171,159],beats:[.21,.56,.82],spans:[
    [88,100,188,52,157,32],[125,11,27,124,23,206],[19,315,146,216,143,122],
    [141,55,51,173,58,231],[63,273,92,270,115,246]]},
  {cn:'花结',en:'Rosette',dot:[105,197],beats:[.24,.48,.69],spans:[
    [71,91,87,68,78,63],[68,57,62,94,98,85],[124,78,104,40,95,55],
    [78,82,163,85,180,44],[198,1,115,20,115,112],[115,191,205,177,178,138],
    [148,94,33,121,33,203],[33,245,67,210,39,215],[0,222,4,296,62,287],[92,282,102,249,105,222]]},
  {cn:'横掠',en:'Skim',dot:[136,184],beats:[.14,.34,.65],spans:[
    [96,125,164,15,132,28],[100,41,49,164,15,167],[0,168,16,144,99,159],
    [207,179,205,80,147,87],[81,94,26,184,28,252],[30,319,119,298,132,219]]},
  {cn:'弹簧',en:'Spring',dot:[151,98],beats:[.31,.53,.71],spans:[
    [58,74,32,49,25,80],[15,125,0,209,61,207],[102,205,122,102,79,122],
    [43,139,51,251,102,219],[135,198,129,100,94,142],[46,201,113,286,153,235],[170,213,169,174,165,151]]},
  {cn:'回声',en:'Echo',dot:[155,64],beats:[.22,.52,.78],spans:[
    [77,105,161,63,146,26],[127,-20,40,80,21,226],[6,339,128,284,145,174],
    [156,102,109,83,96,129],[74,207,152,272,176,190],[187,152,178,114,166,86]]},
  {cn:'水滴',en:'Drop',dot:[170,137],beats:[.2,.43,.68],spans:[
    [87,114,164,63,139,44],[118,29,87,104,127,115],[163,125,211,69,148,80],
    [96,89,8,169,34,222],[58,274,142,245,161,160]]},
  {cn:'双轨',en:'Double orbit',dot:[112,222],beats:[.26,.55,.8],spans:[
    [85,123,202,86,174,42],[144,-5,18,85,33,176],[45,252,191,197,176,101],
    [165,34,46,98,17,209],[-7,298,67,316,102,241]]},
];

export const posterPeriod=218;
export const posterHold=132;
// Only the first print pauses on the shared o and has a longer follow-through.
export const leafLead=18;
const extra=leafLead+leafEnd-posterPeriod;
export const posterStill=(i:number)=>posterHold+(i===0?leafLead:0);
export const reelStart=(i:number)=>i*posterPeriod+(i===0?0:extra);
export const reelPeriod=reelStart(plates.length);
export function reelFrame(frame:number) {
  const f=frame%reelPeriod;
  const index=Math.floor(Math.max(0,f-extra)/posterPeriod);
  return {index,frame:f-reelStart(index)};
}
const stagger=8,hold=36;
export const sheetPeriod=posterPeriod+(plates.length-1)*stagger+hold;
// Start and end on the complete sheet. Each print passes the shared root
// once, then waits at its finished pose for the rest of the wave.
export function sheetFrame(frame:number,index:number) {
  const period=index===0?leafEnd:posterPeriod;
  const f=Math.max(0,Math.min(period,frame-hold/2-index*stagger));
  // The sheet already holds the finished layout. Skip only the solo count-in.
  return (posterHold+f)%period+(index===0?leafLead:0);
}
const field='translate(134 134) scale(0.8375) translate(-100 -160)';
// The last stroke of the o is also the root of the flourish. All twelve
// pieces meet here, with no crossfade or swap of paths while visible.
const {root,d:eye}=posterEye;
type Key=[number,number];
const tension:Key[]=[[0,0],[20,-.35],[65,-.78],[78,-1],[90,.45],[102,-.16],[119,0],[140,0],[153,.32],[171,-1],[201,-.44],[posterPeriod,0]];
const catchFrame=160;
// Price a tight turn in addition to the distance travelled. This table is
// built once in *space*, not in frames. Reading it in either direction gives
// the pen a little time to turn around instead of skipping over small loops.
function turnMap(arcs:ReturnType<typeof measure>[],length:number) {
  const count=Math.ceil(length/2),step=length/count;
  let at=0,index=0;
  const points=Array.from({length:count+1},(_,i)=>{
    while(index<arcs.length-1 && i*step>at+arcs[index].length) at+=arcs[index++].length;
    const arc=arcs[index];
    return split(arc.curve,arc.parameter(i*step-at))[0][3];
  });
  const cost=Array<number>(count).fill(step);
  for(let i=1;i<count;i++) {
    const [x,y]=points[i], [a,b]=points[i-1], [c,d]=points[i+1];
    const turn=Math.atan2(Math.abs((x-a)*(d-y)-(y-b)*(c-x)),(x-a)*(c-x)+(y-b)*(d-y));
    // Ease into and out of the corner over the width of a stroke.
    for(let j=-3;j<=2;j++) if(i+j>=0 && i+j<count) cost[i+j]+=turn*(3.5-Math.abs(j+.5))*.6;
  }
  for(let i=1;i<count;i++) cost[i]+=cost[i-1];
  return (u:number)=>{
    if(u<=0 || u>=1) return u;
    const target=u*cost[count-1];
    const i=cost.findIndex(v=>v>=target),before=i?cost[i-1]:0;
    return (i+(target-before)/(cost[i]-before))/count;
  };
}
function route({spans,beats,dot}:Plate) {
  let from=root;
  const arcs=spans.map(([ax,ay,bx,by,x,y])=>{
    const curve:Cubic=[from,[ax,ay],[bx,by],[x,y]];
    from=curve[3];
    return measure(curve);
  });
  const length=arcs.reduce((v,c)=>v+c.length,0);
  const distanceAt=turnMap(arcs,length);
  let at=0;
  const knots=arcs.map(({curve,length:span})=>{
    const u=at/length;
    at+=span;
    return {curve,u,v:at/length};
  });
  const travel:Key[]=[[0,0],[7,.016],[23,beats[0]],[44,beats[1]],[61,beats[2]],
    [78,.965],[84,1],[157,1],[171,.86],[198,.27],[213,.024],[posterPeriod,0]];
  const [ex,ey]=from;
  const dx=dot[0]-ex,dy=dot[1]-ey;
  function stroke(f:number,amount=0) {
    const progress=distanceAt(channel(f,...travel));
    const strength=1+amount*.008;
    // Transform incoming and outgoing handles with their own anchor, not
    // independently. A travelling tug can bend a loop without kinking it.
    function deform(u:number) {
      const lag=9*(1-u),spring=strength*channel(f-lag,...tension);
      const flex=Math.sin(Math.PI*u)*spring;
      // A pressure wave trails the point on the outward pass. The returning
      // line peels away from the paper on the other side of the same route.
      const wake=strength*Math.sin(Math.PI*u)*Math.exp(-((u-progress+.105)**2)/.024)*
        channel(f,[0,0],[12,1],[74,1],[90,0],[155,0],[177,-1],[208,-1],[posterPeriod,0]);
      const sx=1+.053*flex,sy=1-.035*flex;
      return ([x,y]:XY):XY=>[100+(x-100)*sx+5*flex-6*wake+dx*u*u*spring*.21,
        160+(y-160)*sy+7*flex+10*wake+dy*u*u*spring*.21];
    }
    // Locate the active span on the designed route before deforming it.
    // Otherwise stretching a later loop moves the braking point off a turn.
    let d=eye,tip=root;
    for(const {curve:[a,b,c,end],u,v} of knots) {
      if(progress<=u) break;
      const start=deform(u),finish=deform(v);
      let curve:Cubic=[start(a),start(b),finish(c),finish(end)];
      if(progress<v) {
        const seg=measure(curve);
        curve=split(curve,seg.parameter(seg.length*(progress-u)/(v-u)))[0];
      }
      d+=` C${curve[1].join(' ')} ${curve[2].join(' ')} ${curve[3].join(' ')}`;
      tip=curve[3];
    }
    return {tip,d};
  }

  return {stroke,travel,progress:(f:number)=>distanceAt(channel(f,...travel))};
}

function dotMotion({dot,spans}:Plate,stroke:ReturnType<typeof route>['stroke'],leaf:boolean) {
  const release=leaf?leafRelease:80;
  const end=spans.at(-1)!;
  const gap=Math.hypot(dot[0]-end[4],dot[1]-end[5]);
  // The dot peels off while the stroke is still moving. Freeze the two
  // contacts, not the flight: each has the live nib's position and velocity.
  function contact(f:number,amount:number) {
    const p=stroke(f,amount).tip;
    const a=stroke(f-.01,amount).tip,b=stroke(f+.01,amount).tip;
    const v:XY=[(b[0]-a[0])*50,(b[1]-a[1])*50];
    return {p,v};
  }
  const start=contact(release,0);
  const distance=Math.hypot(dot[0]-start.p[0],dot[1]-start.p[1]);
  const air=leaf?10:Math.max(8,Math.min(22,Math.round(1.6*distance/Math.hypot(...start.v))));
  const apex=release+air,impact=apex+(leaf?10:6),land=leaf?impact+9:impact;
  const fall=catchFrame-Math.round(5+gap/8);
  // On the double leaf the nib recoils first. The dot clears its resting
  // height, drops slightly below it, then makes one smaller recovery.
  const rise=leaf?gap*.38:Math.min(5,gap*.12);
  const settle:Key[]=[[apex,dot[1]-rise]];
  // A single descent avoids a second acceleration just before the low point.
  // Recover most of the offset early, leaving a longer tail to settle.
  if(leaf) settle.push([impact,dot[1]+rise*.30],[impact+4,dot[1]+rise*.12]);
  settle.push([land,dot[1]]);
  // The poster uses a flat nib. Fade the footprint to zero at contact so
  // the square cannot protrude a couple of pixels before it separates.
  const contactSize=leaf?0:.5;
  const size:Key[]=[[release,contactSize],[release+(leaf?1.5:3),1],[catchFrame-3,1],[catchFrame,contactSize]];
  function flight(amount:number) {
    const out=contact(release,amount),back=contact(catchFrame,amount);
    return (f:number):XY=>{
      const axis=(i:0|1)=>{
        const top=dot[i]-(i===1?rise:0);
        if(f<apex) {
          const t=(f-release)/air,u=1-t;
          return out.p[i]+(top-out.p[i])*t*t*(3-2*t)+air*out.v[i]*t*u*u;
        }
        if(f<land) return i===1?channel(f,...settle):channel(f,[apex,top],[land,dot[i]]);
        if(f<=fall) return dot[i];
        const span=catchFrame-fall,t=(f-fall)/span;
        return dot[i]+(back.p[i]-dot[i])*t*t*(3-2*t)-span*back.v[i]*t*t*(1-t);
      };
      return [axis(0),axis(1)];
    };
  }
  const original=flight(0);
  let lastAmount=0,preview=original;
  function dotAt(frame:number,amount=0) {
    const f=Math.max(release,Math.min(catchFrame,frame));
    if(!amount) return original(f);
    if(lastAmount!==amount) {preview=flight(amount);lastAmount=amount;}
    return preview(f);
  }
  return {dotAt,size,release,apex,impact,land,fall};
}

function take(plate:Plate,index:number,zh:boolean):Take {
  const leaf=index===0;
  const lead=leaf?leafLead:0;
  const local=(frame:number)=>Math.max(0,frame-lead);
  const at=(f:number)=>f+lead;
  function shift(track:TimingTrack):TimingTrack {
    if(!lead) return track;
    const {frames,range,value}=track;
    return {...track,frames:frames.map(at),range:range && [at(range[0]),at(range[1])],
      value:(frame,amount)=>value(local(frame),amount)};
  }
  const letters=posterLetters(field,zh,leaf,catchFrame);
  const {stroke,travel,progress}=leaf?doubleLeaf(plate.spans):route(plate);
  const {dotAt,size,release,apex,impact,land,fall}=dotMotion(plate,stroke,leaf);
  const label=(cn:string,en:string)=>zh?cn:en;
  function draw(frame:number,amount=0):Ink[] {
    const f=local(frame);
    const ink:Ink[]=[{id:'ribbon',d:stroke(f,amount).d,stroke:6.3,transform:field},...letters.draw(f)];
    if(f>=release && f<=catchFrame) {
      const [x,y]=dotAt(f,amount);
      ink.push({id:'dot',d:glyphs.dot,transform:`${field} translate(${x} ${y}) scale(${2.14*channel(f,...size)})`});
    }
    return ink;
  }
  const pen:TimingTrack={title:label('运笔','Pen travel'),part:'ribbon',frames:travel.map(([f])=>f),
    value:progress};
  const spring:TimingTrack={title:label('牵引','Tension'),part:'ribbon',frames:tension.map(([f])=>f),
    value:(f,a=0)=>channel(f,...tension)*(1+.008*a)};
  const line=leaf?leafTracks(zh):{all:[spring],overview:[spring]};
  const position=(title:string,i:0|1):TimingTrack=>({title,part:'dot',frames:[],computed:true,range:[release,catchFrame],
    value:(f,a)=>dotAt(f,a)[i]*(i===1?-1:1)});
  const height=position(label('点 · 高度','Dot · Height'),1);
  const scale:TimingTrack={title:label('点 · 大小','Dot · Size'),part:'dot',frames:size.map(([f])=>f),value:f=>channel(f,...size)};
  const partTiming:NonNullable<Take['partTiming']>={
    ...letters.parts,
    ribbon:{title:label('线条','Ribbon'),tracks:[pen,...line.all]},
    dot:{title:label('i 的点','Dot'),tracks:[position('X',0),height,scale]},
  };
  const marks:[number,string,string][]=leaf?[
    [0,'起笔','Root'],[4,'蓄力','Wind'],[11,'放线','Uncoil'],[18,'初挑','First tip'],[32,'折腕','Elbow'],[46,'留锋','Second tip'],
    [61,'下甩','Throw'],[73,'掠弯','Fast turn'],[release,'离笔','Release'],[87,'内扣','Curl'],
    [apex,'点跃','Leap'],[impact,'回弹','Rebound'],[land,'落点','Land'],[release+34,'归字','Type settles'],
    [posterHold,'成形','Poster'],[fall,'回落','Fall'],[catchFrame,'接点','Catch'],[catchFrame+8,'勾字','Hook n'],[175,'提弧','Lift'],
    [leafFold,'收叶','Fold'],[leafIn,'入圈','Reel in'],[leafTuck,'收紧','Tuck'],[pCatch,'P 接力','P follows'],[leafEnd,'归位','Root'],
  ]:[[0,'起笔','Root'],[23,'探出','Reach'],[61,'绕行','Turn'],[release,'离笔','Release'],
    [apex,'点跃','Leap'],[land,'落点','Land'],[posterHold,'成形','Poster'],[fall,'回落','Fall'],[catchFrame,'接点','Catch'],
    [198,'回抽','Reel'],[posterPeriod,'归位','Root']];
  const timing=[pen,...line.overview,...letters.overview,height,scale].map(shift);
  for(const part of Object.values(partTiming)) part.tracks=part.tracks.map(shift);
  const poses=marks.map(([f,cn,en])=>({frame:at(f),title:label(cn,en)}));
  if(lead) poses.unshift({frame:0,title:label('静置','Hold')});
  const id=String(index+1).padStart(2,'0');
  return {id,title:`${id} · ${label(plate.cn,plate.en)}`,group:'original',duration:at(leaf?leafEnd:posterPeriod),draw,
    poses,timing,partTiming,
    variation:{label:leaf?label('下甩牵引','Downstroke pull'):label('线的弹性','Elasticity'),draw}};
}
export function posterStudy(zh:boolean):BreakdownStudy {
  return {id:'pollinate',version:'posters',title:zh?'十二式':'Twelve forms',clips:plates.map((p,i)=>take(p,i,zh)),
    isolate:{id:'ribbon',label:zh?'只看线':'Line only'},headings:{original:zh?'海报延展':'Posters'}};
}
