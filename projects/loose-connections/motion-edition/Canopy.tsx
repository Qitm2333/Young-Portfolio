import React, {useState} from 'react';
import { DEFAULT_OPENING_SPEED } from '../spanMotion';
import {HangingSpace, type HangingOverlay} from '../HangingSpace';
import {DEFAULT_PHYSICS} from '../hanging/physics';
import {defaultStudyWind} from '../hanging/settings';
import {ORIGINAL, PALETTES} from '../score';
import {Tools, printDefaults} from './Board';
import {slider, StudioBoard, useStudio, type Language} from './Studio';

const wind = defaultStudyWind('original');
const physics = {...DEFAULT_PHYSICS, ...wind};
const defaults = {speed:DEFAULT_OPENING_SPEED, spacing:0, drag:1, wind:wind.strength};

type Lettering = {
  id:string; overlay:HangingOverlay; foreground:React.ReactNode; controls:React.ReactNode; reset:()=>void;
};
export default function Canopy({lang, lettering}: {lang:Language; lettering?:Lettering}) {
  const {tools,board,background,playing,label,setPrint,zh} = useStudio(lang,lettering?.id ?? 'canopy',lettering ? 'layout' : 'study');
  const [settings,set] = useState(defaults);
  const initiallyOpen = !lettering;
  const [open,toggle] = useState(initiallyOpen);
  const [ready,setReady] = useState<boolean>();
  const tap = () => toggle(value=>!value);
  const action = open ? label('Gather','合并') : label('Open','展开');
  return <>
    <StudioBoard {...board}>
      <HangingSpace overlay={lettering?.overlay} format="portrait" palette={PALETTES[0]} strands={ORIGINAL} rise={0}
        motion="breeze" speed={1} paused={!playing} zh={zh} physics={physics}
        wind={settings.wind} onReady={setReady} onRemix={tap}
        gather={{spacing:open ? 1 : settings.spacing/100, speed:settings.speed, drag:settings.drag, action, toggle:tap}} />
      {lettering?.foreground}
      {ready === false && <span role="status">{label('Loading scene…','正在加载场景…')}</span>}
    </StudioBoard>
    <aside className="hang-controls">{lettering ? lettering.controls : background}
      <section>
        <Tools {...tools} onReset={()=>{lettering?.reset();set(defaults);toggle(initiallyOpen);setPrint(printDefaults);}}>
          <button className="flow-toggle" onClick={tap} aria-expanded={open}>{action}</button>
        </Tools>
        {slider(label('Opening speed','开合速度'),settings.speed,.5,1.5,.05,'×',speed=>set({...settings,speed}))}
        {slider(label('Gathered spacing','合并间距'),settings.spacing,0,65,1,'%',spacing=>set({...settings,spacing}))}
        {slider(label('Air drag','空气阻力'),settings.drag,0,2,.05,'×',drag=>set({...settings,drag}))}
        {slider(label('Wind strength','总风力'),settings.wind,0,100,1,'%',wind=>set({...settings,wind}))}
      </section>
      {lettering && background}
    </aside>
  </>;
}
