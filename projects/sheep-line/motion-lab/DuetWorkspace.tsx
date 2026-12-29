import React, { useRef, useState, useMemo } from 'react';
import { ArrowLeft, ArrowUpRight, Repeat2, ScanLine } from 'lucide-react';
import { PREVIEW_FPS } from '../playground/animation';
import { Detail } from './Detail';
import { PathToggle, useCardClock } from './Guides';
import { duetStudy } from './duet';
import { lang, l, url, Pose, shelfNumber } from './shared';

export const duet=duetStudy(lang==='zh');
const [full,...cuts]=duet.clips;
export function DuetCover({paused}:{paused:boolean}) {
  const preview=useRef<SVGSVGElement>(null);
  useCardClock(paused,(frame,paint)=>paint(preview.current!,full.draw((frame+144)%full.duration)));
  return <article data-study="duet">
    <a className="study-cover" href={url(duet)}>
      <div className="stage"><span>{shelfNumber.duet}</span><svg viewBox="0 0 268 268" ref={preview} aria-hidden="true"/></div>
      <div className="study-title"><h3>{duet.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Repeat2/>1 {l('个循环','loop')}<ScanLine/>{cuts.length} {l('个片段','phrases')}<span>{(full.duration/PREVIEW_FPS).toFixed(2)} s</span></div>
    </a>
    <div className="shortcuts">{cuts.map(c=><a key={c.id} href={url(duet,c)}>
      <Pose clip={c} frame={c.poses[Math.floor(c.poses.length/2)].frame}/>{c.title}<small>{c.duration}f</small>
    </a>)}</div>
  </article>;
}

export function DuetWorkspace({clipId}:{clipId:string|null}) {
  const [b,setB]=useState(()=>new URLSearchParams(location.search).get('version')==='b');
  const [camera,setCamera]=useState(true), [leap,setLeap]=useState(0);
  const design=useMemo(()=>duetStudy(lang==='zh',{camera,leap}),[camera,leap]);
  const study=b?design:duet, clip=study.clips.find(c=>c.id===clipId)??study.clips[0];
  const complete=clip.id==='full';
  function compare(next:boolean) {
    const target=new URL(location.href);
    if(next) target.searchParams.set('version','b');else target.searchParams.delete('version');
    history.replaceState(history.state,'',target);setB(next);
  }
  const versions=<div className="duet-versions">
    <button aria-pressed={!b} onClick={()=>compare(false)}>A · {l('参考还原','Reference')}</button>
    <button aria-pressed={b} onClick={()=>compare(true)}>B · {l('运动设计','Motion')}</button>
  </div>;
  const settings=b&&<>
    <label><input type="checkbox" checked={camera} onChange={e=>setCamera(e.target.checked)}/>{l('镜头跟随','Camera')}</label>
    {['full','flight','vault'].includes(clip.id)&&<div className="timing">
      <label htmlFor="leap">{l('腾跃高度','Jump height')}<output>{leap>0?'+':''}{leap}</output></label>
      <input type="range" min={-100} max={100} id="leap" value={leap} onChange={e=>setLeap(e.target.valueAsNumber)}/>
    </div>}
  </>;
  const header=<header className="lab-top">
    <div><a href={url()}><ArrowLeft/>Motion Lab</a><span>/</span><h1>{duet.title} · {shelfNumber.duet}</h1></div>
    <nav><PathToggle/><a href={url(study)} aria-current={complete?'page':undefined}><Repeat2/>{l('完整演绎','Full take')}</a>
      <a href={url(study,complete?study.clips[1]:clip)} aria-current={!complete?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  return <Detail {...{study,clip,header,versions,settings}} onReset={()=>{setCamera(true);setLeap(0);}}/>;
}
