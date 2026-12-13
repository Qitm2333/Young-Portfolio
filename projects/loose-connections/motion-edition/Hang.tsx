import React, { useState } from 'react';
import { DEFAULT_OPENING_SPEED } from '../spanMotion';
import { Shuffle } from 'lucide-react';
import { isOpenFrame, clipFps, distanceTiming, lookingUpTiming } from '../distanceClip';
import { DistanceTimeline, useDistanceClip } from './DistanceTimeline';
import { HangingSpace } from '../HangingSpace';
import type { DepthWords } from '../hanging/DepthWords';
import { HangingStudies } from '../hanging/HangingStudies';
import { DEFAULT_PHYSICS, WIND_CONTROLS } from '../hanging/physics';
import { defaultStudyWind, WILLOW_ENDPOINT_MASS, WILLOW_WIND_SCALE } from '../hanging/settings';
import { slider, StudioBoard, useStudio } from './Studio';
import { defaultSettings, HANGING_VARIATIONS } from '../hanging/variations';
import { ORIGINAL, PALETTES, randomStrand, type Motion } from '../score';
import { printDefaults, Tools } from './Board';
import { folioTop, folioBottom } from './TogetherFlow';

const scenes = HANGING_VARIATIONS.filter(item => item.id === 'original' || item.id === 'depth' || item.id === 'below' || item.id === 'grow' || item.id === 'willow');
type Scene = typeof scenes[number]['id'];
const motions = ['breeze', 'wave', 'breathe'] as const;
const seek = { time: 0, revision: 0 };
const palette = PALETTES[0];

const folios = {
  distance: 'Distance', below: 'Looking Up',
  grow: 'Becoming', willow: 'Willow',
} as const;

export type FolioLayout = keyof typeof folios;

function HangCaption({layout}: {layout: FolioLayout}) {
  const title = folios[layout];
  return <svg className="lc-canvas hang-caption" viewBox="0 0 1080 1440" pointerEvents="none" role="img" aria-label={`Connection, ${title}`}>
    <g fill={palette.ink} opacity=".58" fontSize="21">
      <text x="90" y="94" textAnchor="start">Connection</text>
      <text x="990" y="94" textAnchor="end">{title}</text>
    </g>
    {layout === 'willow' && <circle cx="540" cy={folioTop} r="8" fill={palette.colors[0]}/>}
    <circle cx="90" cy={folioBottom} r="5" fill={palette.colors[0]}/>
    {(layout === 'distance' || layout === 'willow') && <circle cx="540" cy={folioBottom} r="7" fill={palette.colors[2]}/>}
    <circle cx="990" cy={folioBottom} r="5" fill={palette.colors[2]}/>
  </svg>;
}

function defaults(id: Scene, lettering = false) {
  const wind = defaultStudyWind(id);
  const settings = defaultSettings(id);
  if (id === 'depth') {
    Object.assign(settings, { angle: 16.5, focus: 230, depth: 22, mist: 100 });
    if (lettering) settings.nearBlur = false;
    Object.assign(wind, { strength: 100, windTurbulence: 100, windDirect: 0, windAzimuth: 0, windScale: 3 });
  } else if (id === 'below') {
    Object.assign(settings, { rotation: 10, facing: 25, focus: 175, depth: 68, mist: 18, nearBlur: false });
    if (lettering) Object.assign(settings, { focus: 100, depth: 50, mist: 100, facing: 15 });
  }
  if (id === 'willow' && lettering) Object.assign(settings, { focus: 0, depth: 26, mist: 87, nearBlur: true });
  if (id === 'grow') {
    settings.growthRate = 3;
    Object.assign(wind, { strength: 100, windTurbulence: 100, windDirect: 0 });
  }
  const mistRange = id === 'below' && lettering ? 285 : 500;
  return { settings, wind, closedRotation: id === 'depth' && lettering ? 4.5 : 6, spinSpread: 100, endMass: WILLOW_ENDPOINT_MASS, mistRange, speed: 1, rise: 0, motion: 'breeze' as Motion, strands: ORIGINAL.slice(0,5), seed: 0 };
}

