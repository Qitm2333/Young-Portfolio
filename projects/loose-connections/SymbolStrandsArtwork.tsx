import React, { useEffect, useMemo, useRef } from 'react';
import { Glyph } from './Glyph';
import { Paper, PrintDefinitions } from './Print';
import { FORMATS, FORMS, type Format, type Piece } from './score';
import type { ArtworkProps } from './TouchArtwork';

export type SymbolStudy = 'gesture' | 'converge' | 'braid' | 'write' | 'ripple' | 'phrase' | 'willow' | 'tension' | 'garland';
type Kind = SymbolStudy;
type XY = { x: number; y: number };
type Definition = { a: XY; b: XY; c: XY; d: XY; count: number; size: number; color: number; phase: number; family: number; text?: string };
type Particle = { x: number; y: number; px: number; py: number };
type PhysicalLine = { points: Particle[]; pins: number[]; rest: number[]; simulationTime: number };

export const SYMBOL_STUDIES: { id: Kind; number: string; zh: string; en: string; kind: 'still' | 'choreography' | 'physics'; caption: [string, string] }[] = [
  { id: 'gesture', number: '01', zh: '笔势', en: 'Gesture', kind: 'still', caption: ['长串画出一笔；留白也是笔画。', 'A long strand draws one gesture; the space is part of it.'] },
  { id: 'converge', number: '02', zh: '收束', en: 'Converge', kind: 'still', caption: ['几束符号擦肩、聚拢，再散开。', 'Several strands meet, pass close, then open out.'] },
  { id: 'braid', number: '03', zh: '编带', en: 'Braided band', kind: 'still', caption: ['并行、交错、断开；合起来像一条宽带。', 'Parallel strands cross, separate, and gather into a band.'] },
  { id: 'write', number: '04', zh: '生长书写', en: 'Written out', kind: 'choreography', caption: ['一笔从容展开，符号沿路逐渐出现。', 'One stroke slowly unfolds; symbols arrive along its path.'] },
  { id: 'ripple', number: '05', zh: '错位传递', en: 'Passing ripple', kind: 'choreography', caption: ['一道弯折依次经过长串，不让它们齐步摆动。', 'A bend travels from strand to strand, never in unison.'] },
  { id: 'phrase', number: '06', zh: '图形短句', en: 'A small phrase', kind: 'choreography', caption: ['文字只是偶尔加入的一枚异形符号。', 'A few words join as another kind of mark.'] },
  { id: 'willow', number: '07', zh: '柳枝', en: 'Willow', kind: 'physics', caption: ['单端悬挂；风从枝条传到轻轻回摆的梢端。', 'One end held; the breeze travels down to a light tip.'] },
  { id: 'tension', number: '08', zh: '张弦', en: 'Tension', kind: 'physics', caption: ['拨动一处，振动沿两端绷紧的符号串传开。', 'Pluck one point; a wave travels along the taut strand.'] },
  { id: 'garland', number: '09', zh: '垂坠花环', en: 'Garland', kind: 'physics', caption: ['多点承托，松弛和回摆经过相邻串段。', 'Several supports carry the slack and rebound through a garland.'] },
];

