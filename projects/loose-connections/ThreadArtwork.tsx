import React, { useEffect, useRef, useState } from 'react';
import { Paper, PrintDefinitions } from './Print';
import { weave, type CradleId } from './cradle';
import { Glyph } from './Glyph';
import { FORMATS, type Format, type Motion, type Palette, type Shape } from './score';
import { atDistance, pathLengths, type Point } from './strands/phrase-layout';

type Props = {
  variant: CradleId;
  study: 'cradle' | 'wrap' | 'unwind'; format: Format; palette: Palette; seed: number;
  motion: Motion; speed: number; amount: number; paused: boolean; zh: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>;
  seek: { time: number; revision: number }; onTime: (seconds: number) => void;
};
export const THREAD_DURATION = 12;
const tau = 2 * Math.PI;
const clamp = (x: number, limit = 1) => Math.max(0, Math.min(limit, x));
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const centers: Record<Shape, number> = { arch: 26, bean: 23, clover: 32.58, disc: 38, triangle: 34, star: 39, flower: 38, spark: 38, snowflake: 38 };
function Mark({ shape, size, x, y, angle = 0, color, palette }: Point & { shape: Shape; size: number; angle?: number; color: number; palette: Palette }) {
  return <g transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + size / 76 + ') translate(0 ' + -centers[shape] + ')'}>
    <Glyph piece={{ shape, size: 1, color }} color={palette.compositionColors[color]} palette={palette} />
  </g>;
}

type Scene = { palette: Palette; phase: number; energy: number; seed: number; width: number; height: number };
const posts: [number,number,Shape,number,number][] = [
  [.23,.21,'clover',188,1], [.79,.25,'arch',155,3], [.86,.64,'disc',118,2],
  [.58,.84,'spark',190,1], [.16,.73,'bean',176,0], [.32,.48,'star',84,3], [.65,.46,'disc',56,0],
];
const routes = [[0,2,4,1,3,0],[4,5,1,6,3,5,0,6,2]];
type Pull = Point & { index: number };
function Cradle({ width, height, energy, palette, phase, seed, pull }: Scene & { pull: Pull }) {
  const points = posts.map(([u,v],i) => {
    const a = phase + i * 2.4 + seed, shift = i === pull.index ? 1 : routes.some(path => path.some((k,j) => k === i && (path[j+1] === pull.index || path[j-1] === pull.index))) ? .16 : .035;
    const travel = (i < 5 ? 51 : 142) * energy;
    return { x: 90 + clamp(width*u + Math.sin(a)*travel + pull.x*shift - 90, width-180),
      y: 90 + clamp(height*v + Math.cos(2*a)*travel*.66 + pull.y*shift - 90,height-180) };
  });
  return <>
    {routes.map((route,j) => <g key={j}>
      <polyline points={route.map(i=>points[i].x+','+points[i].y).join(' ')} fill="none" stroke={palette.ink} strokeWidth={j ? 1.6 : 2.1} strokeLinejoin="round" />
      {route.slice(1).map((id,i) => {
        const a=points[route[i]], b=points[id], u=.32+.15*energy*Math.sin(phase+i);
        return <Mark key={i} palette={palette} x={a.x+(b.x-a.x)*u} y={a.y+(b.y-a.y)*u} shape={i%3 ? 'disc':'flower'} color={(i+j+seed)%4} size={i%3 ? 19:49} angle={phase*180/Math.PI} />;
      })}
    </g>)}
    {posts.map(([, ,shape,size,color],i) => <g key={i} data-post={i} className="lc-anchor" transform={'translate('+points[i].x+' '+points[i].y+')'}>
      <circle r={Math.max(size*.56,60)} fill="transparent" data-hit="true" />
      <Mark palette={palette} x={0} y={0} shape={shape} color={(color+seed)%4} size={size} angle={i*31+energy*12*Math.cos(phase+i)} />
      <circle r="6" fill={palette.paper} stroke={palette.ink} strokeWidth="1.5" />
    </g>)}
  </>;
}

