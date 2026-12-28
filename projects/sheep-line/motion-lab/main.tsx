import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, ArrowUpRight, GitFork, Pause, Play, Repeat2, ScanLine } from 'lucide-react';
import { projectCaseUrl } from '../../../src/data/projectResources';
import { GuideProvider, PathToggle, useCardClock, useLabPainter } from './Guides';
import { MachinePlayer } from '../playground/ExpressionMachine';
import { PREVIEW_FPS } from '../playground/animation';
import { studies, type Study } from './studies';
import { LineWorkspace, LineCover, lines } from './LineWorkspace';
import { TypeCover, TypeWorkspace, typeCase } from './TypeWorkspace';
import { DuetCover, DuetWorkspace, duet } from './DuetWorkspace';
import { Detail } from './Detail';
import { lang, l, url, Pose } from './shared';
import '../playground/expressionMachine.css';
import './style.css';

const params=new URLSearchParams(location.search);
const collection=studies(lang==='zh');
const linePage=params.get('study')===lines.id;
const active=collection.find(s=>s.id===params.get('study'));
const clip=active?.clips.find(c=>c.id===params.get('clip'));
document.documentElement.lang=lang==='zh'?'zh-CN':'en';
const typePage=params.get('study')===typeCase.id;
const duetPage=params.get('study')===duet.id;
const page=duetPage?duet:typePage?typeCase:linePage?lines:active;
document.title=[page?.clips.find(c=>c.id===params.get('clip'))?.title, page?.title, 'Motion Lab', 'Sheep Line'].filter(Boolean).join(' · ');

function Gallery() {
  const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  const previews=useRef<SVGSVGElement[]>([]);
  useCardClock(paused,(frame,paint)=>{
    collection.forEach((s,i)=>{
      const {shot,local}=s.transport.locate(s.offset+frame);
      paint(previews.current[i],s.shotDrawing(shot,local));
    });
  });
  return <div className="gallery">
    <header className="lab-top"><a href={projectCaseUrl('sheep-line')}><ArrowLeft/>Sheep Line</a>
      <nav><PathToggle/><a href={`?lang=${lang==='zh'?'en':'zh'}`} lang={lang==='zh'?'en':'zh-CN'}>{l('English','中文')}</a></nav>
    </header>
    <main className="shelf">
      <h1>Motion Lab</h1>
      <div className="shelf-caption"><h2>{l('动态研究','Motion studies')}</h2>
        <button onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}{paused?l('播放预览','Play previews'):l('暂停预览','Pause previews')}</button>
      </div>
      <div className="collection">{collection.map((s,i)=><article key={s.id} className={s.id}>
        <a className="study-cover" href={url(s)}>
          <div className="stage"><span>{s.number}</span><svg viewBox="0 0 268 268" ref={el=>{if(el) previews.current[i]=el;}} aria-hidden="true"/></div>
          <div className="study-title"><h3>{s.title}</h3><ArrowUpRight/></div>
          <div className="counts"><Repeat2/>{s.states.length} {l('个循环','loops')}<ArrowRight/>{s.clips.length-s.states.length} {l('条过渡','transitions')}<span>{(s.transport.totalFrames/PREVIEW_FPS).toFixed(2)} s</span></div>
        </a>
        <div className="shortcuts">{s.clips.filter(c=>c.shot.to).map(c=><a key={c.id} href={url(s,c)}>
          <Pose clip={c} frame={c.poses[Math.floor(c.poses.length/2)].frame}/>
          {c.title}<small>{c.duration}f</small>
        </a>)}</div>
      </article>)}<LineCover paused={paused}/><TypeCover paused={paused}/><DuetCover paused={paused}/></div>
      <footer>01–02　BUCK / Notion AI　 ·　 03　Motion / {l('线条临摹与原创延展','Reference & original variations')}　 ·　 04　Pollinate / {l('字标临摹','Wordmark study')}　 ·　 05　kidz / {l('双点临摹','Dot duet')}</footer>
    </main>
  </div>;
}
function Workspace({study:s}:{study:Study}) {
  const paintPreview=useLabPainter();
  const header=(detailUrl:string)=><header className="lab-top">
    <div><a href={url()}><ArrowLeft/>Motion Lab</a><span>/</span><h1>{s.title}</h1></div>
    <nav><PathToggle/><a href={url(s)} aria-current={!clip?'page':undefined}><GitFork/>{l('状态关系','Graph')}</a>
      <a href={detailUrl} aria-current={clip?'page':undefined}><ScanLine/>{l('动作拆解','Breakdown')}</a></nav>
  </header>;
  if(clip) return <Detail study={s} clip={clip} header={header(url(s,clip))}/>;
  return <div className="graph"><MachinePlayer {...s} paintPreview={paintPreview}
    header={shot=>header(url(s,s.clips.find(c=>c.shot===shot)))}
    graphHint={l('点节点循环，点箭头播放过渡，点橙色小图拆解动作。','Nodes loop. Arrows play transitions. Orange sketches open breakdowns.')}
    edgePreview={shot=>{
      const entry=s.clips.find(c=>c.shot===shot)!;
      const label=`${l('拆解','Inspect')} · ${entry.title}`;
      return <a href={url(s,entry)} aria-label={label} title={label}>
        <Pose clip={entry} frame={entry.poses[Math.floor(entry.poses.length/2)].frame}/>
      </a>;
    }} sequenceLabel={shot=>shot.length>=40?s.links[shot.from]:''}/></div>;
}
createRoot(document.getElementById('root')!).render(<GuideProvider>{duetPage?<DuetWorkspace clipId={params.get('clip')}/>:typePage?<TypeWorkspace clipId={params.get('clip')}/>:linePage?<LineWorkspace clipId={params.get('clip')}/>:active?<Workspace study={active}/>:<Gallery/>}</GuideProvider>);
