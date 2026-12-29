import { measure, ramp, trim, type Ink } from '../playground/lineFlow';
import { PREVIEW_FPS } from '../playground/animation';
import { channel } from './channel';
import type { Take, TimingTrack } from './studies';

// Two takes of the supplied Pollinate film. Coordinates are local to the
// mark (the central 300 × 140 of a 360 × 450 frame). Times below are 30 Hz.
const field=`translate(134 134) scale(${268/360}) translate(-150 -70)`;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const blend=(a:number[],b:number[],t:number)=>a.map((v,i)=>mix(v,b[i],t));

// Each inner station has a shared horizontal tangent with signed lengths.
// The two sides of a loop can pass through zero into a wave without
// exchanging anchors. The last valley turns up into the stem of the i.
// [start, first handle], 7 × [x,y,in,out], [last handle, end].
const flourishA=[62,60, 47,75,
  81,101,28,40, 102,43,-18,-16, 121,74.5,35,43,
  150,25,-20,-32, 164,108,52,45, 190,45,-19,-19,
  203,83,23,13, 225,78,236,65];
const flourishB=[54,80, 56,91,
  82,99,15,31, 104,63,-14,-9, 112,79.5,18,31,
  145,35.5,-15,-16, 161,95,43,31, 188,49,-17,-10,
  201,100,34,9, 220,96,224,94];
// Tension first tightens the loops, then opens their crossings.
const tightA=[31,75,49,72,
  74,81,13,33, 97,59,-7,-7, 119,73,28,30,
  146,48,-9,-18, 170,85,36,22, 196,58,-9,-9,
  219,76,25,8, 233,76,247,70];
const tightB=[39,81,63,80,
  88,92,18,22, 101,63,-7,-7, 124,83,22,31,
  146,45,-4,-13, 162,92,24,29, 191,56,-6,-10,
  214,96,30,4, 218,96,222,95];
const waveA=[25,70,46,69,
  65,73,13,13, 90,67,8,8, 114,72,10,9,
  142,66,11,11, 176,73,13,15, 217,68,12,17,
  248,72,12,8, 259,71,266,70];
const waveB=[38,81,76,80,
  84,88,8,13, 107,73,11,9, 127,82,10,10,
  144,60,11,14, 173,93,15,11, 196,64,10,10,
  229,92,22,12, 254,85,263,81];
const curl=[92,74,85,79,
  97,92.5,12,13.5, 101.7,74.5,-6,-6, 107,83,13,17,
  113,47.7,-9,-11, 123,81,18,17, 135.5,54,-10.5,-10,
  136,86.5,17,8, 147.8,81,147.8,70];
const recoil=[58,73,78,72,
  87,89,9,13, 98,74,1,1, 108,79,4,11,
  121,55,2,2, 139,81,16,12, 159,59,1,1,
  174,83,17,9, 191,77,199,70];
// B catches the centre loop before the two outside loops close.
const recoilB=[51,76,76,76,
  86,90,9,11, 97,76,2,9, 112,81,11,18,
  121,55,-8,-12, 140,80,18,11, 160,60,1,1,
  180,86,21,9, 199,79,210,75];
const bounce=[70,71,68,88,
  84,93,11,19, 90,72.5,-8,-11, 106,85,16,24,
  112,47.7,-15,-19, 127,83,21,23, 142,52,-14,-15,
  151,86,22,12, 168,82,176,74];
