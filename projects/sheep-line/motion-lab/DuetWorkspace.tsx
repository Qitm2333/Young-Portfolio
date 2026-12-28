import React, { useRef } from 'react';
import { ArrowLeft, ArrowUpRight, Repeat2, ScanLine } from 'lucide-react';
import { PREVIEW_FPS } from '../playground/animation';
import { Detail } from './Detail';
import { PathToggle, useCardClock } from './Guides';
import { duetStudy } from './duet';
import { lang, l, url, Pose } from './shared';

export const duet=duetStudy(lang==='zh');
const [full,...cuts]=duet.clips;
export function DuetCover({paused}:{paused:boolean}) {
  const preview=useRef<SVGSVGElement>(null);
  useCardClock(paused,(frame,paint)=>paint(preview.current!,full.draw((frame+144)%full.duration)));
  return <article data-study="duet">
    <a className="study-cover" href={url(duet)}>
      <div className="stage"><span>05</span><svg viewBox="0 0 268 268" ref={preview} aria-hidden="true"/></div>
      <div className="study-title"><h3>{duet.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Repeat2/>1 {l('个循环','loop')}<ScanLine/>{cuts.length} {l('个片段','phrases')}<span>{(full.duration/PREVIEW_FPS).toFixed(2)} s</span></div>
    </a>
    <div className="shortcuts">{cuts.map(c=><a key={c.id} href={url(duet,c)}>
      <Pose clip={c} frame={c.poses[Math.floor(c.poses.length/2)].frame}/>{c.title}<small>{c.duration}f</small>
    </a>)}</div>
  </article>;
}

export function DuetWorkspace({clipId}:{clipId:string|null}) {
  const clip=cuts.find(c=>c.id===clipId)??full;
  const header=<header className="lab-top">
    <div><a href={url()}><ArrowLeft/>Motion Lab</a><span>/</span><h1>{duet.title} · 05</h1></div>
    <nav><PathToggle/><a href={url(duet)} aria-current={clip===full?'page':undefined}><Repeat2/>{l('完整演绎','Full take')}</a>
      <a href={url(duet,clip===full?cuts[0]:clip)} aria-current={clip!==full?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  return <Detail study={duet} clip={clip} header={header}/>;
}
