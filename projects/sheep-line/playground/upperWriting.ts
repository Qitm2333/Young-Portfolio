import { cycle } from './animation';
import { drawEye } from './blink';
import { idleDrawing, sampleRig } from './idleRig';
import type { Values } from './idleMix';
import type { Drawing, XY } from './idleShape';
import { measure, ramp, split, trim, type Cubic, type Ink } from './lineFlow';
import { studies } from './performances';

// A script cell runs from one high point to the next. The upstroke crosses
// the following downstroke, not a second, independently animated stroke.
export const writingPeriod = 30;
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const lerp = (a:XY,b:XY,t:number):XY => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
const morph = (a:Cubic[],b:Cubic[],t:number) => a.map((c,i)=>c.map((p,j)=>lerp(p,b[i][j],t)) as Cubic);
const stroke = (id:string,d:string,transform='translate(0 0)'):Ink => ({id,d,stroke:9.65,transform});
function path(start:XY,...segments:[number,number,number,number,number,number][]):Cubic[] {
  let p=start;
  return segments.map(([a,b,c,d,x,y])=>{
    const from=p; p=[x,y]; return [from,[a,b],[c,d],p];
  });
}
function draw(curves:Cubic[]) {
  return `M${curves[0][0].join(' ')}`+curves.map(c=>` C${c[1].join(' ')} ${c[2].join(' ')} ${c[3].join(' ')}`).join('');
}
function segment(part:Drawing,i:number):Cubic {
  const a=part.nodes[i],b=part.nodes[i+1];
  return [a.at,a.outgoing!,b.incoming!,b.at];
}
// Timing marks pass through with a shared speed. At a handoff we inherit
// that tangent from the repeating stroke, even when the next beat changes.
type Mark = [frame:number, value:number, speed?:number];
function tangent(keys:Mark[],j:number) {
  const speed=keys[j][2];
  if(speed!==undefined) return speed;
  if(!j||j===keys.length-1) return 0;
  const slope=(i:number)=>(keys[i][1]-keys[i-1][1])/(keys[i][0]-keys[i-1][0]);
  const a=slope(j),b=slope(j+1);
  return a*b>0 ? 2*a*b/(a+b) : 0;
}
export function travel(f:number,keys:Mark[]) {
  const i=keys.findIndex(([time])=>time>=f);
  if(i<0) return keys.at(-1)![1];
  if(!i) return keys[0][1];
  const [x,a]=keys[i-1],[y,b]=keys[i],u=(f-x)/(y-x);
  return mix(a,b,ramp(0,1,u))+(y-x)*u*(1-u)*((1-u)*tangent(keys,i-1)-u*tangent(keys,i));
}

