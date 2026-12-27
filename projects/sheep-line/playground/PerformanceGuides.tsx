import React, { useRef } from 'react';
import { limits, idleDrawing, motionValue, type Channel, type IdleRig, type MotionKey } from './idleRig';
import type { Values } from './idleMix';

type Props = { channel: Channel; rig: IdleRig; values: Values; frame: number; checkpoint: () => void;
  select: (frame: number) => void; change: (value: number) => void };
type Drag = { point: DOMPoint; value: number; changed: boolean };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo,Math.min(hi,n));
function local(e: React.PointerEvent<SVGGElement>) { return new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse()); }
function objectPoint(x:number,y:number,rotation:number,scale:number,dx:number,dy:number): [number,number] {
  const a=rotation*Math.PI/180, sx=dx*scale, sy=dy*scale;
  return [134+x+sx*Math.cos(a)-sy*Math.sin(a),134+y+sx*Math.sin(a)+sy*Math.cos(a)];
}

// The selected channel decides what the canvas reveals: spatial transform
// trajectories for PSR, neighboring contours for expression/shape parameters.
export function PerformanceGuides({ channel, rig, values, frame, checkpoint, select, change }: Props) {
  const root = useRef<SVGGElement>(null), drag = useRef<Drag | null>(null);
  const keys = rig[channel] ?? [{frame:0,value:channel==='scale'?1:0,ease:'smooth' as const},{frame:120,value:channel==='scale'?1:0,ease:'smooth' as const}];
  const { min,max } = limits(channel,!!rig.look);
  const [hx,hy] = channel === 'lift' ? [135,125-values.lift]
    : channel === 'tilt' ? [135+76*Math.sin(values.tilt*Math.PI/180),125-76*Math.cos(values.tilt*Math.PI/180)]
    : channel === 'blink' ? [112,102+values.blink*.24]
    : channel === 'press' ? [105,125-values.press*.24]
    : channel === 'look' ? [135+values.look*.43,107]
    : channel === 'pitch' ? [145,90+values.pitch*.28]
    : channel === 'x' ? objectPoint(values.x,values.y,values.rotation,values.scale,0,0)
    : channel === 'y' ? objectPoint(values.x,values.y,values.rotation,values.scale,0,0)
    : channel === 'rotation' ? objectPoint(values.x,values.y,values.rotation,values.scale,0,-78)
    : objectPoint(values.x,values.y,values.rotation,values.scale,48,0);
  const prev = [...keys].reverse().find(k => k.frame < frame), next = keys.find(k => k.frame > frame);
  const ghosts = [prev,next].filter((key): key is MotionKey => !!key);
  const targets = channel === 'blink' ? ['eye-left','eye-right'] : channel === 'press' ? ['brow']
    : channel === 'lift' || channel === 'tilt' || ['x','y','rotation','scale'].includes(channel) ? []
    : channel === 'pitch' ? ['main','tip'] : ['brow','main','tip','eye-left','eye-right'];
  const ghostNodes = ghosts.flatMap(k => idleDrawing({ ...values,[channel]:motionValue(keys,k.frame) },rig.shape,rig.blinkDesign)
    .filter(d=>targets.includes(d.id)).map(d=><path key={`${k.frame}-${d.id}`} d={d.d} transform={d.transform} className="pose-ghost" stroke={d.stroke ? 'currentColor' : undefined} strokeWidth={d.stroke} fill={d.stroke ? 'none' : 'currentColor'} />));
  const pathPoints = keys.map(k => {
    const at=channel==='lift' ? [135,125-k.value] : channel==='x' ? objectPoint(k.value,values.y,values.rotation,values.scale,0,0)
      : channel==='y' ? objectPoint(values.x,k.value,values.rotation,values.scale,0,0)
      : channel==='scale' ? objectPoint(values.x,values.y,values.rotation,k.value,48,0)
      : objectPoint(values.x,values.y,k.value,values.scale,0,-78);
    return at;
  });
  const path = pathPoints.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
  function down(e: React.PointerEvent<SVGCircleElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    e.stopPropagation(); root.current?.setPointerCapture(e.pointerId);
    drag.current = { point:local(e as unknown as React.PointerEvent<SVGGElement>), value:values[channel], changed:false };
  }
  function move(e: React.PointerEvent<SVGGElement>) {
    const d=drag.current;
    if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const p=local(e); let value:number;
    if(channel==='tilt') value=Math.atan2(p.x-135,125-p.y)*180/Math.PI;
    else if(channel==='lift') value=d.value+d.point.y-p.y;
    else if(channel==='blink') value=d.value+(d.point.y-p.y)*100/25;
    else if(channel==='look') value=d.value+(p.x-d.point.x)*200/86;
    else if(channel==='press') value=d.value+(d.point.y-p.y)*220/53;
    else if(channel==='pitch') value=d.value+(p.y-d.point.y)*130/36;
    else if(channel==='x') value=d.value+(p.x-d.point.x);
    else if(channel==='y') value=d.value+(p.y-d.point.y);
    else if(channel==='scale') value=d.value+(p.x-d.point.x)/48;
    else value=d.value+(p.x-d.point.x)*360/(Math.PI*156);
    value=clamp(value,min,max);
    if (!d.changed) { checkpoint(); d.changed=true; }
    change(value);
  }
  const arc=`M${135+76*Math.sin(-15*Math.PI/180)} ${125-76*Math.cos(-15*Math.PI/180)} A76 76 0 0 1 ${135+76*Math.sin(15*Math.PI/180)} ${125-76*Math.cos(15*Math.PI/180)}`;
  const objectArc=`M${objectPoint(values.x,values.y,values.rotation,values.scale,0,-78).join(' ')} A78 78 0 1 1 ${objectPoint(values.x,values.y,values.rotation,values.scale,0,78).join(' ')}`;
  return <g ref={root} className="performance-guides" onPointerMove={move} onLostPointerCapture={()=>{drag.current=null;}}>
    {['lift','tilt','x','y'].includes(channel) && <><path className="motion-path" d={channel==='tilt'?arc:path} />{keys.map(k=>{const p=channel==='lift'?[135,125-k.value]:channel==='tilt'?[135+76*Math.sin(k.value*Math.PI/180),125-76*Math.cos(k.value*Math.PI/180)]:channel==='x'?objectPoint(k.value,values.y,values.rotation,values.scale,0,0):objectPoint(values.x,k.value,values.rotation,values.scale,0,0);return <circle key={k.frame} className="motion-key" cx={p[0]} cy={p[1]} r="2.2" aria-label={`${k.frame}f`} onClick={()=>select(k.frame)} />})}</>}
    {channel==='rotation' && <><path className="motion-path" d={objectArc}/>{keys.map(k=>{const p=objectPoint(values.x,values.y,k.value,values.scale,0,-78);return <circle key={k.frame} className="motion-key" cx={p[0]} cy={p[1]} r="2.2" onClick={()=>select(k.frame)} />})}</>}
    {channel==='scale' && <><path className="motion-path" d={path}/>{keys.map(k=>{const p=objectPoint(values.x,values.y,values.rotation,k.value,48,0);return <circle key={k.frame} className="motion-key" cx={p[0]} cy={p[1]} r="2.2" onClick={()=>select(k.frame)} />})}</>}
    {ghostNodes}
    {channel==='blink' && <line className="control-stem" x1="112" y1="102" x2="112" y2="127"/>}
    {channel==='press' && <line className="control-stem" x1="105" y1="99" x2="105" y2="151"/>}
    {channel==='look' && <line className="control-stem" x1="92" y1="107" x2="178" y2="107"/>}
    {channel==='pitch' && <line className="control-stem" x1="145" y1="90" x2="145" y2="126"/>}
    {(channel==='x'||channel==='y') && <><line className="control-stem" x1="134" y1="134" x2={channel==='x'?134+values.x:134} y2={channel==='y'?134+values.y:134}/><path className="axis-guide" d="M34 134H234 M134 34V234"/></>}
    {channel==='rotation' && <path className="control-stem" d={objectArc}/>}
    {channel==='scale' && <circle className="control-stem-circle" cx="134" cy="134" r={48*values.scale}/>}
    <circle className="performance-handle" cx={hx} cy={hy} r="5.2" tabIndex={0} role="slider" aria-label={`${channel} ${values[channel]}`} aria-valuemin={min} aria-valuemax={max} aria-valuenow={values[channel]} onPointerDown={down} onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowRight'){e.preventDefault();change(clamp(values[channel]+1,min,max));}else if(e.key==='ArrowDown'||e.key==='ArrowLeft'){e.preventDefault();change(clamp(values[channel]-1,min,max));}}}/>
  </g>;
}