type Typography = { layout: FolioLayout; apex?: React.RefObject<SVGCircleElement | null>; topInset: number; moveFoot?: (progress:number) => void; lettering: DepthWords; controls: React.ReactNode; dots: React.ReactNode; reset: () => void };
export default function Hang({lang, typography}: {lang: 'en' | 'zh'; typography?: Typography}) {
  const [scene, choose] = useState(() => {
    const id = typography ? (typography.layout === 'distance' ? 'depth' : typography.layout) : new URLSearchParams(location.search).get('hanging');
    return scenes.find(s => s.id === id) ?? scenes[0];
  });
  const [studies, setStudies] = useState(() => ({ original: defaults('original'), depth: defaults('depth', !!typography), below: defaults('below', !!typography), grow: defaults('grow'), willow: defaults('willow', !!typography) }));
  const [ready, setReady] = useState<boolean>();
  const { id } = scene;
  const {playing,play,print,setPrint,label,zh,background,board} = useStudio(lang,typography?.layout ?? id,typography ? 'layout' : 'hanging');
  const showWords = !!typography && id === 'willow';
  const distance = typography?.layout === 'distance';
  const hasTimeline = distance || typography?.layout === 'below';
  const timing = typography?.layout === 'below' ? lookingUpTiming : distanceTiming;
  const clip = useDistanceClip(hasTimeline, playing, play);
  const [manualOpen, setOpen] = useState(showWords);
  const open = clip.active ? isOpenFrame(clip.frame, timing) : manualOpen;
  const defaultOpeningSpeed = distance ? .3 : DEFAULT_OPENING_SPEED;
  const [openingSpeed, setOpeningSpeed] = useState(defaultOpeningSpeed);
  const [gatherSpeed, setGatherSpeed] = useState(defaultOpeningSpeed);
  const [drag, setDrag] = useState(1);
  const toggle = () => {
    if (clip.active) { clip.toggle(); return; }
    play(true); setOpen(!open);
  };
  const action = clip.active ? (playing ? label('Pause clip','暂停片段') : label('Play clip','播放片段')) : showWords ? (open ? label('Hide words','隐藏文字') : label('Show words','显示文字'))
    : id === 'grow' ? (open ? label('Pull back','抽回') : label('Grow','生长')) : open ? label('Gather','合并') : label('Open','展开');
  const rotating = id === 'depth' || id === 'below';
  const study = studies[id];
  const { settings, wind, speed, rise, motion, strands, seed } = study;
  const update = (patch: Partial<typeof study>) => setStudies(prev => ({...prev, [id]: {...prev[id], ...patch}}));

  function remix(index?: number) {
    update({ seed: seed+1, strands: strands.map((s,i) => index === undefined || index === i ? randomStrand(seed+1,i) : s) });
  }
  const props = {
    format: 'portrait' as const, palette, strands, rise, motion, speed, paused: !playing, zh,
    physics: { ...DEFAULT_PHYSICS, ...wind, ...(id === 'willow' ? {endMass:study.endMass} : {}) }, wind: wind.strength, onReady: setReady, onRemix: remix,
  };
  const artwork = (
    <StudioBoard {...board} clipTime={clip.active ? clip.frame / clipFps : undefined} overlay={typography && <HangCaption layout={typography.layout} />}>
        {id === 'original' ? <HangingSpace {...props} /> :
          <HangingStudies {...props} lettering={typography?.lettering} key={id} bake={clip.request} clipFrame={clip.active ? clip.frame : undefined} variation={id} settings={settings} seek={seek}
            aperture={typography ? {topInset:typography.topInset, apex:typography.apex, open, moveFoot:typography.moveFoot, speed:openingSpeed, gatherSpeed:id === 'depth' ? gatherSpeed : undefined, closedRotation:study.closedRotation, spinSpread:study.spinSpread, drag, toggle, action} : undefined}
            levelRings={id === 'below'} overheadMistRange={id === 'below' ? study.mistRange : undefined}
            onTime={() => {}} onAnchorDrag={() => play(true)} />}
        {typography?.dots}
        {ready === false && <span role="status">{label('Loading scene…', '正在加载场景…')}</span>}
    </StudioBoard>
  );
  return <>
    {hasTimeline ? <div className="clip-stage">{artwork}<DistanceTimeline timing={timing} clip={clip} zh={zh}/></div> : artwork}
    <aside className="hang-controls">
      {typography ? typography.controls : <div className="wave-modes hang-scenes" role="group" aria-label={label('Hanging study', '悬挂类型')}>
        {scenes.map(s => <button key={s.id} aria-pressed={s.id === id} onClick={() => choose(s)}>
          <small>{s.number}</small>{s[lang]}
        </button>)}
      </div>}
      {!typography && background}
      <section>
        <Tools label={label} playing={playing} play={clip.active ? clip.toggle : play} settings={print} set={setPrint}
          onReset={() => { if (clip.active) clip.select(false); if (typography) { typography.reset(); setOpen(showWords); setOpeningSpeed(defaultOpeningSpeed); setGatherSpeed(defaultOpeningSpeed); setDrag(1); } update(defaults(id, !!typography)); setPrint(printDefaults); }}>
          {typography && !clip.active && <button className="flow-toggle" onClick={toggle} aria-expanded={open}>{action}</button>}
          <button title={label('Remix', '重新组合')} aria-label={label('Remix', '重新组合')} onClick={() => remix()}><Shuffle /></button>
        </Tools>
        <div className="hang-options" role="group" aria-label={label('Movement','运动方式')}>
          {motions.map((m,i) => <button key={m} aria-pressed={m === motion} onClick={() => update({motion:m})}>
            {(zh ? ['随风','波浪','呼吸'] : ['Breeze','Wave','Breathe'])[i]}
          </button>)}
        </div>
        {typography && rotating && <>
          {slider(id === 'depth' ? label('Opening speed','展开速度') : label('Open / gather speed','开合速度'),openingSpeed,id === 'depth' ? .2 : .5,1.5,.05,'×',setOpeningSpeed)}
          {id === 'depth' && slider(label('Gather speed','收拢速度'),gatherSpeed,.2,1.5,.05,'×',setGatherSpeed)}
          {slider(label('Air drag','空气阻力'),drag,0,2,.05,'×',setDrag)}
        </>}
        {slider(label('Tempo','节奏'),speed,.2,2,.1,'×',speed => update({speed}))}
        {id === 'grow' && slider(label('Growth speed','生长速度'),settings.growthRate,.2,3,.1,'×',growthRate => update({settings:{...settings,growthRate}}))}
        {id === 'willow' && slider(label('Endpoint mass','末端小球质量'),study.endMass,.25,10,.25,'×',endMass => update({endMass}))}
        {id === 'original' ? slider(label('Hang points','挂点起伏'),rise,0,100,1,'%',rise => update({rise})) : rotating && <>
          {slider(label('Rotation','旋转速度'),settings.rotation,-10,10,.1,'×',rotation => update({settings:{...settings, rotation}}))}
          {typography && <>
            {slider(label('Closed rotation','收拢转速'),study.closedRotation,-10,10,.1,'×',closedRotation => update({closedRotation}))}
            {slider(label('Spin spread','外摆强度'),study.spinSpread,0,200,1,'%',spinSpread => update({spinSpread}))}
          </>}
          {slider(label('Facing','迎镜倾向'),settings.facing,0,100,1,'%',facing => update({settings:{...settings, facing}}))}
        </>}
      </section>
      {(rotating || showWords) && <section>
        <h2>{label('Camera','镜头')}</h2>
        {id === 'depth' && <>
          <div className="hang-options" role="group" aria-label={label('View', '视角')}>
            {[16.5,-10,35].map((angle,i) => <button key={angle} aria-pressed={settings.angle === angle} onClick={() => update({settings:{...settings,angle}})}>
              {(zh ? ['正视','低视角','高视角'] : ['Front','From below','From above'])[i]}
            </button>)}
          </div>
          {slider(label('View angle','视角角度'),settings.angle,-45,45,.5,'°',angle => update({settings:{...settings,angle}}))}
        </>}
        {slider(label('Focus plane','焦平面'),settings.focus,showWords ? -950 : -450,450,5,'',focus => update({settings:{...settings,focus}}))}
        {slider(label('Defocus','景深模糊'),settings.depth,0,100,1,'%',depth => update({settings:{...settings,depth}}))}
        {slider(label('Mist','雾感'),settings.mist,0,100,1,'%',mist => update({settings:{...settings,mist}}))}
        {id === 'below' && slider(label('Mist range','雾层范围'),study.mistRange,50,500,5,'',mistRange => update({mistRange}))}
        <div className="details"><label><input type="checkbox" checked={settings.nearBlur} onChange={e=>update({settings:{...settings,nearBlur:e.target.checked}})} />{label('Foreground blur','前景失焦')}</label></div>
      </section>}
      <section>
        <h2>{label('Wind','风场')}</h2>
        {slider(label('Wind strength','总风力'),wind.strength,0,100,1,'%',strength => update({wind:{...wind,strength}}))}
        {WIND_CONTROLS.filter(c => c.key !== 'windRadial' || id === 'below').map(c =>
          slider(c[lang],wind[c.key],c.min,id === 'willow' && c.key === 'windScale' ? WILLOW_WIND_SCALE.max : c.max,c.step,c.unit,n => update({wind:{...wind,[c.key]:n}})))}
      </section>
      {typography && background}
    </aside>
  </>;
}
