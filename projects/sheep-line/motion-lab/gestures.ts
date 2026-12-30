import type { XY } from '../playground/idleShape';
import type { Cubic, Ink } from '../playground/lineFlow';
import { channel } from './channel';
import type { Take, TimingTrack } from './studies';

export type Label = [zh:string,en:string];
export type Key = [frame:number,value:number];
export type Cue = [frame:number,zh:string,en:string];
export type Gesture = Take & { cover:number };
export const xy=([x,y]:XY)=>`${+x.toFixed(3)} ${+y.toFixed(3)}`;
export const place=(x:number,y:number,angle=0,sx=1,sy=sx)=>`translate(${xy([x,y])}) rotate(${+angle.toFixed(3)}) scale(${xy([sx,sy])})`;
export const pen=(id:string,d:string,stroke?:number,transform='',color?:string):Ink=>({id,d,stroke,transform,color});
export const ellipse=(x:number,y:number,w:number,h=w)=>{
  const a=.552285*w,b=.552285*h;
  return `M${x+w} ${y} C${x+w} ${y+b} ${x+a} ${y+h} ${x} ${y+h} C${x-a} ${y+h} ${x-w} ${y+b} ${x-w} ${y} C${x-w} ${y-b} ${x-a} ${y-h} ${x} ${y-h} C${x+a} ${y-h} ${x+w} ${y-b} ${x+w} ${y} Z`;
};
// A continuous cubic chain, specified as a start and groups of handle / handle / end.
export function chain(points:XY[]):Cubic[] {
  const curves:Cubic[]=[];
  for(let i=0;i<points.length-1;i+=3) curves.push([points[i],points[i+1],points[i+2],points[i+3]]);
  return curves;
}
export function stroke(points:XY[]) {
  return `M${xy(points[0])}`+points.slice(1).map((p,i)=>(i%3?' ':' C')+xy(p)).join('');
}
export const ease=(keys:Key[])=>(f:number)=>channel(f,...keys);
export type Lane = [label:Label,source:Key[]|((frame:number,amount:number)=>number),keys?:Key[]];
type Parts=Record<string,[title:Label,...tracks:Lane[]]>;
// The first row for each part is its overview. Only real authored channels
// expose keys; secondary responses are evaluated from the same rig as the art.
export function gesture(zh:boolean,id:string,name:Label,cover:number,cues:Cue[],knob:Label,
  draw:(f:number,amount:number)=>Ink[],parts:Parts):Gesture {
  const lang=zh?0:1,duration=cues.at(-1)![0];
  const timing:TimingTrack[]=[],partTiming:Take['partTiming']={};
  for(const [part,[label,...lanes]] of Object.entries(parts)) {
    const tracks=lanes.map(([label,source,keys]):TimingTrack=>{
      const title=label[lang];
      if(Array.isArray(source)) return {title,frames:source.map(k=>k[0]),value:ease(source)};
      const value=(f:number,a=0)=>source(f,a);
      return keys?{title,frames:keys.map(k=>k[0]),value}:{title,frames:[],computed:true,range:[0,duration],value};
    });
    partTiming[part]={title:label[lang],tracks};
    timing.push({...tracks[0],part,title:label[lang]+' · '+tracks[0].title});
  }
  return {id,title:name[lang],cover,group:'loop',duration,poses:cues.map(([frame,cn,en])=>({frame,title:zh?cn:en})),
    draw:f=>draw(f,0),variation:{label:knob[lang],draw},partTiming,
    timing:timing.length===1?partTiming[timing[0].part!].tracks.map(t=>({...t,part:timing[0].part})):timing};
}
