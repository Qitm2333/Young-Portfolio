import { bounded, cycle } from './animation';
import { drawPart, type Drawing, type Node, type XY } from './idleShape';

export type Ink = Pick<Drawing, 'd' | 'transform' | 'stroke'> & { id: string; color?: string };
export const coilPeriod = 72;
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const point = (a: XY,b: XY,t: number): XY => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
export function ramp(a: number,b: number,t: number) {
  const u = bounded((t-a)/(b-a),0,1);
  return u*u*(3-2*u);
}
const around = (x: number,y: number,s: number) => `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;

export type Cubic = [XY,XY,XY,XY];
export function split([a,b,c,d]: Cubic,t: number): [Cubic,Cubic] {
  const ab=point(a,b,t), bc=point(b,c,t), cd=point(c,d,t);
  const left=point(ab,bc,t), right=point(bc,cd,t), p=point(left,right,t);
  return [[a,ab,left,p],[p,right,cd,d]];
}
// Locate the two cuts by distance on this frame's curve, then split the
// original cubic. No sampled point ever becomes an animation key or corner.
export function measure(curve: Cubic) {
  const [a,b,c,d]=curve;
  let [px,py]=a;
  const lengths=[0];
  for (let i=1;i<=32;i++) {
    const t=i/32,s=1-t;
    const x=s*s*s*a[0]+3*s*s*t*b[0]+3*s*t*t*c[0]+t*t*t*d[0];
    const y=s*s*s*a[1]+3*s*s*t*b[1]+3*s*t*t*c[1]+t*t*t*d[1];
    lengths.push(lengths[i-1]+Math.hypot(x-px,y-py));
    px=x; py=y;
  }
  const length=lengths[32];
  function parameter(s: number) {
    if (s<=0) return 0;
    if (s>=length) return 1;
    const i=lengths.findIndex(n=>n>=s);
    return (i-1+(s-lengths[i-1])/(lengths[i]-lengths[i-1]))/32;
  }
  return { curve,length,parameter };
}
function cutStart(path: ReturnType<typeof measure>[],distance: number) {
  for (const part of path) {
    if (distance < part.length) return split(part.curve,part.parameter(distance))[1];
    distance-=part.length;
  }
  const last=path.at(-1)!.curve;
  return [last[3],last[3],last[3],last[3]] as Cubic;
}
export function trim(path: ReturnType<typeof measure>[],start: number,end: number) {
  let distance=0, d='';
  for (const part of path) {
    const a=part.parameter(start-distance), b=part.parameter(end-distance);
    distance+=part.length;
    if (b<=a) continue;
    const [p,q,r,s]=split(split(part.curve,b)[0],a/b)[1];
    if (!d) d=`M${p.join(' ')}`;
    d+=` C${q.join(' ')} ${r.join(' ')} ${s.join(' ')}`;
  }
  return d;
}
const lengthOf = (path: ReturnType<typeof measure>[]) => path.reduce((sum,c)=>sum+c.length,0);

// One travelling strip, not a rotating collection of control points. The two
// unequal loops share a horizontal tangent at both ends of the repeat.
function strip(phase: number, bend: number) {
  const u=cycle(phase,coilPeriod)/coilPeriod, angle=u*2*Math.PI;
  const wave=Math.sin(angle)*bend, lean=Math.cos(angle)*bend;
  const cell=(x: number,w: number,h: number,slant: number): Cubic[] => [
    [[x,176],[x+24,176],[x+w*.68+slant,h],[x+w*.42+slant,h]],
    [[x+w*.42+slant,h],[x+w*.09+slant,h],[x+w*.08,176],[x+w,176]],
  ];
  const curves=[...cell(0,77,64+14*wave,13+8*lean),...cell(77,61,111-23*wave,5-5*lean)];
  const period=curves.map(measure), length=lengthOf(period);
  const repeat=period.map(part=>({...part,curve:part.curve.map(([x,y])=>[x+138,y]) as Cubic}));
  // Independent leading and trailing cuts: a flourish can finish before
  // the previous one has cleared. Shift the viewport by half the extra span.
  const span=1+.06*Math.sin(2*angle)-.03*Math.sin(angle);
  return { path:[...period,...repeat], length:length*span, offset:u*length, x:65-138*u-69*(span-1) };
}
export function coilInk(phase: number): Ink[] {
  const {path,offset,length,x}=strip(phase,1);
  return [{id:'main',stroke:9.65,d:trim(path,offset,offset+length),transform:`translate(${x} 0)`}];
}

// Fold the nose into a moving pen. Its root feeds a continuous extension;
// only once the pen has started to draw does the other end zip down the bridge.
// On exit the other end becomes the brow. The pen still travels forwards.
export function foldInk(face: Drawing[], amount: number, phase: number, bend: number, exiting: boolean): Ink[] {
  if (amount<=0) return face;
  if (amount>=1) return coilInk(phase);
  const [brow,main,tip,...eyes]=face;
  const curl=ramp(.01,.78,amount), open=exiting ? amount : ramp(.08,.97,amount), zip=ramp(.2,.97,amount);
  const [a,b,c]=main.nodes;
  const sign=exiting ? -1 : 1;
  const reel=strip(phase,1+(bend-1)*(1-ramp(.6,1,amount)));
  const end=reel.offset+reel.length;
  // The start of the old line is trimmed away while the right-hand tip
  // rolls up and over into the arch. Don't unwind the previous stroke.
  const [start,next]=cutStart(reel.path,exiting ? end : reel.offset);
  const origin: XY=[start[0]+reel.x,start[1]];
  const reach=point(exiting ? a.at : c.at,origin,curl);
  const angle=Math.atan2(next[1]-start[1],next[0]-start[0]);
  const handle: XY=[origin[0]-sign*27*Math.cos(angle),origin[1]-sign*27*Math.sin(angle)];
  const hinge=point(b.at,exiting ? [146,88] : [106,97],curl);
  // Bow the bridge away from the rising stroke so the two don't collapse
  // into one heavy straight line just before the first loop opens.
  const bow=34*Math.sin(Math.PI*curl)*bend;
  const upper=point(b.outgoing!,[76,136],curl), lower=point(c.incoming!,handle,curl);
  const lead: Cubic[]=exiting ? [
    [reach,point(a.outgoing!,handle,curl),point(b.incoming!,[173,28],curl),hinge],
    [hinge,point(b.outgoing!,[113,141],curl),point(c.incoming!,[104,99],curl),point(c.at,[142,97],curl)],
  ] : [
    [point(a.at,[164,115],curl),point(a.outgoing!,[191,37],curl),point(b.incoming!,[98+17*bend,45],curl),hinge],
    [hinge,[upper[0]-bow,upper[1]],[lower[0]-bow,lower[1]],reach],
  ];
  const feed=lead.map(measure), bridge=lengthOf(feed);
  const head=exiting ? trim(feed,0,bridge*(1-zip)) : trim(feed,bridge*zip,bridge);
  const tail=exiting ? trim(reel.path,end-open*reel.length,end) : trim(reel.path,reel.offset,reel.offset+open*reel.length);
  const result: Ink[]=[];
  if (head) result.push({id:'main',stroke:main.stroke,d:head,transform:main.transform});
  if (tail) result.push({id:'pen',stroke:main.stroke,d:tail,
    transform:`${main.transform} translate(${reach[0]-start[0]} ${reach[1]-start[1]})`});
  const eyebrow=1-ramp(.11,.50,amount);
  if (eyebrow>0) {
    const [x,y]=brow.nodes[1].at;
    const join=point([x,y],hinge,ramp(.05,.49,amount));
    result.push({...brow,transform:`${brow.transform} translate(${join[0]-x} ${join[1]-y}) rotate(${-sign*70*curl} ${x} ${y}) ${around(x,y,eyebrow)}`});
  }
  const heel=1-ramp(.03,.22,amount);
  if (heel>0) result.push({...tip, transform:`${tip.transform} translate(${lead[1][3][0]-c.at[0]} ${lead[1][3][1]-c.at[1]}) ${around(...c.at,heel)}`});
  eyes.forEach((eye,i)=>{
    const shrink=ramp(.11+i*.035,.36+i*.035,amount);
    if (shrink<1) result.push({...eye,transform:`${eye.transform} translate(${(i?1:-1)*12*shrink} ${-18*shrink}) scale(${1-shrink})`});
  });
  return result;
}

// The lower symbol breaks at the brow/bridge joint, not through its eyes.
// A closed orbit for each piece leaves both endpoints exactly on the rig.
export function scatterInk(face: Drawing[],t: number,spread: number,sign: number): Ink[] {
  if (t<=0 || t>=1) return face;
  const [brow,main,tip,left,right]=face;
  const release=Math.sin(Math.PI*t)**2;
  function straighten(part: Drawing,nodes: Node[]) {
    const [a,b]=nodes;
    return drawPart(part.id,[{at:a.at,outgoing:point(a.outgoing!,point(a.at,b.at,1/3),release)},
      {at:b.at,incoming:point(b.incoming!,point(a.at,b.at,2/3),release)}],part.transform,undefined,part.stroke);
  }
  // The bridge sweeps first. The brows and eyes follow different arcs, not
  // a rigid windmill with all six pieces at maximum speed on the same frame.
  function sweep(part: Drawing, delay: number, dx: number, dy: number, twist: number): Ink {
    const u=ramp(.015+delay,.85+delay,t);
    const arc=Math.sin(Math.PI*u), follow=Math.sin(2*Math.PI*u);
    const eye=part.id.startsWith('eye');
    const [x,y]=part.nodes[0].at, [x1,y1]=part.nodes.at(-1)!.at;
    const cx=eye ? 0 : (x+x1)/2, cy=eye ? 0 : (y+y1)/2;
    const drift=`translate(${spread*(dx*arc-sign*dy*.30*follow)} ${spread*(dy*arc+sign*dx*.44*follow)})`;
    const transform=`${drift} ${part.transform} rotate(${twist*arc} ${cx} ${cy})`;
    return {...part,transform};
  }
  const arch=straighten(main,main.nodes.slice(0,2)), bridge=straighten(main,main.nodes.slice(1));
  // During release and pickup the heel inherits the bridge's full transform.
  // Peel the cut end off in bridge space; a second world-space orbit would
  // pass through the stem just before the two pieces lock together again.
  const stem=sweep(bridge,.025,0,-14,-82);
  const [x,y]=main.nodes[2].at;
  const peel=ramp(.13,.47,t)*ramp(.1,.46,1-t);
  const heel={...tip,transform:`${stem.transform} translate(${spread*peel*61} ${-spread*peel*39}) rotate(${-26*peel} ${x} ${y})`};
  // The sign changes which way the pieces peel off the face.
  return [sweep(straighten(brow,brow.nodes),.03,-6,-30,-54),
    {...sweep(arch,.10,51,33,89),id:'arch'},stem,heel,
    sweep(left,.025,72,-55,43*sign),sweep(right,.11,25,19,90*sign)];
}