function straight(left:number,right:number,y:number) {
  const step=(right-left)/8;
  const row=[left,y,left+step/3,y];
  for(let i=1;i<8;i++) row.push(left+i*step,y,step/3,step/3);
  return [...row,right-step/3,y,right,y];
}
// As a loop unwinds one handle can reach zero slightly before its mate.
// Shorten both continuously there, without flipping just one tangent.
function handle(a:number,b:number) {
  return a*b<=0?0:Math.sign(a)*Math.min(Math.abs(a),5*Math.abs(b));
}
function pen(shape:number[]) {
  const path=[];
  for(let i=0;i<32;i+=4) {
    const [x,y,a,b,u,v,c,d]=shape.slice(i,i+8);
    const out=handle(b,a), into=handle(c,d);
    path.push(measure([[x,y],i?[x+out,y]:[a,b],i===28?[u,v]:[u-into,v],i===28?[c,d]:[u,v]]));
  }
  // Interpolate arc distances rather than station indices: unequal spans
  // must not change the nib speed at every crest.
  const distance=(s:number)=>path.reduce((sum,p,i)=>sum+p.length*Math.min(1,Math.max(0,s-i)),0);
  const travel=(t:number,...keys:[number,number][])=>channel(t,...keys.map(([f,s]):[number,number]=>[f,distance(s)]));
  return {path,travel,length:distance(8)};
}
// The already drawn valleys bow under the nib and then lift back up.
function opening(t:number,b:boolean) {
  const shape=(b?flourishB:flourishA).slice();
  const dip=channel(t,[2,0],[b?5.5:7,2.4],[b?9:12,0]);
  shape[5]+=dip;
  shape[3]+=dip;
  if(!b) {
    shape[21]+=channel(t,[32,0],[35,2.8],[41,0]);
    shape[20]+=channel(t,[32,0],[35,3.5],[41,0]);
  }
  return pen(shape);
}
const tautA=straight(2,290,70), tautB=straight(8,292,81);
const written=pen(curl);
// The inspector reads these same inputs, not a second timeline made from poses.
type Key=[number,number];
const springKeys:Key[]=[[3,0],[5,-.2],[7,0],[8,.3],[9,.83],[10.5,1],
        [12,.87],[13,.3],[14,.05],[16,-.07],[20.5,.14],[26,0]];
const dotKeys:Key[]=[[-1,70],[0,66.8],[1,63.7],[3,61],[7,59.25],[11,59.25],
      [16,60.3],[19,62.1],[21,66],[23,66.8],[29,64.3],[35,64.5]];
const eraseKeys:Key[]=[[0,0],[6,.34],[10,.91],[13,1.73],[16,2.86],
      [18,3.64],[20,4.7],[22,6.37],[23,7],[25.6,8]];