function Weave({ variant, width, height, energy, palette, phase, seed, pull }: Scene & { variant: Exclude<CradleId, 'original'>; pull: Pull }) {
  const { pins, edges } = weave(variant, width, height, phase, energy, seed);
  const points = pins.map((pin, i) => {
    const neighbor = edges.some(([a,b]) => (a === i && b === pull.index) || (b === i && a === pull.index));
    const weight = pull.index === i ? 1 : neighbor ? .19 : .025;
    const pad = pin.size * .53 + 9;
    return { ...pin, x: pad + clamp(pin.x + pull.x * weight - pad, width - 2 * pad),
      y: pad + clamp(pin.y + pull.y * weight - pad, height - 2 * pad) };
  });
  return <g data-weave={variant}>
    <g stroke={palette.ink} strokeWidth={variant === 'rosette' ? 1.65 : 2.1} fill="none" strokeLinecap="round">
      {edges.map(([a,b],i) => <line key={i} x1={points[a].x} y1={points[a].y} x2={points[b].x} y2={points[b].y} />)}
    </g>
    {edges.map(([a,b],i) => {
      if (variant === 'rosette' ? i % 2 : variant === 'braid' && i % 3) return null;
      const from = points[a], to = points[b];
      const u = .5 + .16 * energy * Math.sin(phase + i * 1.7);
      return <Mark key={i} palette={palette} x={from.x + (to.x-from.x)*u} y={from.y + (to.y-from.y)*u}
        color={(i+seed+1)%4} size={variant === 'tension' && i%3 === 0 ? 51 : 21}
        shape={variant === 'tension' && i%3 === 0 ? 'flower' : 'disc'} angle={phase*180/Math.PI} />;
    })}
    {points.map((pin,i) => <g key={i} data-post={i} className="lc-anchor" transform={'translate('+pin.x+' '+pin.y+')'}>
      <circle r={Math.max(54,pin.size*.52)} fill="transparent" data-hit="true" />
      <Mark {...pin} palette={palette} x={0} y={0} />
      <circle r={pin.size > 180 ? 9 : 5} fill={palette.paper} stroke={palette.ink} strokeWidth="1.3" />
    </g>)}
  </g>;
}

// Opposing lobes share a waist until it closes. Both outlines have the same
// tangent at the pinch point, so the split also works in reverse.
function Wrap({ width,height,phase,energy,palette,seed }: Scene) {
  const split = (1-Math.cos(phase))*.5, pinch=ease((split-.1)/.56), apart=ease((split-.66)/.34);
  const waist=285*(1-pinch), offset=apart*(81+25*energy), tilt=18+Math.sin(phase)*energy*11;
  const cluster: [number,number,Shape,number,number][] = [[-85,-71,'clover',245,1],[105,-58,'disc',128,3],[78,99,'arch',226,0],[-122,118,'spark',99,2],[182,29,'disc',43,1]];
  return <g transform={'translate('+width/2+' '+height/2+') rotate('+(height>width?tilt:tilt-90)+')'}>
    {[0,1].map(side=>{
      const radius=306+energy*12*Math.sin(phase*2+side), shoulder=pinch*155, neck=(1-pinch)*110;
      const d='M '+(-waist)+' 0 C '+(-waist-shoulder)+' '+(-neck)+' '+(-radius)+' -116 '+(-radius)+' -254 C '+(-radius)+' -636 '+radius+' -636 '+radius+' -254 C '+radius+' -116 '+(waist+shoulder)+' '+(-neck)+' '+waist+' 0';
      return <g key={side} transform={'rotate('+side*180+') translate(0 '+-offset+')'}>
        <path d={d} stroke={palette.ink} strokeWidth="2.5" fill="none" />
        <g transform={'translate(0 -265) rotate('+(Math.sin(phase+side)*energy*25+side*92)+')'}>
          {cluster.map(([x,y,shape,size,color],i)=><Mark key={i} palette={palette} x={x} y={y} shape={side && !i?'star':shape} size={size} angle={i*23+energy*17*Math.cos(phase+i)} color={(color+side+seed)%4} />)}
        </g>
        <circle cy={-540.5} r="12" fill={palette.compositionColors[(side+seed)%4]} />
      </g>;
    })}
  </g>;
}