const d = (a: XY, b: XY, c: XY, end: XY, count: number, size: number, color: number, phase = 0, family = 0, text?: string): Definition => ({ a, b, c, d: end, count, size, color, phase, family, text });
const compositions: Record<Kind, Definition[]> = {
  gesture: [
    d({x:-.16,y:.63},{x:.18,y:.12},{x:.76,y:.12},{x:1.14,y:.43},42,.78,0,0,0),
    d({x:-.12,y:.74},{x:.25,y:.33},{x:.80,y:.19},{x:1.12,y:.55},29,.48,2,1,1),
    d({x:.12,y:1.12},{x:.30,y:.70},{x:.72,y:.62},{x:.92,y:-.12},32,.51,2,2,2),
  ],
  converge: Array.from({length:10},(_,i)=>{const t=i/9;return d({x:t<.5?-.1:t*1.0,y:t<.5?.08+t*.28:.92-(t-.5)*.28},{x:.22+t*.17,y:.18},{x:.38+t*.2,y:.79},{x:t<.5?1.1-t*.18:t*.75,y:t<.5?.05+t*.3:.95-(t-.5)*.3},24,.39,i%4, i*.73,i%3);}),
  braid: Array.from({length:7},(_,i)=>d({x:-.12,y:.23+i*.088},{x:.34,y:.07+i*.08},{x:.59,y:.93-i*.07},{x:1.12,y:.22+i*.085},31,.43,[0,2,2,0,3,1,4][i],i*.61,i%3)),
  write: [d({x:.06,y:.84},{x:.10,y:.08},{x:.84,y:.88},{x:.91,y:.12},48,.72,0,0,1)],
  ripple: Array.from({length:8},(_,i)=>{const y=.18+i*.09;return d({x:-.08,y},{x:.3,y:.08+ i*.075},{x:.68,y:.94-i*.08},{x:1.08,y:.14+i*.1},29,.45,i%4,i*.57,i%3);}),
  phrase: [d({x:-.12,y:.68},{x:.18,y:.18},{x:.74,y:.78},{x:1.12,y:.32},32,.62,0,0,0,'a little farther')],
  willow: Array.from({length:9},(_,i)=>{const t=i/8,sway=Math.sin(i*2.1),bend=Math.cos(i*1.4);return d({x:.08+t*.84+sway*.018,y:.36-t*.32+bend*.018},{x:.14+t*.73+sway*.025,y:.2-t*.09+bend*.025},{x:.025+t*.83+bend*.035,y:.61+t*.025+sway*.03},{x:.06+t*.8+sway*.025,y:.88+t*.06+bend*.012},[18,23,20,25,17,22,19,24,21][i],.55,[0,2,0,3,1,2,0,4,3][i],i*1.71,i%3);}),
  tension: [d({x:-.08,y:.27},{x:.24,y:.08},{x:.74,y:.86},{x:1.08,y:.67},39,.68,0,0,0), d({x:-.08,y:.38},{x:.3,y:.18},{x:.73,y:.74},{x:1.08,y:.78},31,.49,2,.7,1), d({x:-.08,y:.49},{x:.3,y:.27},{x:.69,y:.69},{x:1.08,y:.88},28,.43,3,1.4,2)],
  garland: [d({x:-.05,y:.23},{x:.22,y:.82},{x:.76,y:.82},{x:1.05,y:.23},35,.6,0,0,0), d({x:-.05,y:.34},{x:.23,y:.9},{x:.76,y:.9},{x:1.05,y:.34},30,.48,2,.8,1), d({x:-.05,y:.45},{x:.25,y:.96},{x:.74,y:.96},{x:1.05,y:.45},28,.43,3,1.6,2), d({x:.12,y:.18},{x:.32,y:.6},{x:.68,y:.62},{x:.88,y:.18},20,.37,1,2.4,1)],
};

