import React, { useMemo } from 'react';
import type { Ink } from '../playground/lineFlow';
import type { Take } from './studies';
import { l } from './shared';

// The point being traced is a property of the drawing, not of a screen
// bounding box (which would wobble when a letter rotates or a lid closes).
type Anchor='pivot'|'nib'|'middle'|'tip'|'glyph'|'bridge';
type Point={x:number;y:number};
function anchor(study:string,clip:string,id:string):Anchor {
  if(['one','ok','bloom','accent'].includes(id)) return 'pivot';
  if(id==='script'||id==='fleece') return 'nib';
  if(study==='duet') return ['k','i','d','z'].includes(id)?'glyph':'pivot';
  if(study==='pollinate') return id==='ribbon'?'nib':'pivot';
  if(id.startsWith('eye-')) return 'pivot';
  if(study==='expression' && id==='main' && (clip==='catch'||clip==='release')) return 'bridge';
  if(id==='tip') return 'tip';
  if((study==='writing' && id==='main' && clip!=='face') || clip==='organic') return 'nib';
  return 'middle';
}
const glyphs:Record<string,[number,number]>={k:[45,-53],i:[16.65,-33],d:[41.7,-53],z:[38,-34]};
function locator(kind:Anchor) {
  // Detached SVG geometry uses the same transform order as the painted ink,
  // including nested rotations, close-up framing and the moving camera.
  const probe=document.createElementNS('http://www.w3.org/2000/svg','path');
  return (part:Ink):Point=>{
    probe.setAttribute('transform',part.transform);
    const matrix=probe.transform.baseVal.consolidate()?.matrix;
    let point:Point={x:0,y:0};
    if(kind==='glyph') {
      const [x,y]=glyphs[part.id];point={x,y};
    } else if(kind==='nib') {
      // All nib strokes end in an absolute coordinate pair. Reading it
      // avoids flattening the entire scroll on every sample of a redraw.
      const [x,y]=part.d.trim().split(/[ ,]+/).slice(-2).map(Number);
      point={x,y};
    } else if(kind!=='pivot') {
      let d=part.d;
      if(kind==='bridge') {
        // The upper half becomes 'arch' when the bridge splits. Follow the
        // lower segment even on the frames where they are a single path.
        const nodes=(part as Ink & {nodes?:{at:number[]}[]}).nodes;
        if(nodes?.length===3) d='M'+nodes[1].at.join(' ')+d.slice(d.lastIndexOf('C'));
      }
      probe.setAttribute('d',d);
      const length=probe.getTotalLength();
      if(kind==='tip') {
        // Closed nose cap: average opposed positions, not the seam of the path.
        for(let i=0;i<12;i++) {
          const p=probe.getPointAtLength(length*i/12);point.x+=p.x/12;point.y+=p.y/12;
        }
      } else point=probe.getPointAtLength(length/2);
    }
    return new DOMPoint(point.x,point.y).matrixTransform(matrix);
  };
}
function trace(study:string,clip:Take,focus:string,amount:number,start:number,end:number) {
  const kind=anchor(study,clip.id,focus),locate=locator(kind);
  const ids=study==='duet'&&focus==='core'?['left','right']:[focus];
  const pick=(ink:Ink[],id:string)=>{
    const part=ink.find(p=>p.id===id)??(study==='duet'&&(id==='left'||id==='right')?ink.find(p=>p.id==='core'):undefined);
    return part?locate(part):null;
  };
  const step=end-start>120?4:end-start>50?2:1;
  const tightTurns=study==='pollinate' && clip.group==='original' && (focus==='ribbon'||focus==='dot');
  const detail=tightTurns || focus==='script' || focus==='fleece' || (study==='duet' && end-start<=120)?4:1;
  const lanes=ids.map(id=>({id,d:'',dots:'',samples:[] as string[],length:0,start:null as Point|null,prev:null as Point|null,lastDot:null as Point|null}));
  // Only selection, geometry and inspection bounds invalidate the trace.
  // A missing mark breaks the path. Never draw a chord across a cut.
  for(let f=start;f<=end;f+=1/detail) {
    const ink=clip.variation?.draw(f,amount)??clip.draw(f);
    const lens=clip.camera?.(f);
    for(const lane of lanes) {
      const at=pick(ink,lane.id);
      // Undo each sample's lens once. During playback project the entire
      // trail through ONE lens, just like a curve painted on the stage.
      const p=at && lens?{x:(at.x-lens.x)/lens.zoom,y:(at.y-lens.y)/lens.zoom}:at;
      if(p) {
        const xy=`${p.x.toFixed(3)} ${p.y.toFixed(3)}`;
        lane.start??=p;
        const command=(lane.prev?'L':'M')+xy;
        if(lane.prev) lane.length+=Math.hypot(p.x-lane.prev.x,p.y-lane.prev.y);
        lane.d+=command;
        lane.samples.push(command);
        if((f-start)%step===0 && (!lane.lastDot||Math.hypot(p.x-lane.lastDot.x,p.y-lane.lastDot.y)>.08)) {
          lane.dots+=`M${xy}h0`;lane.lastDot=p;
        }
      }
      else lane.samples.push('');
      lane.prev=p;
    }
  }
  const dense=end-start>100&&lanes.some(lane=>lane.length>330);
  return {kind,step,lanes,dense,paint:(layer:SVGGElement,ink:Ink[],frame:number)=>{
    const trail=layer.previousElementSibling!;
    const lens=clip.camera?.(frame);
    if(lens) trail.setAttribute('transform',`translate(${lens.x} ${lens.y}) scale(${lens.zoom})`);
    else trail.removeAttribute('transform');
    lanes.forEach(({id,samples},i)=>{
      const p=pick(ink,id),marker=layer.children[i];
      if(dense) {
        const now=Math.round((frame-start)*detail);
        const recent=samples.slice(Math.max(0,now-14*detail),now+10*detail+1).join('').replace(/^L/,'M');
        trail.querySelector(`[data-recent="${id}"]`)!.setAttribute('d',recent);
      }
      marker.setAttribute('visibility',p?'visible':'hidden');
      if(p) marker.setAttribute('transform',`translate(${p.x} ${p.y})`);
    });
  }};
}
export function useTrajectory(study:string,clip:Take,focus:string|undefined,amount:number,start:number,end:number) {
  return useMemo(()=>focus?trace(study,clip,focus,amount,start,end):null,[study,clip,focus,amount,start,end]);
}
type Trace=ReturnType<typeof trace>;
export function traceLabel({kind,step}:Trace) {
  const name=kind==='nib'?l('笔尖','Nib'):kind==='middle'||kind==='bridge'?l('线中点','Midpoint'):
    kind==='pivot'?l('轴心','Pivot'):l('中心','Centre');
  return l(`${name}轨迹 · 每 ${step}f 一点，菱形为起点，橙点为当前帧。`,`${name} · ${step}f dots, diamond: start, orange: now.`);
}
export function Trajectory({path,marker}:{path:Trace;marker:React.RefObject<SVGGElement|null>}) {
  return <svg className="motion-trace" viewBox="0 0 268 268" aria-hidden="true" data-step={path.step} data-dense={path.dense}>
    <g data-trail>
      {path.lanes.map(({d,dots,id,start})=><g key={id} data-trace={id}>
        <path className="trace-under" d={d}/><path className="trace-line" d={d}/><path className="trace-dots" d={dots}/>
        {start&&<path className="trace-start" d="M0 -2.8L2.8 0 0 2.8 -2.8 0Z" transform={`translate(${start.x} ${start.y})`}/>}
      </g>)}
      {path.dense&&path.lanes.map(({id})=><path key={id} data-recent={id}/>)}
    </g>
    <g ref={marker}>{path.lanes.map(({id})=><g key={id} data-now={id}>
      <circle r="3.1"/><circle r="1.6"/>
    </g>)}</g>
  </svg>;
}