const tuckKeys:Key[]=[[0,0],[1,.97],[2,1]];
const tipKeys:Key[]=[[0,0],[1,0],[2,1],[3,.62],[6,0]];
const takeA={
  tighten:3, dotExit:166,
  width:[[2,8.3],[5,6.5],[7,5],[9,3.95]] as Key[],
  curl:[[0,0],[1,.025],[2,.77],[3.25,1]] as Key[],
  pull:55, release:68, erase:141, lift:97,
  write:[[1.5,0],[3,.16],[4,.38],[6,1.38],[8,1.73],[12,1.95],[14,2.14],[16,2.87],[17,3.17],[20,3.56],
        [22,3.7],[27,3.87],[31,4.13],[33,4.41],[34,4.88],[35,5.3],[38,5.69],[43,5.99],[47,6.12],[52,6.43],[55,7.08]] as Key[],
  extend:[[4,0],[5,.33],[7,.58],[11,.85],[12,.9],[13,1]] as Key[],
};
const takeB={
  tighten:1, dotExit:179,
  width:[[2,12],[4,9.7],[6,6],[8,3.95]] as Key[],
  curl:[[0,0],[1,.025],[2,.65],[3.25,1]] as Key[],
  pull:54, release:67, erase:154, lift:101,
  write:[[1.5,0],[2,.18],[3,.43],[5,1.55],[6,1.8],[7,1.92],[10,2.13],[12,2.46],[15,3.4],[18,3.75],
      [24,4],[30,4.24],[33,4.56],[35,5.12],[39,5.58],[45,5.87],[49,6],[52,6.27],[54,6.73]] as Key[],
  extend:[[2,0],[3,.28],[5,.64],[8,.89],[12,1]] as Key[],
};
function ribbon(t:number,b:boolean,amount:number):Ink[] {
  const cues=b?takeB:takeA;
  const {pull,release,erase}=cues;
  if(t<=1.5 || t>=erase+25.6) return [];
  let d:string;
  if(t<=pull) {
    const {path,travel}=opening(t,b);
    // The pen darts through a crossing, then lingers on each high turn.
    const end=travel(t,...cues.write);
    d=trim(path,0,end);
  } else if(t<=release) {
    const dt=t-pull;
    const tighten=cues.tighten, unwind=tighten+1;
    // First the far end flicks right. Only then is the starting end yanked
    // left. A's centre loop stays high while the outer turns are shrinking.
    const tight=blend(b?flourishB:flourishA,b?tightB:tightA,ramp(0,tighten,dt));
    if(!b) {
      const lag=ramp(0,3,dt)-ramp(1.5,3,dt);
      tight[0]+=lag*19; tight[2]-=lag*11; tight[3]+=lag*6;
      tight[17]-=lag*12; tight[21]+=lag*11;
      tight[25]-=lag*12; tight[35]+=lag*7;
    }
    const wave=blend(tight,b?waveB:waveA,ramp(tighten,unwind,dt));
    const extend=channel(dt,...cues.extend);
    const flat=b?straight(mix(33,8,extend),mix(265,292,extend),81):straight(mix(20,2,extend),mix(263,290,extend),70);
    const {path,travel}=pen(blend(wave,flat,ramp(unwind,unwind+1,dt)));
    d=trim(path,0,travel(dt,[0,b?6.73:7.08],[1,8]));
  } else {
    const age=t-release;
    let mark=written;
    if(age<26) {
      // Both takes share the spring after touchdown, not the time of
      // touchdown. Pinch, overshoot, recover and give one smaller kick.
      const spring=channel(age,...springKeys);
      const gathered=blend(curl,bounce,spring*(1+amount*.007));
      const tuck=blend(b?tautB:tautA,b?recoilB:recoil,channel(age,...tuckKeys));
      const shape=blend(tuck,gathered,channel(age,...cues.curl));
      // On the catch the tail lifts before it becomes the upright of the i.
      const catchUp=channel(age,...tipKeys);
      shape[35]-=4*catchUp;
      shape[32]-=3*catchUp;
      if(b) {
        const drift=channel(age,[1,0],[2,-6],[3.2,0]);
        for(let i=0;i<=32;i+=4) shape[i]+=drift;
        shape[2]+=drift; shape[34]+=drift;
      }
      mark=pen(shape);
    }
    // Unwrite from the back. The first few pixels creep around the o
    // before the cut accelerates through the tall loops and up the i.
    const start=mark.travel(t-erase,...eraseKeys);
    d=trim(mark.path,start,mark.length);
  }
  const stroke=channel(t,...cues.width);
  return d?[{id:'ribbon',d,transform:field,stroke}]:[];
}