// One route runs out of a flower, across the loose lead and into a star.
// Move a constant length of thread along it, rather than crossfading shapes.
function winding(seed: number) {
  const spiral = (side: number) => Array.from({length: 1801},(_,i)=>{
    const u=i/1800, a=(u-1)*tau*(side?9:11)+Math.PI/2;
    const petals=side?7:4;
    const r=(14+266*u)*(1-.18*Math.cos(petals*(a-Math.PI/2)+seed*.6*(1-ease((u-.85)/.15))));
    return {x:(side?1:-1)*(64+r*Math.cos(a)),y:(side?1:-1)*(327-r*Math.sin(a))};
  });
  const first=spiral(0),last=spiral(1).reverse(), a=first.at(-1)!, b=last[0];
  const bridge=Array.from({length:99},(_,i)=>{
    const t=(i+1)/100, u=1-t;
    return {x:u**3*a.x+3*u*u*t*(a.x+195)+3*u*t*t*(b.x-195)+t**3*b.x,y:a.y+(b.y-a.y)*ease(t)};
  });
  const points=[...first,...bridge,...last],lengths=pathLengths(points);
  return { points,lengths,total:lengths.at(-1)!,d:'M'+points.map(p=>p.x.toFixed(2)+' '+p.y.toFixed(2)).join('L') };
}
function Unwind({width,height,phase,energy,seed,palette}: Scene) {
  const {points,lengths,total,d}=React.useMemo(()=>winding(seed),[seed]);
  const progress=.5-.5*Math.cos(phase), length=total*.505, start=(total-length)*progress;
  const ink=palette.compositionColors[(1+seed)%4];
  return <g transform={'translate('+width/2+' '+height/2+') rotate('+((height>width?0:-90)+energy*6*Math.sin(phase))+')'}>
    <path d={d} fill="none" stroke={ink} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={length+' '+total} strokeDashoffset={-start} />
    {[0,1].map((u,i)=><Mark key={i} {...atDistance(points,lengths,start+u*length)} palette={palette} size={62} shape={i===0?'spark':'clover'} angle={phase*180/Math.PI} color={(seed+(i?3:2))%4} />)}
  </g>;
}

const Background = React.memo(Paper);
export function ThreadArtwork({study,variant,format,palette,seed,motion,speed,amount,paused,zh,svgRef,seek,onTime}:Props) {
  const {width,height}=FORMATS[format];
  const [time,setTime]=useState(0), [pull,setPull]=useState<Pull>({index:-1,x:0,y:0});
  const drag=useRef<(Point & {id:number}) | null>(null);
  const clock=useRef(0);
  useEffect(() => {
    drag.current = null;
    setPull({ index: -1, x: 0, y: 0 });
  }, [variant, format]);
  useEffect(()=>{clock.current=seek.time;setTime(seek.time);},[seek]);
  useEffect(()=>{
    if(paused) return;
    let frame=0,last=0,reported=-1;
    function tick(stamp:number){
      const dt=last?Math.min(.05,(stamp-last)/1000):0;
      last=stamp;
      clock.current=(clock.current+dt*speed)%THREAD_DURATION;
      setTime(clock.current);
      if(!drag.current) setPull(p=>p.index<0?p:Math.hypot(p.x,p.y)<.2?{index:-1,x:0,y:0}:{...p,x:p.x*Math.exp(-dt*6),y:p.y*Math.exp(-dt*6)});
      if(Math.floor(clock.current*10)!==reported){reported=Math.floor(clock.current*10);onTime(clock.current);}
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[paused,speed,onTime]);
  const t=tau*time/THREAD_DURATION;
  const phase=motion==='wave'?t+.24*Math.sin(t*3):motion==='breathe'?t-.65*Math.sin(t):t;
  const scene={width,height,palette,phase,energy:amount/100,seed:seed%12};

  return <svg ref={svgRef} viewBox={'0 0 '+width+' '+height} className="lc-canvas lc-experiment-canvas" aria-label={zh?'绳与形':'Thread and form'}
    onPointerDown={e=>{
      const node=(e.target as Element).closest('[data-post]');if(!node || drag.current) return;
      const index=Number(node.getAttribute('data-post')),rect=e.currentTarget.getBoundingClientRect();
      drag.current={x:e.clientX-(index===pull.index?pull.x*rect.width/width:0),y:e.clientY-(index===pull.index?pull.y*rect.height/height:0),id:e.pointerId};
      e.currentTarget.setPointerCapture(e.pointerId);setPull(p=>p.index===index?p:{index,x:0,y:0});
    }} onPointerMove={e=>{
      const d=drag.current;if(!d||d.id!==e.pointerId)return;
      const rect=e.currentTarget.getBoundingClientRect();
      setPull(p=>({...p,x:(e.clientX-d.x)*width/rect.width,y:(e.clientY-d.y)*height/rect.height}));
    }} onLostPointerCapture={()=>{drag.current=null;}}>
    <defs><PrintDefinitions palette={palette}/></defs>
    <Background width={width} height={height} palette={palette}/>
    <g filter={palette.id==='bloom'?'url(#lc-pastel-pigment)':undefined}>
      {study === 'cradle' && (variant === 'original' ? <Cradle {...scene} pull={pull} /> : <Weave variant={variant} {...scene} pull={pull} />)}
      {study === 'wrap' && <Wrap {...scene} />}
      {study === 'unwind' && <Unwind {...scene} />}
    </g>
  </svg>;
}