// Age is relative to the stroke passing the centre. The incoming loop is
// shorter and leans forward; the tall one bows back as it leaves the page.
function crest(age:number):XY {
  return [127-2.36*age,65+32*ramp(9,34,-age)+9*ramp(0,18,age)];
}
function cell(age:number) {
  const [x,y]=crest(age),[nx,ny]=crest(age-writingPeriod);
  const lean=14*ramp(-28,3,age), h=186+2*Math.cos(age*.17);
  const left=x-22-lean, base=x-3-lean*.35, notch=x+24;
  return path([x,y],
    [x-15,y,left,y+30,left,136],
    [left,164,base-15,h,base,h],
    [base+13,h,notch-7,160,notch-2,160],
    [notch+2,160,notch-2,h,notch+14,h],
    [notch+24,h,nx+13,ny+61,nx+13,ny+29],
    [nx+13,ny+10,nx+8,ny,nx,ny]);
}
// Measure on the current (already deformed) path. Units are cell numbers
// plus distance as a fraction of that cell, not cubic parameter or x position.
function windowPath(cells:Cubic[][],start:number,end:number) {
  const pieces=cells.map(c=>c.map(measure));
  const lengths=pieces.map(list=>list.reduce((n,p)=>n+p.length,0));
  // A short lead-in can be less than half the length of the bowl. Match
  // the speeds in *distance*, not just fractions, across their shared crest.
  const distance=(cut:number)=>lengths.reduce((sum,len,i)=>{
    const u=Math.max(0,Math.min(1,cut-i));
    const before=lengths[i-1]??len, after=lengths[i+1]??len;
    const a=(before-len)/(before+len), b=(after-len)/(after+len);
    // Confine the correction to the join, so entering or leaving a
    // repeating window never depends on cells outside that window.
    const near=(v:number)=>v*Math.max(0,1-v/.48)**2;
    return sum+len*(u+a*near(u)-b*near(1-u));
  },0);
  return trim(pieces.flat(),distance(start),distance(end));
}
// Each lap advances one cell, even though the two nibs do not travel at
// the same speed. Neighbouring marks give both cuts a shared seam tangent.
const trailing:Mark[]=[[-6,.55],[0,.695],[10,1.10],[17,1.39],[24,1.55],[30,1.695],[40,2.10]];
const leading:Mark[]=[[-5,2.22],[0,2.48],[6,2.65],[15,2.91],[25,3.22],[30,3.48],[36,3.65]];
const tailSpeed=tangent(trailing,1), penSpeed=tangent(leading,1);
// These are the authored cell coordinates, before arc-length correction.
// Neighbouring keys outside the loop still define its seam tangents.
export const writingKeys={
  trailing,leading,
  openingHead:[[127,2],[131,1.91],[135,2],[140,2.21],[145,2.49],[150,2.64],
    [156,2.995],[160,3.22],[165,3.48,penSpeed]],
  openingTail:[[135,0],[140,.17],[145,.62],[149,1],[154,1.30],[159,1.54],[165,1.695,tailSpeed]],
  lift:[[218,22],[225,-1],[231,-23],[235,-27],[243,-27],[250,-23],[256,-10],[265,6],[274,0]],
  toss:[[0,0],[4,.47],[8,.84],[11,1]],
  catchTail:[[0,.695,tailSpeed],[3,.741],[7,.79],[11,.994],[16,1.4],[20,1.71],[22,1.855],[25,2]],
  catchHead:[[0,2.48,penSpeed],[4,2.648],[10,2.696],[15,2.789],[21,3]],
} satisfies Record<string,Mark[]>;
// Share each movement's support with the inspector, not a second cue sheet.
function sweepControl(start:number,end:number,peak?:number) {
  const value=(f:number)=>peak===undefined ? ramp(start,end,f) : ramp(start,peak,f)*(1-ramp(peak,end,f));
  return Object.assign(value,{start,end});
}
export const writingControls={
  close:sweepControl(120,126), bend:sweepControl(124,131), join:sweepControl(127,135),
  blink:sweepControl(120,125), lid:sweepControl(125,130), merge:sweepControl(129,135),
  leftShrink:sweepControl(125,129), rightShrink:sweepControl(125,128),
  flatten:sweepControl(123,126), sweep:sweepControl(124,130),
  head:sweepControl(209,220), tighten:sweepControl(195,205), spring:sweepControl(201,212),
  tuck:sweepControl(210,220,215), square:sweepControl(219,225), open:sweepControl(210,216),
  reach:sweepControl(216,221), leftOpen:sweepControl(211,217), rightOpen:sweepControl(212,216),
};
export function writingLoop(frame:number):Ink[] {
  const t=cycle(frame,writingPeriod);
  const cells=Array.from({length:4},(_,i)=>cell(t+(1-i)*writingPeriod));
  return [stroke('main',windowPath(cells,travel(t,trailing),travel(t,leading)))];
}