// Letter skeletons are drawn at the same nib weight as the writing. Each
// has its own pivot and trajectory; the baseline isn't a scaled text layer.
export const glyphs={
  P:'M-9 15 L-9 -13 L2 -13 C12 -13 12 1 2 1 L-9 1',
  n:'M-7 10 L-7 -10 M-7 -2 C-7 -11 7 -11 7 -3 L7 10',
  a:'M-7 -4 C-7 -11 6 -11 6 -4 L6 6 Q6 9 10 9 M6 -1 C3 1 -8 -2 -8 5 C-8 12 6 11 6 3',
  t:'M-6 -7 L6 -7 M0 -14 Q0 -7 -6 -7 M-1 -8 L-1 6 Q-1 11 6 10',
  e:'M-8 -1 L8 -1 C8 -12.5 -8 -12.5 -8 0 C-8 11.5 5.5 11.5 7.5 5',
  dot:'M-1.9 -1.9 L1.9 -1.9 L1.9 1.9 L-1.9 1.9 Z',
};
// Translation and roll do not share keys. A letter can turn in place before
// it leaves, keep turning at the apex, or counter-rotate as it lands.
type Glyph=keyof typeof glyphs;
type Letter=Exclude<Glyph,'dot'>;
type Flight={id:Letter;out:number;move:[number,number,number][];roll:[number,number][]};
const rest:Record<Letter,[number,number]>={P:[85.5,68],n:[161.5,73],a:[182,73],t:[200,71],e:[216,73]};
const first:Flight[]=[
  {id:'P',out:163,
    move:[[13,86.6,46],[18,82,45],[27,79.5,44.5],[41,78,44],[59,77,43.7],
      [60,70.5,37],[61,60,35],[64,51,33],[68,48.5,32.5],[78,51,35],[85,60,43],[89,76.5,59],[91,85,67],[94,87.5,69.4]],
    roll:[[13,21],[16,-2],[24,1],[32,0],[58,0],[61,-10],[70,3],[83,-2],[92,1]]},
  {id:'n',out:165,
    move:[[17,130,100.5],[19,125,102],[26,122,103.5],[44,119.5,104],[54,119.5,104],
      [56,121,108],[58,129,121],[62,133,130],[68,134.6,132.7],[77,136,130],[84,141,119],[88,148,103],[91,160,77],[94,162.4,71]],
    roll:[[17,-23],[23,6],[30,-6],[42,0],[54,0],[58,-7],[66,9],[75,0],[83,-7],[91,0]]},
  {id:'a',out:164,
    move:[[20,148,83],[24,149.5,88.5],[33,150,91],[35,153.5,89],[37,155,87],[47,159.5,84],[57,160,83.5],
      [58,167,66],[61,175,46],[65,179,36],[72,180.5,32],[81,181,38],[86,181.5,52],[89,182,73],[91,182,74.7]],
    roll:[[20,-17],[27,6],[34,-5],[39,4],[46,0],[54,0],[60,-23],[62,-1],[67,13],[74,6],[83,-13],[89,0]]},
  {id:'t',out:164,
    move:[[21,178.5,54],[23,191,54.5],[28,203,55],[36,210,54.3],[52,213.5,54.3],[57,213,54],
      [59,205,33.5],[62,200,21],[67,199,18],[73,199.5,21],[77,199.7,35],[80,200,71],[82.5,200,77],[90,200,70]],
    roll:[[21,-11],[27,18],[33,-10],[39,3],[47,0],[54,0],[59,7],[68,0],[76,-13],[82,7],[88,0]]},
  {id:'e',out:159,
    move:[[36,218.5,86],[42,228.5,88.5],[50,238,91],[58,242,91.5],[59,248,93],[60,266,98],[62,277,101],
      [64,279,102],[72,273,103],[77,259,102],[80,241,96],[83,216,73],[85.5,210.5,67.5],[90,216,73],[93,217,74]],
    roll:[[36,-7],[41,13],[47,-8],[52,5],[58,0],[62,-24],[66,0],[76,34],[79,34],[80,-17],[84,10],[90,0]]},
];
const second:Flight[]=[
  {id:'P',out:176,
    move:[[10,102.5,56.5],[12,96.5,55],[18,92,53.5],[30,87,52.5],[42,86.5,52],[52,86.5,52],
      [54,81,49.5],[56,60.5,39.5],[59,49,33.5],[65,43.5,30.7],[76,47,33],[83,57,42],[87,75,58],[89,85,67],[92,87.5,69.5]],
    roll:[[10,0],[12,13],[17,-3],[24,2],[37,0],[52,0],[58,-18],[65,4],[75,0],[84,1],[92,1]]},
  {id:'n',out:179,
    move:[[15,124.5,93],[17,124,99.5],[24,123.5,104.5],[43,123,107.5],[52,123,107.5],
      [54,124,111.5],[56,125,127.5],[60,125,138],[66,125.5,141],[79,128,137],[88,134,125],[94,145,105],[98,160,76],[101.5,163,70]],
    roll:[[15,-22],[21,6],[27,-6],[38,0],[52,0],[56,-8],[64,9],[74,0],[90,-18],[98,0]]},
  {id:'a',out:178,
    move:[[35,159,76],[45,159.3,74],[53,159.3,74],[55,161,66.4],[57,166,37],[61,170,17],[67,170.7,11.3],
      [78,171,14],[88,173,24],[94,176,39.5],[96,178,50],[99,182,70.5],[102.5,182.8,75.6]],
    roll:[[35,23],[40,-6],[46,4],[54,0],[59,-17],[62,-13],[68,7],[77,6],[90,0]]},
  {id:'t',out:180,
    move:[[38,196,49.5],[40,203,49.5],[49,208.3,49],[57,208.3,49],[58,210,49],[60,238,52],
      [63,255.5,54],[69,261,54.3],[77,259,55],[85,250,58],[91,232,63],[95,203,70.5],[98.5,196.7,72]],
    roll:[[38,16],[41,21],[49,-11],[56,0],[69,-15],[75,-15],[91,18],[97,0]]},
  {id:'e',out:177,
    move:[[54,239.3,115.3],[56,241,116],[59,259.5,119.5],[62,276.5,123],[68,288,126],[77,291.7,126.5],
      [84,289,124.5],[91,277,116],[95,258,102],[98,222,77.5],[101.5,210.5,69.5]],
    roll:[[54,-20],[63,-13],[69,13],[77,-1],[88,-17],[95,-24],[99,0],[102,2]]},
];
function trajectory({id,out,move,roll}:Flight) {
  const settled=move.at(-1)![0]+6;
  const axis=(i:1|2)=>[...move,[settled,...rest[id]]].map(p=>[p[0],p[i]] as [number,number]);
  return {id,out,enter:move[0][0],x:axis(1),y:axis(2),angle:roll.concat([[settled,0]])};
}
const cascade=first.map(trajectory), groups=second.map(trajectory);
function glyphScale(t:number,enter:number,out:number) {
  return ramp(enter-1,enter,t)*(1-ramp(out,out+1,t));
}
function lettering(t:number,b:boolean):Ink[] {
  const ink:Ink[]=[];
  for(const {id,out,enter,x,y,angle} of b?groups:cascade) {
    if(t<=enter-1 || t>=out+1) continue;
    const scale=glyphScale(t,enter,out);
    ink.push({id,d:glyphs[id],stroke:3.85,
      transform:`${field} translate(${channel(t,...x)} ${channel(t,...y)}) rotate(${channel(t,...angle)}) scale(${scale})`});
  }
  // The dot lifts off the pen, hangs, lands and rebounds well after the
  // letters have arrived. Both takes use this action, with different cues.
  const cues=b?takeB:takeA;
  const lift=t-cues.lift, exit=cues.dotExit;
  if(lift>-1 && t<exit+1) {
    const y=channel(lift,...dotKeys);
    const scale=glyphScale(t,cues.lift,exit);
    ink.push({id:'dot',d:glyphs.dot,transform:`${field} translate(147.8 ${y}) scale(${scale})`});
  }
  return ink;
}
function pollinate(frame:number,b:boolean,amount=0) {
  const t=frame*30/PREVIEW_FPS;
  return [...ribbon(t,b,amount),...lettering(t,b)];
}
// Show selected scalar channels, not a claim to reconstruct the entire rig.
// Pen distances depend on the *current* geometry, so evaluate travel rather
// than interpolating the Bézier segment indices. Higher on screen = smaller Y.
function timing(b:boolean,zh:boolean) {
  const c=b?takeB:takeA;
  const ratio=PREVIEW_FPS/30;
  function track(title:string,keys:Key[],offset=0,read=(t:number)=>channel(t,...keys)):TimingTrack {
    return {title,frames:keys.map(([t])=>(offset+t)*ratio),value:f=>read(f/ratio-offset)};
  }
  const height=(title:string,keys:Key[],offset=0)=>track(title,keys,offset,t=>-channel(t,...keys));
  function continuous(title:string,start:number,end:number,read:(t:number)=>number):TimingTrack {
    return {title,frames:[],range:[start*ratio,end*ratio],value:f=>read(f/ratio)};
  }
  const scale=(enter:number,out:number)=>continuous(zh?'缩放':'Scale',enter-1,out+1,t=>glyphScale(t,enter,out));
  const pen=track(zh?'绕字进度':'Pen travel',c.write,0,t=>opening(t,b).travel(t,...c.write));
  const stretch=track(zh?'拉伸':'Stretch',c.extend,c.pull);
  const spring=track(zh?'回弹':'Rebound',springKeys,c.release);
  const erase=track(zh?'收笔':'Retract',eraseKeys,c.erase,t=>written.travel(t,...eraseKeys));
  const dot=height(zh?'i · 点跃':'i · Dot',dotKeys,c.lift);
  const partTiming:Take['partTiming']={
    ribbon:{title:zh?'线条':'Ribbon',tracks:[
      pen,track(zh?'笔画粗细':'Width',c.width),
      continuous(zh?'收紧':'Tighten',c.pull,c.pull+c.tighten,t=>ramp(0,c.tighten,t-c.pull)),
      stretch,track(zh?'回缩':'Tuck',tuckKeys,c.release),
      track(zh?'回卷':'Coil',c.curl,c.release),track(zh?'笔尾跟随':'Tip follow',tipKeys,c.release),
      spring,erase,
    ]},
    dot:{title:zh?'i 的点':'i · Dot',tracks:[dot,scale(c.lift,c.dotExit)]},
  };
  const letters=(b?groups:cascade).map(({id,x,y,angle,enter,out})=>{
    const vertical={...height(`${id} · ${zh?'高度':'Height'}`,y),autoEnd:true,part:id};
    partTiming[id]={title:id,tracks:[
      {...track(zh?'X · 位置':'Position X',x),autoEnd:true},
      {...vertical,title:zh?'Y · 高度':'Y · Height'},
      {...track(zh?'旋转':'Rotation',angle),autoEnd:true},scale(enter,out),
    ]};
    return vertical;
  });
  const line=(t:TimingTrack)=>({...t,part:'ribbon'});
  return {timing:[line(pen),line(stretch),line(spring),...letters,{...dot,part:'dot'},line(erase)],partTiming};
}
export function typeStudy(zh:boolean) {
  function take(b:boolean):Take {
    const duration=b?372:352;
    const marks:[number,string,string][]=[
      [0,'起笔','Start'],[b?34:40,'穿行','Thread'],[b?108:110,'绕字','Weave'],[b?114:120,'绷直','Pull'],
      [b?134:136,'蓄力','Load'],[b?144:146,'回卷','Coil'],[b?154:156,'回弹','Spring'],
      [b?190:178,'归位','Return'],[b?202:194,'点跃','Dot lift'],[b?248:240,'落点','Landing'],
      [b?308:282,'收笔','Retract'],[duration,'出画','Exit']];
    return {id:b?'b':'a',title:b?(zh?'B · 分组归位':'B · Groups'):(zh?'A · 依次归位':'A · Cascade'),
      duration,group:'reference',...timing(b,zh),poses:marks.map(([frame,cn,en])=>({frame,title:zh?cn:en})),
      draw:frame=>pollinate(frame,b),variation:{label:zh?'回弹幅度':'Rebound',draw:(f,amount)=>pollinate(f,b,amount)}};
  }
  return {id:'pollinate',isolate:{id:'ribbon',label:zh?'只看线':'Line only'},title:zh?'线与字标':'Line & type',clips:[take(false),take(true)]};
}
