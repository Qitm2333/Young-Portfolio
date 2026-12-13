import React, { useCallback, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { PhraseStrandArtwork } from '../PhraseStrandArtwork';
import { SlackFeedArtwork } from '../SlackFeedArtwork';
import type { CordStyle } from '../SpoolStrandArtwork';
import { feedControls } from '../SlackFeedControls';
import { DEFAULT_PHYSICS, WIND_CONTROLS } from '../hanging/physics';
import { defaultStudyWind, WILLOW_ENDPOINT_MASS, WILLOW_WIND_SCALE } from '../hanging/settings';
import { STRAND_FONTS, STRAND_ACCENTS, initialFont, initialAccent, type StrandFont, type StrandAccent } from '../strands/fonts';
import { SYMBOL_STUDIES, type StrandMode } from '../strands/studies';
import { DEFAULT_SLACK_FEED, slackCycleDuration, slackPlayer, type SlackFeedState } from '../strands/SlackFeedSimulation';
import { clipFps, clipFrames } from '../distanceClip';
import { FolioCaption } from './FolioCaption';
import { DistanceTimeline, useDistanceClip } from './DistanceTimeline';
import { useVectorClip } from './VectorClip';
import { FORMATS, PALETTES } from '../score';
import { Tools, printDefaults } from './Board';
import { slider, StudioBoard, useStudio, type Language } from './Studio';

const scenes = SYMBOL_STUDIES.filter(s=>s.id !== 'slack');
const seek = {time:0,revision:0};
const defaultWords = 'a little room to grow';
const defaultRates = { phrase: 1, spool: 1.5 };
const fineCord: CordStyle = { mode: 'fine', width: .85, opacity: 55 };
export default function Strand({lang, filament = false}: {lang: Language; filament?: boolean}) {
  const [id, choose] = useState<'phrase'|'spool'>(()=>filament || new URLSearchParams(location.search).get('strand')==='spool' ? 'spool' : 'phrase');
  const [cord, setCord] = useState(fineCord);
  const {board, background, tools, label, zh, playing, play, setPrint} = useStudio(lang,id,'strand');
  const [text, setText] = useState(defaultWords);
  const [font, setFont] = useState<StrandFont>(()=>initialFont(null));
  const [accent, setAccent] = useState<StrandAccent>(()=>initialAccent(null));
  const [fontScale, setFontScale] = useState(1);
  const [seed, setSeed] = useState(0);
  const [mode, setMode] = useState<StrandMode>('scroll');
  const [wind, setWind] = useState(()=>defaultStudyWind('willow'));
  const [rates, setRates] = useState(defaultRates);
  const [settings, setSettings] = useState({...DEFAULT_SLACK_FEED});
  const [guides, setGuides] = useState(false);
  const [revision, restart] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const phrase = id==='phrase';
  const remix = () => setSeed(s=>s+1);
  const common = {format:'portrait' as const, transparent:true, palette:PALETTES[0], zh, svgRef, seek, onTime:()=>{}, paused:!playing, speed:1, rate:rates[id]};
  const print = {seed,text,font,accent,fontScale,cord:filament ? cord : undefined};
  const clip = useDistanceClip(filament, playing, play);
  const rate = rates.spool;
  const bake = useCallback(function* () {
    const {width,height} = FORMATS.portrait;
    const sample = slackPlayer(width,height,settings,rate);
    const duration = slackCycleDuration(rate);
    const frames: SlackFeedState[] = [];
    for (let i = 0; i < clipFrames; i++) {
      // The player mutates one state. Snapshot each absolute sample, not a RAF delta.
      frames.push(structuredClone(sample(duration * i / clipFrames)));
      yield i + 1;
    }
    return frames;
  }, [settings,rate]);
  const pose = useVectorClip('filament', JSON.stringify(['filament-v1',settings,rate,clipFrames]), clip.request, clip.frame, bake);
  function reset() {
    if (clip.active) clip.select(false);
    if (filament) setCord(fineCord);
    setRates({...rates,[id]:defaultRates[id]}); setPrint(printDefaults); setSeed(0);
    if (phrase) { setMode('scroll'); setWind(defaultStudyWind('willow')); }
    else { setSettings({...DEFAULT_SLACK_FEED}); setGuides(false); }
    restart(n=>n+1); play(true);
  }
  const artwork = (
    <StudioBoard {...board} clipTime={clip.active ? clip.frame / clipFps : undefined} overlay={filament && <FolioCaption title="Strand" />}>
      {phrase ? <PhraseStrandArtwork {...common} {...print} key={revision} study="phrase" mode={mode} motion="breeze" amount={62}
        physics={{...DEFAULT_PHYSICS,...wind,endMass:WILLOW_ENDPOINT_MASS}} wind={wind.strength} onRemix={remix} /> :
        <SlackFeedArtwork {...common} key={revision} cached={pose} clipFrame={clip.active ? clip.frame : undefined} print={print} softLight={false} settings={settings} guides={guides} />}
    </StudioBoard>
  );
  return <>
    {filament ? <div className="clip-stage">{artwork}<DistanceTimeline clip={clip} timing={[]} zh={zh} /></div> : artwork}
    <aside className="hang-controls">
      {filament ? <section>
        <h2>{label('Feed & unravel','推出与抽离')}</h2>
        <div className="hang-options" role="group" aria-label={label('Thread','线条')}>
          {(['ends','fine','off'] as const).map((mode,i)=><button key={mode} aria-pressed={cord.mode===mode}
            onClick={()=>setCord({...cord,mode})}>{(zh ? ['首尾','细线','无线'] : ['Ends','Fine','None'])[i]}</button>)}
        </div>
        {cord.mode !== 'off' && <>
          {slider(label('Line weight','线宽'),cord.width,.25,1.75,.05,'',width=>setCord({...cord,width}))}
          {slider(label('Line opacity','线条不透明度'),cord.opacity,0,100,1,'%',opacity=>setCord({...cord,opacity}))}
        </>}
      </section> : <div className="wave-modes" role="group" aria-label={label('Strand study','符号串类型')}>
        {scenes.map(s=><button key={s.id} aria-pressed={s.id===id} onClick={()=>choose(s.id)}><small>{s.number}</small>{s[lang]}</button>)}
      </div>}
      {background}
      <section>
        <Tools {...tools} play={clip.active ? clip.toggle : play} onReset={reset}>
          <button title={label('Remix','重新组合')} aria-label={label('Remix','重新组合')} onClick={remix}><Shuffle /></button>
        </Tools>
        {phrase && <div className="hang-options">
          <button aria-pressed={mode==='scroll'} onClick={()=>setMode('scroll')}>{label('Follow the curve','沿曲线滚动')}</button>
          <button aria-pressed={mode==='turbulence'} onClick={()=>setMode('turbulence')}>{label('Turbulent cord','湍流波动')}</button>
        </div>}
        {(!phrase || mode==='scroll') && slider(phrase ? label('Scroll rate','滚动速度') : label('Feed / pull rate','推出与抽离速度'),rates[id],.2,phrase?2:4,.1,'×',v=>setRates({...rates,[id]:v}))}
      </section>
      <section className="strand-type">
        <h2>{label('Words in the strand','串中的文字')}</h2>
        <input aria-label={label('Words in the strand','串中的文字')} type="text" value={text} maxLength={160} onChange={e=>setText(e.target.value)} />
        <div>
          <label>{label('Typeface','正文字体')}<select value={font} onChange={e=>setFont(e.target.value as StrandFont)}>{STRAND_FONTS.map(f=><option key={f.id} value={f.id}>{zh?f.name:f.en}</option>)}</select></label>
          <label>{label('Script accent','花体混排')}<select value={accent} onChange={e=>setAccent(e.target.value as StrandAccent)}>{STRAND_ACCENTS.map(f=><option key={f.id} value={f.id}>{zh?f.name:f.en}</option>)}</select></label>
        </div>
        {slider(label('Type size','字号'),fontScale,.65,1.5,.05,'×',setFontScale)}
      </section>
      {phrase && mode==='turbulence' && <section>
        <h2>{label('Willow wind field','柳枝风场')}</h2>
        {slider(label('Wind strength','总风力'),wind.strength,0,100,1,'%',strength=>setWind({...wind,strength}))}
        {WIND_CONTROLS.filter(c=>c.key!=='windRadial').map(c=>slider(c[lang],wind[c.key],c.min,c.key==='windScale'?WILLOW_WIND_SCALE.max:c.max,c.step,c.unit,n=>setWind({...wind,[c.key]:n})))}
      </section>}
      {!phrase && <section>
        <h2>{label('Cord','绳子')}</h2>
        {feedControls.map(c=>slider(c[lang],settings[c.key],c.min,c.max,c.step,'',n=>setSettings({...settings,[c.key]:n})))}
        <div className="details">
          <label><input type="checkbox" checked={settings.clamped} onChange={e=>setSettings({...settings,clamped:e.target.checked})}/>{label('Clamp','夹持')}</label>
          <label><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/>{label('Guides','辅助线')}</label>
        </div>
      </section>}
    </aside>
  </>;
}