// Entry: the heel is the pen, not a new loop pasted onto the bottom of
// the face. The first, open bowl has no notch until the second turn arrives.
function firstBowl(f:number,width:number) {
  const age=f-135;
  const [x,y]=crest(age),[nx,ny]=crest(age-writingPeriod);
  const round=ramp(135,154,f);
  const bottom=x+12+round*4, floor=201-14*round;
  const top=nx-18*(1-ramp(135,147,f));
  // The study can open the first loop without shifting the shared crest.
  const spread=width*ramp(125,135,f)*(1-ramp(140,153,f));
  const bowl=path([x,y], [x-18-spread*.6,y,x-30-spread,102,x-30-spread,134],
    [x-30-spread,177,bottom-25,floor,bottom,floor],
    [bottom+32,floor,top+18,ny+57,top+18,ny+28],
    [top+18,ny+9,top+10,ny,top,ny]);
  const [up,high]=split(bowl[2],.72);
  const expanded=[...bowl.slice(0,2),...split(up,.32),high,bowl[3]];
  return morph(expanded,cell(age),ramp(152,165,f));
}
function entryLead(f:number) {
  const [x,y]=crest(f-135);
  return path([x-64,162],[x-35,192,x+14,129,x+14,y+26],[x+14,y+8,x+9,y,x,y]);
}
function openingEnd(f:number) {
  return travel(f,writingKeys.openingHead);
}
function secondBowl(f:number,first:Cubic[]) {
  const next=cell(f-135-writingPeriod);
  // Initially the small loop shares the wide bowl's narrower crest.
  const dx=first[5][3][0]-next[0][0][0];
  next[0][0]=first[5][3]; next[0][1][0]+=dx;
  const reach=14*ramp(135,141,f)*(1-ramp(141,152,f));
  next[0][2][0]-=reach; next[0][3][0]-=reach; next[1][0]=next[0][3]; next[1][1][0]-=reach;
  return next;
}
function opening(f:number,width:number):Ink[] {
  const first=firstBowl(f,width);
  const cells=[entryLead(f),first,secondBowl(f,first),cell(f-135-2*writingPeriod)];
  const start=travel(f,writingKeys.openingTail);
  return [stroke('main',windowPath(cells,start,openingEnd(f)))];
}

function moveTip(tip:Drawing,root:XY,at:XY,angle:number,scale:number):Ink {
  return {...tip,transform:`${tip.transform} translate(${at.join(' ')}) rotate(${angle}) scale(${scale}) translate(${-root[0]} ${-root[1]})`};
}
export function writeOut(f:number,source:Values,width=0):Ink[] {
  if(f>=165) return writingLoop(f-165);
  if(f>=135) return opening(f,width);
  const [brow,bridge,tip]=idleDrawing(source);
  const close=writingControls.close(f), bend=writingControls.bend(f), join=writingControls.join(f);
  const root=bridge.nodes[2].at;
  const bow=path([160,67],[137,80,120,105,114,139],[107,175,105,194,106,223]);
  const start=morph([segment(bridge,0),segment(bridge,1)],bow,close);
  const first=firstBowl(f,width);
  const swept=path([145,86],[121,88,105,126,105,151],[105,182,127,209,150,209]);
  const nose=morph(morph(start,swept,bend),first.slice(0,2),join);
  // The straight terminal softens into a rising hook, then keeps drawing.
  const [x,y]=nose[1][3];
  const angle=(6-36*close)*Math.PI/180;
  const ray=(distance:number):XY=>[x+distance*Math.cos(angle),y+distance*Math.sin(angle)];
  const hook:Cubic[]=[[[x,y],ray(15),ray(33),ray(46)]];
  const up=path([x,y],[x+23,y,x+27,y-23,x+28,y-51]);
  const [near,far]=split(morph(hook,up,bend)[0],.52);
  const extension=morph([...split(near,.5),...split(far,.5)],first.slice(2),join);
  // Finish the upstroke by drawing *around* the crest. Morphing the end
  // straight to its apex would make it stop, then reverse at the handoff.
  const nib=extension.map(c=>c.map(pt=>lerp([x,y],pt,close)) as Cubic);
  const bowl=[...nose,...nib];
  const curve=f<=127 ? draw(bowl) : windowPath([bowl,secondBowl(f,first)],0,openingEnd(f)-1);
  const result:Ink[]=[stroke('main',curve,bridge.transform)];
  if(close<1) {
    // Roll the flat cut into a round nib without shortening the stroke.
    const cap=moveTip(tip,root,[x,y],-36*close,1-close*.12);
    const shrink=writingControls.flatten(f);
    cap.transform+=` translate(${root.join(' ')}) scale(1 ${1-shrink}) translate(${-root[0]} ${-root[1]})`;
    result.push(cap);
  }
  const left=split(segment(brow,0),.5);
  const lift=path([66,102],[69,92,75,84,82,79],[89,74,96,72,103,73]);
  const sweep=path([68,104],[55,145,63,167,80,167],[89,167,97,162,104,155]);
  // The brow and eyelid approach one another along opposite halves of
  // the *same* upstroke. Meet at a shared tangent instead of crossfading
  // two curved strokes on top of each other.
  const [rise,arch]=entryLead(f);
  const [low,high]=split(rise,.61);
  const lead=morph(morph(morph(left,lift,close),sweep,writingControls.sweep(f)),split(low,.48),join);
  result.push(stroke('brow',draw(lead),brow.transform));
  const blink=writingControls.blink(f),shrink=1-writingControls.leftShrink(f);
  if(shrink>0) for(const [i,id] of (['eye-left','eye-right'] as const).entries()) {
    const centre=lerp(i?[158.5,113.8]:[112,106.5],i?[148,128]:[91,131],blink);
    const eye=drawEye(id,mix(source.blink,100,blink),source.tilt,bridge.transform,undefined,undefined,centre,mix(8.9,i?-14:4,blink));
    const size=i?1-writingControls.rightShrink(f):shrink;
    if(size) result.push({...eye,transform:`${eye.transform} scale(${size})`});
  }
  // Unroll the right lid in place; slide it into the incoming upstroke.
  const lid=writingControls.lid(f);
  if(lid>0) {
    const curve=morph(path([154,131],[147,133,141,134,139,134]),
      path([153,97],[152,121,147,134,126,143]),lid);
    const descending=[arch,high].map(c=>[c[3],c[2],c[1],c[0]] as Cubic);
    const merged=morph(split(curve[0],.35),descending,writingControls.merge(f));
    result.push({...stroke('lid',draw(merged),bridge.transform),stroke:9.65*ramp(125,128,f)});
  }
  return result;
}

