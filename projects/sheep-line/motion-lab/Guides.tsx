import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { PenTool } from 'lucide-react';
import { paintInk } from '../playground/ExpressionMachine';
import { PREVIEW_FPS } from '../playground/animation';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { l } from './shared';
import { controls } from './bezier';

const key='sheep-line.motion-lab.guides';
const Guides=createContext({visible:false,toggle:()=>{}});
export function GuideProvider({children}:{children:React.ReactNode}) {
  const [visible,setVisible]=useState(()=>{
    try { return localStorage.getItem(key)==='on'; } catch { return false; }
  });
  function toggle() {
    setVisible(!visible);
    try { localStorage.setItem(key,visible?'off':'on'); } catch { /* Private storage. */ }
  }
  return <Guides.Provider value={{visible,toggle}}>{children}</Guides.Provider>;
}
export function PathToggle() {
  const {visible,toggle}=useContext(Guides);
  const label=l('贝塞尔路径','Bézier paths');
  return <button className="path-toggle" type="button" aria-label={label} aria-pressed={visible}
    title={l('方点是锚点，圆点是控制柄。仅显示，不修改路径。','Squares: anchors. Dots: control handles. Read only.')}
    onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}} onClick={toggle}><PenTool/><span>{label}</span></button>;
}

const ns='http://www.w3.org/2000/svg';
const layers=['spine','arms','handles','anchors','centres'];
// Each guide group inherits exactly the transform of its ink, including
// nested pivots. Reuse the nodes on each tick and never read screen bounds.
type Painter=(...args:[...Parameters<typeof paintInk>,matches?:(id:string)=>boolean])=>void;
const withGuides:Painter=(svg,ink,matches)=>{
  if(svg.firstElementChild?.localName!=='g') {
    const art=document.createElementNS(ns,'g');
    art.classList.add('guide-art');
    svg.replaceChildren(art);
  }
  paintInk(svg.firstElementChild as SVGGElement,ink);
  const visible=matches?ink.filter(part=>matches(part.id)):ink;
  while(svg.childElementCount>visible.length+1) svg.lastElementChild!.remove();
  visible.forEach(({id,d,transform},i)=>{
    let group=svg.children[i+1];
    if(!group) {
      group=document.createElementNS(ns,'g');
      group.setAttribute('class','guides');
      for(const name of layers) {
        const part=document.createElementNS(ns,'path');
        part.classList.add(name);
        group.appendChild(part);
      }
      svg.appendChild(group);
    }
    group.setAttribute('data-part',id);
    group.setAttribute('transform',transform);
    if(group.children[0].getAttribute('d')===d) return;
    const {arms,handles,anchors}=controls(d);
    [d,arms,handles,anchors,anchors].forEach((path,j)=>group.children[j].setAttribute('d',path));
  });
};
const plain:Painter=(svg,ink)=>{
  if(svg.firstElementChild?.localName==='g') svg.replaceChildren();
  paintInk(svg,ink);
};
export function useLabPainter() {return useContext(Guides).visible?withGuides:plain;}

// The same clock drives the gallery, samples and reference strip. Refresh
// paused artwork on a display change without rewinding the playhead.
export function useCardClock(paused:boolean,render:(frame:number,paint:typeof paintInk)=>void) {
  const paint=useLabPainter();
  const tick=(ms:number)=>render(ms*PREVIEW_FPS/1000,paint);
  const clock=useArtClock({active:true,paused,reduced:false,initialTime:0,seek:0,paint:tick});
  useLayoutEffect(()=>tick(clock.current),[paint]);
}