export function cubicPoint(line: Pick<Definition, 'a' | 'b' | 'c' | 'd'>, t: number): XY {
  const u=1-t, a=u*u*u, b=3*u*u*t, c=3*u*t*t, e=t*t*t;
  return {x:a*line.a.x+b*line.b.x+c*line.c.x+e*line.d.x,y:a*line.a.y+b*line.b.y+c*line.c.y+e*line.d.y};
}
/** Sample a cord at its authored normalized position, preserving bead-to-cord alignment. */
export function sampleStrand(points: XY[], t: number): XY {
  if (points.length < 2) return points[0] ?? { x: 0, y: 0 };
  const position = Math.max(0, Math.min(1, t)) * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(position));
  const fraction = position - index;
  return cubicPoint(strandSegment(points,index),fraction);
}
function strandSegment(points: XY[], i: number) {
  const p0=points[Math.max(0,i-1)],a=points[i],d=points[i+1],p3=points[Math.min(points.length-1,i+2)];
  return {a,b:{x:a.x+(d.x-p0.x)/6,y:a.y+(d.y-p0.y)/6},c:{x:d.x-(p3.x-a.x)/6,y:d.y-(p3.y-a.y)/6},d};
}
/** A Catmull–Rom path passes through every bead center instead of cutting corners between them. */
export function strandPath(points: XY[]): string {
  if (!points.length) return '';
  if (points.length === 1) return `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let path = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const {b,c,d}=strandSegment(points,i);
    path += ` C${b.x.toFixed(1)} ${b.y.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)} ${d.x.toFixed(1)} ${d.y.toFixed(1)}`;
  }
  return path;
}
export function createPhysicalLine(line: Definition, width: number, height: number, id: Kind): PhysicalLine {
  const count=Math.max(24,line.count), points=Array.from({length:count+1},(_,i)=>{const p=cubicPoint(line,i/count);return{x:p.x*width,y:p.y*height,px:p.x*width,py:p.y*height};});
  const pins=id==='willow'?[0]:id==='tension'?[0,count]:[0,Math.floor(count/3),Math.floor(count*2/3),count];
  // Keep the authored spacing between symbol beads. A diagonal-of-canvas rest
  // length quietly straightened short curves and made the strands feel rod-like.
  const rest=points.slice(1).map((point,index)=>Math.hypot(point.x-points[index].x,point.y-points[index].y));
  return {points,pins,rest,simulationTime:0};
}
/** Deterministic Verlet cords: rigid symbol silhouettes ride the moving cord nodes. */
export function stepPhysicalLine(line: PhysicalLine, kind: Kind, dt: number, wind: number, impulse = 0, turbulence = .35) {
  const p=line.points, h=Math.min(dt,.04), pinned=new Set(line.pins), total=Math.max(1,Math.ceil(h*120)), step=total?h/total:0;
  for(let sub=0;sub<total;sub++){
    line.simulationTime+=step;
    p.forEach((node,i)=>{if(pinned.has(i))return;const vx=(node.x-node.px)*.992,vy=(node.y-node.py)*.992;node.px=node.x;node.py=node.y;
      // A slowly changing, spatially incoherent breeze; time must persist across
      // frames or the force becomes a static deformation instead of a traveling gust.
      const time=line.simulationTime, phase=i*.19+kind.length*.73;
      const wave=Math.sin(time*1.37+phase)+.43*Math.sin(time*2.23-i*.37+1.8)+.2*Math.sin(time*.61+i*.071);
      const breeze=wind/100*turbulence;
      node.x+=vx+wave*breeze*step*step*420;node.y+=vy+step*step*(kind==='willow'?52:kind==='garland'?34:kind==='tension'?18:4)+wave*breeze*step*step*150;
      if(impulse&&Math.abs(i-Math.floor(p.length*.46))<3)node.py-=impulse*(1-Math.abs(i-p.length*.46)/3);
    });
    for(let iteration=0;iteration<7;iteration++){
      p.forEach((node,i)=>{if(i===p.length-1)return;const next=p[i+1],dx=next.x-node.x,dy=next.y-node.y,len=Math.hypot(dx,dy)||1,error=(len-line.rest[i])/len*.5;
        const pinA=pinned.has(i),pinB=pinned.has(i+1);if(!pinA){node.x+=dx*error*(pinB?2:1);node.y+=dy*error*(pinB?2:1);}if(!pinB){next.x-=dx*error*(pinA?2:1);next.y-=dy*error*(pinA?2:1);}
      });
    }
  }
  return line;
}

const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
function makeDefs(kind:Kind,format:Format,seed:number){
  const {width,height}=FORMATS[format];
  return compositions[kind].map((item,index)=>{
    const flip=seed%2===1;
    const tx=(p:XY):XY=>({x:(flip?1-p.x:p.x)*width,y:p.y*height});
    const base={...item,a:tx(item.a),b:tx(item.b),c:tx(item.c),d:tx(item.d),color:(item.color+seed)%5};
    return Array.from({length:item.count},(_,j)=>{
      const even=(j+.5)/item.count,jitter=kind==='willow'?(Math.sin(j*1.73+index*.9)+Math.sin(j*.61+index*1.37))*.0028:0,t=Math.max(0,Math.min(1,even+jitter)),at=cubicPoint(base,t),ahead=cubicPoint(base,Math.min(1,t+.002)),behind=cubicPoint(base,Math.max(0,t-.002));
      const angle=Math.atan2(ahead.y-behind.y,ahead.x-behind.x)*180/Math.PI;
      const cluster=(j%9===0?1.5:j%5===0?.72:1)*(1+Math.sin(j*1.7+index)*.14)*(kind==='willow'?1.12:1)*1.38;
      const piece=FORMS[(j*3+index*2+Math.floor(j/4))%FORMS.length];
      return {x:at.x,y:at.y,angle,size:item.size*cluster*lerp(20,40,Math.sin(Math.PI*t)**.55),piece:{...piece,color:(piece.color+index+seed)%5,size:piece.size},line:index,symbol:j,t,base:at,tangent:angle,phase:item.phase,source:base,text:item.text};
    });
  });
}

export function SymbolStrandsArtwork(props:ArtworkProps & {kind:SymbolStudy}){
 const {format,palette,seed,zh,svgRef}=props;
 const kind=props.kind;
 const defs=useMemo(()=>makeDefs(kind,format,seed),[kind,format,seed]);
 const {width,height}=FORMATS[format],time=useRef(0),refs=useRef<(SVGGElement|null)[]>([]),paths=useRef<(SVGPathElement|null)[]>([]),pathLengths=useRef<number[]>([]),lines=useRef<PhysicalLine[]>([]);
 useEffect(()=>{lines.current=kind==='willow'||kind==='tension'||kind==='garland'?compositions[kind].map(line=>{const source=seed%2?{...line,a:{...line.a,x:1-line.a.x},b:{...line.b,x:1-line.b.x},c:{...line.c,x:1-line.c.x},d:{...line.d,x:1-line.d.x}}:line;return createPhysicalLine(source,width,height,kind);}):[];pathLengths.current=[];time.current=0;},[kind,width,height,seed]);
 const propsRef=useRef(props);propsRef.current=props;const unit=Math.min(width,height);
 useEffect(()=>{
  let raf=0,last=0,visible=true;
  const tick=(stamp:number)=>{const dt=last?Math.min((stamp-last)/1000,.04):0;last=stamp;const c={...propsRef.current};if(!c.paused&&dt)time.current+=dt*c.speed;
   if(lines.current.length&&dt&&!c.paused)lines.current.forEach(line=>stepPhysicalLine(line,kind,dt,c.amount));
   const t=time.current,energy=c.amount/100;
   const live:XY[][]=Array.from({length:defs.length},()=>[]);
   defs.flat().forEach((mark,i)=>{let x=mark.x,y=mark.y,angle=mark.angle,opacity=1,scale=1;
    if(kind==='write'){const progress=Math.max(0,Math.min(1,t/5)),arrival=Math.max(0,Math.min(1,(progress-mark.t)*55)),eased=arrival*arrival*(3-2*arrival);opacity=eased;scale=.78+.22*eased;x=lerp(mark.x-width*.12,mark.x,eased);y=lerp(mark.y+height*.055,mark.y,eased);}
    else if(kind==='ripple'){const pulse=Math.sin(t*1.8-mark.line*.55-mark.t*6);x+=Math.cos(mark.t*Math.PI*2)*unit*.008*pulse*energy;y+=Math.sin(mark.t*Math.PI*2)*unit*.018*pulse*energy;angle+=pulse*3*energy;}
    else if(kind==='converge'||kind==='braid'||kind==='gesture'||kind==='phrase'){const lag=Math.sin(t*.35+mark.phase+mark.line*.71+mark.t*2);x+=lag*unit*(kind==='gesture'?.009:.005)*energy;y+=Math.cos(t*.31+mark.phase+mark.t*2)*unit*.008*energy;angle+=lag*1.5*energy;}
    else {const line=lines.current[mark.line];if(line){const before=sampleStrand(line.points,Math.max(0,mark.t-.003)),after=sampleStrand(line.points,Math.min(1,mark.t+.003)),at=sampleStrand(line.points,mark.t);x=at.x;y=at.y;angle=Math.atan2(after.y-before.y,after.x-before.x)*180/Math.PI;}}
    live[mark.line].push({x,y});refs.current[i]?.setAttribute('opacity',String(opacity));refs.current[i]?.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${scale})`);
   });
   paths.current.forEach((path,i)=>{
    const points=lines.current[i]?.points.map(p=>({x:p.x,y:p.y}))??live[i]??[];
    if(points.length>1)path?.setAttribute('d',strandPath(points));
    if(kind==='write'&&path){const total=pathLengths.current[i]||(pathLengths.current[i]=path.getTotalLength()),progress=Math.max(0,Math.min(1,t/5));path.setAttribute('stroke-dasharray',`${total} ${total}`);path.setAttribute('stroke-dashoffset',String(total*(1-progress)));}
   });
   if(visible&&!document.hidden)raf=requestAnimationFrame(tick);
  };
  const visibility=()=>{cancelAnimationFrame(raf);last=0;if(visible&&!document.hidden)raf=requestAnimationFrame(tick);};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();});if(svgRef.current)observer.observe(svgRef.current);
  document.addEventListener('visibilitychange',visibility);raf=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',visibility);};
 },[kind,defs,width,height,svgRef]);
 const lastBrush=useRef<{x:number;y:number;at:number}|null>(null);
 function stir(event:React.PointerEvent<SVGSVGElement>,strength=1){if(!['willow','tension','garland'].includes(kind))return;const rect=event.currentTarget.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width*width,y=(event.clientY-rect.top)/rect.height*height;let best=Infinity,target:Particle|undefined;lines.current.forEach(line=>line.points.forEach((p,i)=>{if(line.pins.includes(i))return;const distance=Math.hypot(p.x-x,p.y-y);if(distance<best){best=distance;target=p;}}));if(target&&best<unit*.075)target.py-=unit*.008*Math.max(.55,Math.min(1.7,strength)); }
 function pluck(event:React.PointerEvent<SVGSVGElement>){lastBrush.current={x:event.clientX,y:event.clientY,at:performance.now()};stir(event);}
 function brush(event:React.PointerEvent<SVGSVGElement>){const now=performance.now(),previous=lastBrush.current;if(previous){const distance=Math.hypot(event.clientX-previous.x,event.clientY-previous.y),elapsed=Math.max(16,now-previous.at);if(distance>7&&now-previous.at>38)stir(event,Math.min(1.7,distance/elapsed*.55));}lastBrush.current={x:event.clientX,y:event.clientY,at:now};}
 const pathD=(line:Definition)=>`M${line.a.x*width} ${line.a.y*height} C${line.b.x*width} ${line.b.y*height} ${line.c.x*width} ${line.c.y*height} ${line.d.x*width} ${line.d.y*height}`;
 const baseLines=compositions[kind];
 return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-symbol-canvas" aria-label={zh?`符号长串：${SYMBOL_STUDIES.find(item=>item.id===kind)!.zh}`:`Symbol strands: ${SYMBOL_STUDIES.find(item=>item.id===kind)!.en}`} onPointerDown={pluck} onPointerMove={brush} onPointerLeave={()=>{lastBrush.current=null}}>
  <defs><PrintDefinitions palette={palette}/></defs><Paper width={width} height={height} palette={palette}/>
  <g fill="none" stroke={palette.ink} strokeWidth="1.35" opacity=".38">{baseLines.map((line,i)=><path key={i} ref={n=>{paths.current[i]=n}} d={pathD(line)} strokeDasharray={kind==='write'?'0 5000':undefined}/>)}</g>
  <g filter={palette.id==='bloom'?'url(#lc-pastel-pigment)':undefined}>{defs.flat().map((mark,i)=><g key={`${kind}-${i}`} ref={n=>{refs.current[i]=n}} transform={`translate(${mark.x} ${mark.y}) rotate(${mark.angle})`}>
    {kind==='phrase'&&mark.text&&mark.symbol===Math.floor(mark.source.count*.58)?<text textAnchor="middle" dominantBaseline="middle" fontFamily="LC Serif, Georgia, serif" fontStyle="italic" fontSize={unit*.038} fill={palette.ink}>{zh?'慢一点，再远一点':mark.text}</text>:<g transform={`translate(0 ${-glyphCenter(mark.piece.shape)*(mark.size/75)})`}><Glyph piece={{...mark.piece,size:mark.size/75}} color={palette.compositionColors[(mark.piece.color+mark.line)%palette.compositionColors.length]} palette={palette}/></g>}
   </g>)}</g>
 </svg>;
}

function glyphCenter(shape: Piece['shape']): number {
  switch (shape) {
    case 'arch': return 25;
    case 'bean': return 23;
    case 'clover': return 32.58;
    case 'triangle': return 34;
    case 'star': return 39;
    default: return 38;
  }
}