// The exit is not the entrance in reverse. Pull the last upstroke up and
// over to form the arch. Its inner counter closes around the right eye,
// while the far end of that same arch continues down to become the nose.
const gather=path([105,105], [97,105,90,125,90,147], [90,171,97,183,110,183],
  [123,183,135,174,142,161], [144,172,151,178,162,178],
  [188,178,206,149,206,121], [206,102,201,96,193,96]);
const toss=path([193,96], [184,96,183,104,185,115], [187,131,198,142,214,142],
  [228,142,235,132,235,117], [235,83,211,65,188,65],
  [169,65,157,73,145,86], [123,110,109,140,112,167]);
const gatherLead=path([45,99],[28,99,23,127,23,145],[23,169,36,180,51,180],
  [66,180,73,165,78,155],[78,168,88,162,95,153],[103,143,108,124,108,114],[108,108,107,105,105,105]);
const spiral=path([78,89],[58,89,61,132,77,153],[86,165,94,174,106,174],
  [123,174,131,162,134,148],[143,151,157,151,169,147],
  [192,140,203,125,203,100],[203,83,194,74,185,74]);
const crown=path([185,74],[178,74,176,83,182,91],[188,99,205,105,215,96],
  [226,86,222,64,207,52],[195,42,180,39,164,43],
  [147,47,133,64,130,89],[127,114,102,130,108,165]);

