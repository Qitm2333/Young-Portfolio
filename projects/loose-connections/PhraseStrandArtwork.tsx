import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { Paper, PrintDefinitions } from './Print';
import { FORMATS, FORMS, type Piece } from './score';
import type { ArtworkProps } from './TouchArtwork';
import { atDistance, cordSegments, layoutPhrase, pathLengths, type Point, type TextMetrics } from './strands/phrase-layout';

type Word = { text: string; script: boolean };
type Box = TextMetrics & { x: number; y: number };
export function phraseWords(text: string): Word[] {
  // CJK has no spaces: punctuation defines a phrase; split long runs into readable chunks.
  const words = /[\u3400-\u9fff]/.test(text)
    ? text.split(/[，。！？、；,;!?\s]+/u).filter(Boolean).flatMap(run=>run.match(/.{1,6}/gu)??[])
    : text.trim().split(/\s+/u).filter(Boolean);
  return words.map((text,index)=>({text,script:!/[\u3400-\u9fff]/.test(text)&&index%3===2}));
}
const centers: Record<Piece['shape'],number>={arch:25,bean:23,clover:32.58,disc:38,triangle:34,star:39,flower:38,spark:38,snowflake:38};
const polyline=(points:Point[])=>points.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
type Port = { x: number; y: number; dx: number; dy: number };
function connectedCord(segment:Point[],start:Port|undefined,end:Port|undefined,unit:number){
  if(segment.length<6)return polyline([...(start?[start]:[]),...segment,...(end?[end]:[])]);
  const trim=Math.min(7,Math.floor(segment.length/3));
  const inner=segment.slice(start?trim:0,end?-trim:undefined);
  const first=inner[0],next=inner[1],last=inner.at(-1)!,previous=inner.at(-2)!;
  let path=polyline(inner);
  if(start){
    const handle=Math.min(unit*.036,Math.hypot(first.x-start.x,first.y-start.y)*.5),len=Math.hypot(next.x-first.x,next.y-first.y)||1;
    path=`M${start.x} ${start.y} C${start.x+start.dx*handle} ${start.y+start.dy*handle} ${first.x-(next.x-first.x)/len*handle} ${first.y-(next.y-first.y)/len*handle} ${first.x} ${first.y} `+path.replace(/^M[^L]+/,'');
  }
  if(end){
    const handle=Math.min(unit*.036,Math.hypot(last.x-end.x,last.y-end.y)*.5),len=Math.hypot(last.x-previous.x,last.y-previous.y)||1;
    path+=` C${last.x+(last.x-previous.x)/len*handle} ${last.y+(last.y-previous.y)/len*handle} ${end.x-end.dx*handle} ${end.y-end.dy*handle} ${end.x} ${end.y}`;
  }
  return path;
}

