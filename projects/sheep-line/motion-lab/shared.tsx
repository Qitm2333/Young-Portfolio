import React from 'react';
import type { Clip, Study } from './studies';

export const lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'zh';
export const l=(zh:string,en:string)=>lang==='zh'?zh:en;
export function url(study?:Study,clip?:Clip) {
  const query=new URLSearchParams({lang});
  if(study) query.set('study',study.id);
  if(clip) query.set('clip',clip.id);
  return `?${query}`;
}
export function Pose({study,clip,frame,amount=0}:{study:Study;clip:Clip;frame:number;amount?:number}) {
  const ink=clip.variation?.draw(frame,amount) ?? study.shotDrawing(clip.shot,frame);
  return <svg className="pose" viewBox="0 0 268 268" aria-hidden="true">
    {ink.map(p=><path key={p.id} d={p.d} transform={p.transform}
      fill={p.stroke?'none':'currentColor'} stroke={p.stroke?'currentColor':'none'} strokeWidth={p.stroke} strokeLinecap="round"/>)}</svg>;
}
