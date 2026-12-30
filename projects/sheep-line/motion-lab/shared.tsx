import React from 'react';
import type { Take, BreakdownStudy } from './studies';

export const lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'zh';
export const l=(zh:string,en:string)=>lang==='zh'?zh:en;
export const notion={id:'notion',title:'Notion AI'};
// Shelf numbers are local to each collection. URLs always use the stable id.
export const shelfNumber={notion:'01',behaviour:'02',pollinate:'03',duet:'04'};
export { notionNumber } from './studies';
export function url(study?:Pick<BreakdownStudy,'id'|'version'>,clip?:Take) {
  const query=new URLSearchParams({lang});
  if(study) query.set('study',study.id);
  if(study?.version) query.set('version',study.version);
  if(clip) query.set('clip',clip.id);
  return `?${query}`;
}
export function Pose({clip,frame,amount=0}:{clip:Take;frame:number;amount?:number}) {
  const ink=clip.variation?.draw(frame,amount) ?? clip.draw(frame);
  return <svg className="pose" data-ink={clip.id} viewBox="0 0 268 268" aria-hidden="true">
    {ink.map(p=><path key={p.id} color={p.color} d={p.d} transform={p.transform}
      fill={p.stroke?'none':'currentColor'} stroke={p.stroke?'currentColor':'none'} strokeWidth={p.stroke} strokeLinecap="round"/>)}</svg>;
}