export function PhraseStrandArtwork(props: ArtworkProps & { text: string }) {
  const { format, palette, seed, text, svgRef, zh }=props;
  const {width,height}=FORMATS[format],unit=Math.min(width,height);
  const fontSize=unit*.063;
  const words=useMemo(()=>phraseWords(text),[text]);
  const measure=useRef<(SVGTextElement|null)[]>([]);
  const [measured,setMeasured]=useState<{key:string;boxes:Box[]}>({key:'',boxes:[]});
  const measureKey=JSON.stringify([text,format]);
  useLayoutEffect(()=>{
    let alive=true;
    const update=()=>{if(!alive)return;const boxes=words.map((_,i)=>{const b=measure.current[i]?.getBBox();return {x:b?.x??0,y:b?.y??0,width:b?.width??0,height:b?.height??0};});setMeasured({key:measureKey,boxes});};
    Promise.all([document.fonts.load(`italic 300 ${fontSize}px "LC Serif"`),document.fonts.load(`${fontSize*1.16}px "LC Script"`)]).then(update,update);
    return()=>{alive=false;};
  },[measureKey,words,fontSize]);
  const ready=measured.key===measureKey;
  const boxes=ready?measured.boxes:words.map(word=>({x:0,y:-fontSize*.4,width:word.text.length*fontSize*.55,height:fontSize*.8}));
  // A curve is sampled by physical length, so typography and symbols share one ruler.
  const base=useMemo(()=>{
    const anchors=format==='portrait'
      ? [{x:-.08,y:.76},{x:.18,y:.63},{x:.28,y:.40},{x:.46,y:.35},{x:.65,y:.53},{x:.86,y:.44},{x:1.08,y:.23}]
      : [{x:-.08,y:.73},{x:.16,y:.57},{x:.29,y:.32},{x:.47,y:.36},{x:.65,y:.62},{x:.87,y:.49},{x:1.08,y:.24}];
    const points:Point[]=[];
    for(let i=0;i<anchors.length-1;i++)for(let j=0;j<65;j++){
      const t=j/65,t2=t*t,t3=t2*t,p0=anchors[Math.max(0,i-1)],a=anchors[i],b=anchors[i+1],p3=anchors[Math.min(anchors.length-1,i+2)];
      const coordinate=(k:'x'|'y')=>.5*(2*a[k]+(-p0[k]+b[k])*t+(2*p0[k]-5*a[k]+4*b[k]-p3[k])*t2+(-p0[k]+3*a[k]-3*b[k]+p3[k])*t3);
      points.push({x:coordinate('x')*width,y:coordinate('y')*height});
    }
    points.push({x:anchors.at(-1)!.x*width,y:anchors.at(-1)!.y*height});return points;
  },[format,width,height]);
  const baseLengths=useMemo(()=>pathLengths(base),[base]);
  const slots=useMemo(()=>layoutPhrase(baseLengths.at(-1)!,boxes,unit,seed),[baseLengths,measured,measureKey,unit,seed]);
  const extent=slots.reduce((max,slot)=>Math.max(max,slot.end),0);
  // Long content grows the scrollable strand; it is never squeezed into the same gap.
  const span=Math.max(baseLengths.at(-1)!,extent+unit*.10);
  const overflow=Math.max(0,span-baseLengths.at(-1)!);
  const group=useRef<SVGGElement|null>(null),pathGroup=useRef<SVGGElement|null>(null);
  const nodes=useRef<(SVGGElement|null)[]>([]),clock=useRef(0),current=useRef(props);current.current=props;
  const [offset,setOffset]=useState(0);
  useEffect(()=>{clock.current=0;setOffset(0);},[text,format]);
  useEffect(()=>{
    let raf=0,last=0;
    const tick=(stamp:number)=>{
      const c=current.current,dt=last?Math.min(.04,(stamp-last)/1000):0;last=stamp;
      if(!c.paused&&!document.hidden)clock.current+=dt*c.speed;
      const t=clock.current,energy=c.amount/100;
      const points=base.map((p,i)=>{const s=baseLengths[i]/baseLengths.at(-1)!;return{x:p.x+Math.sin(t*.39+s*4)*unit*.005*energy,y:p.y+Math.sin(t*.46-s*5)*unit*.010*energy};});
      const lengths=pathLengths(points);
      // Continue the cord horizontally so long phrases remain reachable by panning.
      if(overflow){const end=points.at(-1)!;let used=0;while(used<overflow){const step=Math.min(8,overflow-used);used+=step;const previous=points.at(-1)!;const next={x:end.x+used,y:end.y+height*.09*(1-Math.cos(used/width*Math.PI*1.3))};points.push(next);lengths.push(lengths.at(-1)!+Math.hypot(next.x-previous.x,next.y-previous.y));}}
      const poses=slots.map(slot=>{
        const at=atDistance(points,lengths,slot.at),before=atDistance(points,lengths,slot.at-3),after=atDistance(points,lengths,slot.at+3);
        let angle=Math.atan2(after.y-before.y,after.x-before.x)*180/Math.PI;
        if(slot.kind==='text')angle=Math.max(-32,Math.min(32,angle));
        return {at,angle};
      });
      const textPorts=slots.flatMap((slot,i)=>{
        if(slot.kind!=='text')return [];
        const {at,angle}=poses[i],radians=angle*Math.PI/180,half=boxes[slot.index].width/2+unit*.007;
        const dx=Math.cos(radians),dy=Math.sin(radians);
        return [{left:{x:at.x-dx*half,y:at.y-dy*half,dx,dy},right:{x:at.x+dx*half,y:at.y+dy*half,dx,dy}}];
      });
      const segments=cordSegments(points,lengths,slots);
      segments.forEach((segment,i)=>{
        // Join at the measured edges rather than leaving a word floating over a gap.
        pathGroup.current?.children[i]?.setAttribute('d',connectedCord(segment,i>0?textPorts[i-1].right:undefined,i<textPorts.length?textPorts[i].left:undefined,unit));
      });
      poses.forEach(({at,angle},i)=>nodes.current[i]?.setAttribute('transform',`translate(${at.x} ${at.y}) rotate(${angle})`));
      group.current?.setAttribute('transform',`translate(${-offset*width} 0)`);
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
  },[base,baseLengths,slots,overflow,offset,width,unit,measured]);
  const textStyle=(word:Word)=>({fontFamily:word.script?'LC Script, cursive':/[\u3400-\u9fff]/.test(word.text)?'Songti SC, Noto Serif CJK SC, serif':'LC Serif, Georgia, serif',fontStyle:word.script||/[\u3400-\u9fff]/.test(word.text)?'normal':'italic',fontWeight:word.script?400:300,fontSize:fontSize*(word.script?1.16:1)} as const);
  const drag=useRef<{x:number;offset:number}|null>(null);
  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-symbol-canvas lc-phrase-canvas" aria-label={zh?'图形短句：'+text:'Symbol phrase: '+text}
    onPointerDown={e=>{if(!overflow)return;drag.current={x:e.clientX,offset};e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(drag.current)setOffset(Math.max(0,Math.min(overflow/width,drag.current.offset+(drag.current.x-e.clientX)/e.currentTarget.getBoundingClientRect().width)));}}
    onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
    <defs><PrintDefinitions palette={palette}/></defs><Paper width={width} height={height} palette={palette}/>
    <g visibility="hidden" aria-hidden="true">{words.map((word,i)=><text key={i} ref={n=>{measure.current[i]=n;}} style={textStyle(word)}>{word.text}</text>)}</g>
    <g ref={group} opacity={ready?1:0} data-phrase-ready={ready}>
      <g ref={pathGroup} fill="none" stroke={palette.ink} strokeWidth="1.35" opacity=".38">{Array.from({length:words.length+1},(_,i)=><path key={i}/>)}</g>
      {slots.map((slot,i)=>{
        const word=words[slot.index],piece=FORMS[(slot.index*3+seed)%FORMS.length];
        return <g key={`${slot.kind}-${slot.index}`} ref={n=>{nodes.current[i]=n;}} data-phrase-kind={slot.kind} data-slot-start={slot.start} data-slot-end={slot.end}>
          {slot.kind==='text'?<text style={textStyle(word)} fill={palette.ink} transform={`translate(${-boxes[slot.index].x-boxes[slot.index].width/2} ${-boxes[slot.index].y-boxes[slot.index].height/2})`}>{word.text}</text>
          :<g transform={`translate(0 ${-centers[piece.shape]*slot.size/75})`}><Glyph piece={{...piece,size:slot.size/75}} color={palette.compositionColors[(slot.index+Math.floor(slot.index/4)+seed)%palette.compositionColors.length]} palette={palette}/></g>}
        </g>;
      })}
    </g>
  </svg>;
}