// The top of the throw comes before the pen is done. The eyes and the
// arch are already starting their descent when the nose gains its flat cut.
export function landingPose(f:number) {
  const pose=sampleRig(studies.frown.source,f-220);
  pose.lift=travel(f,writingKeys.lift);
  if(f<235) pose.tilt=10-5*ramp(218,227,f)-6*ramp(226,231,f)+ramp(231,235,f);
  return pose;
}
function penTip(tip:Drawing,root:XY,transform:string,f:number):Ink {
  const reach=writingControls.reach(f), square=writingControls.square(f);
  const [a,b,c,d,e]=tip.nodes.map(n=>lerp(root,n.at,reach));
  const radius=(1-square)*.18;
  const top=lerp(b,a,radius), base=lerp(c,d,radius);
  const outer=lerp(b,a,-radius*.35), inner=lerp(c,d,-radius*.35);
  const heel=lerp(root,tip.nodes[3].outgoing!,reach);
  const outline=`M${a.join(' ')} L${top.join(' ')} C${outer.join(' ')} ${inner.join(' ')} ${base.join(' ')}`
    +` L${d.join(' ')} Q${heel.join(' ')} ${e.join(' ')} Z`;
  return {id:'tip',d:outline,transform};
}
export function catchStroke(f:number):Ink[] {
  const t=f-195;
  if(t<=0) return writingLoop(t);
  const pose=landingPose(f);
  const [brow,nose,tip,...eyes]=idleDrawing(pose);
  if(f>=220) return [brow,nose,f<225 ? penTip(tip,nose.nodes[2].at,nose.transform,f) : tip,...eyes];
  const head=writingControls.head(f);
  const transform=`translate(${.14*pose.tilt*head} ${-pose.lift*head}) rotate(${pose.tilt*head} 135 125)`;
  const tighten=writingControls.tighten(f), spring=writingControls.spring(f);
  const lead=morph(cell(t+30),gatherLead,tighten);
  const swing=ramp(195,200,f)*(1-ramp(200,206,f));
  lead[4][1][0]-=10*swing; lead[4][2][0]-=6*swing;
  lead[4][3][0]-=6*swing; lead[5][0]=lead[4][3]; lead[5][1][0]-=6*swing;
  const body=morph(morph(cell(t),gather,tighten),spiral,spring);
  // The left curl has already been trimmed when the body takes over.
  lead[5][2][0]+=body[0][0][0]-lead[5][3][0];
  lead[5][3]=body[0][0];
  const eye=nose.nodes[0].at;
  const closed:Cubic=[eye,eye,eye,eye];
  const target=[closed,closed,...split(segment(nose,0),.5),...split(segment(nose,1),.5)];
  const throwBeat=travel(t,writingKeys.toss);
  const loop=morph(morph(cell(t-30),toss,throwBeat),crown,spring);
  // Swing the nib outside the small loop before it comes over the top.
  for(const c of loop.slice(2,4)) for(const p of c) {
    p[0]+=12*swing;
    p[1]-=18*swing;
  }
  loop[2][0]=loop[1][3]; loop[4][0]=loop[3][3];
  const finish=morph(loop,target,head);
  // Pinch the small counter around the pupil before releasing the bridge.
  const tuck=writingControls.tuck(f);
  const pupil=lerp([175,99],eye,ramp(214,218,f));
  pupil[0]+=6*ramp(214,216,f)*(1-ramp(216,218,f));
  for(let i=0;i<2;i++) finish[i]=finish[i].map(([x,y])=>
    lerp([x-21*tuck,y+16*tuck],pupil,ramp(212,216,f))) as Cubic;
  finish[2][0]=finish[1][3]; finish[2][1][0]-=5*tuck;
  body[4][3][0]-=13*tuck; body[5][0]=body[4][3];
  body[5][1][0]-=18*tuck; body[5][2][0]-=23*tuck; body[5][2][1]+=14*tuck;
  const joint=finish[0][0];
  body[5][3]=joint;
  // As the counter vanishes, round off the outer return instead of
  // leaving a sharp elbow between the unwinding tail and the brow.
  const release=ramp(214,216,f);
  body[5][1]=lerp(body[5][1],lerp(body[5][0],joint,.33),release);
  body[5][2]=lerp(body[5][2],lerp(body[5][0],joint,.67),release);
  finish[2][1]=lerp(finish[2][1],[joint[0]-2,joint[1]-11],release*(1-ramp(216,220,f)));
  const start=travel(t,writingKeys.catchTail);
  const end=travel(t,writingKeys.catchHead);
  const result=[stroke('main',windowPath([lead,body,finish],start,end),transform)];
  const open=writingControls.open(f);
  if(open) {
    const [x,y]=brow.nodes[1].at;
    result.push({...brow,transform:`${transform} translate(${x} ${y}) scale(${open}) translate(${-x} ${-y})`});
    eyes.forEach((part,i)=>{
      // Start both pupils inside their parent strokes, not as tiny dots
      // suspended in white space. The left one follows the bridge out.
      const s=i ? writingControls.rightOpen(f) : writingControls.leftOpen(f);
      if(!s) return;
      const shift=i ? 23*(1-ramp(212,217,f)) : 14*(1-ramp(211,216,f));
      result.push({...part,transform:`translate(${shift} 0) ${part.transform} scale(${s})`});
    });
  }
  if(f>216) result.push(penTip(tip,finish[5][3],transform,f));
  return result;
}
