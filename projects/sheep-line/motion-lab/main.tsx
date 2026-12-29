import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, ArrowUpRight, GitFork, Layers, Pause, Play, Repeat2, ScanLine } from 'lucide-react';
import { projectCaseUrl } from '../../../src/data/projectResources';
import { GuideProvider, PathToggle, useCardClock, useLabPainter } from './Guides';
import { MachinePlayer } from '../playground/ExpressionMachine';
import { PREVIEW_FPS } from '../playground/animation';
import { studies, type Study } from './studies';
import { LineWorkspace, LineCover, lines } from './LineWorkspace';
import { TypeCover, ComparisonWorkspace, typeCase, GazeCover, gazeCase } from './TypeWorkspace';
import { posters } from './PosterWorkspace';
import { DuetCover, DuetWorkspace, duet } from './DuetWorkspace';
import { Detail } from './Detail';
import { lang, l, url, Pose, shelfNumber, notion } from './shared';
import '../playground/expressionMachine.css';
import './style.css';

const params=new URLSearchParams(location.search);
const collection=studies(lang==='zh');
const series=params.get('study')===notion.id;
const linePage=params.get('study')===lines.id;
const active=collection.find(s=>s.id===params.get('study'));
const clip=active?.clips.find(c=>c.id===params.get('clip'));
document.documentElement.lang=lang==='zh'?'zh-CN':'en';
const comparison=[typeCase,gazeCase].find(s=>s.id===params.get('study'));
const duetPage=params.get('study')===duet.id;
const page=duetPage?duet:comparison===typeCase && params.get('version')===posters.version?posters:comparison??(linePage?lines:active);
document.title=[page?.clips.find(c=>c.id===params.get('clip'))?.title, page?.title, series?notion.title:null, 'Motion Lab', 'Sheep Line'].filter(Boolean).join(' · ');

function Gallery() {
  const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  return <div className="gallery">
    <header className="lab-top"><a href={series?url():projectCaseUrl('sheep-line')}><ArrowLeft/>{series?'Motion Lab':'Sheep Line'}</a>
      <nav><PathToggle/><a href={`?lang=${lang==='zh'?'en':'zh'}${series?'&study='+notion.id:''}`} lang={lang==='zh'?'en':'zh-CN'}>{l('English','中文')}</a></nav>
    </header>
    <main className="shelf">
      <h1>{series?notion.title:'Motion Lab'}</h1>
      <div className="shelf-caption"><h2>{series?l('表情研究','Expression studies'):l('动态研究','Motion studies')}</h2>
        <button onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}{paused?l('播放预览','Play previews'):l('暂停预览','Pause previews')}</button>
      </div>
      <div className={series?'collection notion-series':'collection'}>
        <NotionCards paused={paused}/>
        {series?<GazeCover paused={paused}/>:<><LineCover paused={paused}/><TypeCover paused={paused}/><DuetCover paused={paused}/></>}
      </div>
      <footer>{series?'BUCK / Notion AI':<>{shelfNumber.notion}　BUCK / Notion AI　 ·　 {shelfNumber.behaviour}　Motion / {l('线条临摹与原创延展','Reference & original variations')}　 ·　 {shelfNumber.pollinate}　Pollinate / {l('字标临摹','Wordmark study')}　 ·　 {shelfNumber.duet}　kidz / {l('双点临摹','Dot duet')}</>}</footer>
    </main>
  </div>;
}

function NotionCards({paused}:{paused:boolean}) {
  const previews=useRef<SVGSVGElement[]>([]);
  useCardClock(paused,(frame,paint)=>{
    collection.forEach((s,i)=>{
      const {shot,local}=s.transport.locate(s.offset+frame);
      paint(previews.current[i],s.shotDrawing(shot,local));
    });
    if(!series) {
      const blue=gazeCase.clips[0];
      paint(previews.current[collection.length],blue.draw((frame+185)%blue.duration));
    }
  });
  if(!series) return <article className="notion-cover">
    <a className="study-cover" href={url(notion)}>
      <div className="stage"><span>{shelfNumber.notion}</span>
        <div className="portraits">{[...collection,gazeCase].map((s,i)=><svg key={s.id} viewBox="0 0 268 268"
          ref={el=>{if(el) previews.current[i]=el;}} aria-hidden="true"/>)}</div>
      </div>
      <div className="study-title"><h3>{notion.title}</h3><ArrowUpRight/></div>
      <div className="counts"><Layers/>3 {l('项研究','studies')}<span>BUCK</span></div>
      <div className="series-index">{[...collection,gazeCase].map(s=><span key={s.id}>{s.title}</span>)}</div>
    </a>
  </article>;
  return <>{collection.map((s,i)=><article key={s.id} className={s.id}>
        <a className="study-cover" href={url(s)}>
          <div className="stage"><span>{s.number}</span><svg viewBox="0 0 268 268" ref={el=>{if(el) previews.current[i]=el;}} aria-hidden="true"/></div>
          <div className="study-title"><h3>{s.title}</h3><ArrowUpRight/></div>
          <div className="counts"><Repeat2/>{s.states.length} {l('个循环','loops')}<ArrowRight/>{s.clips.length-s.states.length} {l('条过渡','transitions')}<span>{(s.transport.totalFrames/PREVIEW_FPS).toFixed(2)} s</span></div>
        </a>
        <div className="shortcuts">{s.clips.filter(c=>c.shot.to).map(c=><a key={c.id} href={url(s,c)}>
          <Pose clip={c} frame={c.poses[Math.floor(c.poses.length/2)].frame}/>
          {c.title}<small>{c.duration}f</small>
        </a>)}</div>
      </article>)}</>;
}
function Workspace({study:s}:{study:Study}) {
  const paintPreview=useLabPainter();
  const header=(detailUrl:string)=><header className="lab-top">
    <div><a href={url(notion)}><ArrowLeft/>{notion.title}</a><span>/</span><h1>{s.title} · {s.number}</h1></div>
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
createRoot(document.getElementById('root')!).render(<GuideProvider>{duetPage?<DuetWorkspace clipId={params.get('clip')}/>:comparison?<ComparisonWorkspace study={comparison} clipId={params.get('clip')}/>:linePage?<LineWorkspace clipId={params.get('clip')}/>:active?<Workspace study={active}/>:<Gallery/>}</GuideProvider>);
