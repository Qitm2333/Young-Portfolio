import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, GalleryHorizontal, Pause, Play, ScanLine, Sparkles } from 'lucide-react';
import { PathToggle, useCardClock } from './Guides';
import { PREVIEW_FPS } from '../playground/animation';
import { Detail } from './Detail';
import { lang, l, url, Pose, shelfNumber } from './shared';
import { lineSamples } from './samples';

export const lines=lineSamples(lang==='zh');
const {clips,reference,original,duration,locate}=lines;
const seconds=(frames:number)=>`${(frames/PREVIEW_FPS).toFixed(2)} s`;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export function LineCover({paused}:{paused:boolean}) {
  const preview=useRef<SVGSVGElement>(null);
  useCardClock(paused,(f,paint)=>{
    paint(preview.current!,original.draw((original.cover+f)%original.duration));
  });
  return <article className="behaviour">
    <a className="study-cover" href={url(lines)}>
      <div className="stage"><span>{shelfNumber.behaviour}</span><svg viewBox="0 0 268 268" ref={preview} aria-hidden="true"/></div>
      <div className="study-title"><h3>{lines.title}</h3><ArrowUpRight/></div>
      <div className="counts"><GalleryHorizontal/>3 {l('个临摹','studies')} <Sparkles/>1 {l('个原创','original')}</div>
    </a>
    <div className="shortcuts">{clips.map(c=><a key={c.id} href={url(lines,c)}>
      <Pose clip={c} frame={c.cover}/>{c.title}<small>{c.duration}f</small>
    </a>)}</div>
  </article>;
}

function Samples({reel,onMode}:{reel:boolean;onMode:(r:boolean)=>void}) {
  const [paused,setPaused]=useState(reduced);
  const [current,setCurrent]=useState(reference[0]);
  const cards=useRef<SVGSVGElement[]>([]);
  const player=useRef<SVGSVGElement>(null);
  const progress=useRef<HTMLDivElement>(null);
  useCardClock(paused,(f,paint)=>{
    if(reel) {
      const {clip,local}=locate(f);
      if(current!==clip) setCurrent(clip);
      paint(player.current!,clip.draw(local));
      progress.current!.style.transform=`scaleX(${(f%duration)/duration})`;
    } else {
      clips.forEach((c,i)=>paint(cards.current[i],c.draw((f+c.cover)%c.duration)));
    }
  });
  return <main className="shelf line-shelf">
    <h1>{lines.title}</h1>
    <div className="shelf-caption">
      <div className="sample-mode">
        <button aria-pressed={!reel} onClick={()=>onMode(false)}>{l('并排看','Side by side')}</button>
        <button aria-pressed={reel} onClick={()=>onMode(true)}>{l('原片节奏','Reference timing')}</button>
      </div>
      <button onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}{paused?l('播放预览','Play previews'):l('暂停预览','Pause previews')}</button>
    </div>
    {reel?<div className="line-reel">
      <a className="specimen" href={url(lines,current)}>
        <span>Motion</span><svg ref={player} viewBox="0 0 268 268" data-ink={current.id}/><span>{current.en}</span>
        <div className="progress" ref={progress}/>
      </a>
      <section><h2>{l('原片节奏','Reference timing')}<small>{duration}f　/　{seconds(duration)}</small></h2>
        {reference.map(c=><a key={c.id} aria-current={c===current?'step':undefined} href={url(lines,c)}>
          <Pose clip={c} frame={c.cover}/>{c.title}<small>{c.duration}f</small><ArrowUpRight/>
        </a>)}
        <p>{l('按原片切换三个临摹片段。点动作查看拆解。','Three reference studies with the original cuts. Select a study to inspect it.')}</p>
      </section>
    </div>:<div className="sample-grid">{clips.map((c,i)=><a className="study-cover" key={c.id} href={url(lines,c)}>
      <div className="specimen" data-group={c.group}>
        <span>Motion</span><svg ref={el=>{if(el)cards.current[i]=el;}} viewBox="0 0 268 268" data-ink={c.id}/><span>{c.en}</span>
      </div>
      <div className="study-title"><h3>{c.title}</h3><ArrowUpRight/></div>
      <div className="counts">{c===original?l('原创延展','Original'):l('临摹研究','Reference')}<span>{c.duration}f　/　{seconds(c.duration)}</span></div>
    </a>)}</div>}
    {!reel && <footer>{l('并排预览给生长、拉伸补了循环回程。切到「原片节奏」看原来的剪辑。','Organic and Stretchy include new returns for looping. Reference timing keeps the original cuts.')}</footer>}
  </main>;
}

export function LineWorkspace({clipId}:{clipId:string|null}) {
  const [reel,setReel]=useState(false);
  const clip=clips.find(c=>c.id===clipId);
  const header=<header className="lab-top">
    <div><a href={url()}><ArrowLeft/>Motion Lab</a><span>/</span><h1>{l('研究','Study')} {shelfNumber.behaviour}</h1></div>
    <nav><PathToggle/><a href={url(lines)} aria-current={!clip?'page':undefined}><GalleryHorizontal/>{l('动作样本','Samples')}</a>
      <a href={url(lines,clip??reference[0])} aria-current={clip?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  return clip?<Detail study={lines} clip={clip} header={header}/>:
    <div className="gallery behaviour">{header}<Samples key={String(reel)} reel={reel} onMode={setReel}/></div>;
}
