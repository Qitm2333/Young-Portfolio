import React, {useMemo, useState} from 'react';
import { Shuffle } from 'lucide-react';
import { HangingStudies } from '../hanging/HangingStudies';
import type { MotionControl } from '../hanging/MotionAperture';
import { defaultSettings } from '../hanging/variations';
import { DEFAULT_PHYSICS } from '../hanging/physics';
import { defaultStudyWind } from '../hanging/settings';
import { ORIGINAL, PALETTES, randomStrand } from '../score';
import { printDefaults, Tools } from './Board';
import { slider, StudioBoard, useStudio, type Language } from './Studio';

const scenes = [
  {number:'01', id:'jellyfish', en:'Jellyfish', zh:'水母', spin:10, wind:46},
  {number:'02', id:'kite', en:'Kite', zh:'风筝', spin:0, wind:68},
  {number:'05', id:'swarm', en:'Swarm', zh:'聚散', spin:8, wind:55},
] as const;
type Scene = typeof scenes[number];
const seek = {time:0, revision:0};
const defaults = (scene: Scene) => ({speed:.65, reach:100, pulse:150, waveRate:1, wind:scene.wind as number, spin:scene.spin as number, drag:1, seed:0});
function strandsFor(id: MotionControl['id'], seed: number) {
  return Array.from({length:14},(_,i)=>{
    const strand = seed ? randomStrand(seed,i) : ORIGINAL[i % ORIGINAL.length];
    const tail = id === 'kite' && i % 4 === 1;
    const count = id === 'kite' ? (tail ? 8 + i % 3 : 2) : id === 'jellyfish' && i >= 8 ? 3 : 4;
    const scale = id === 'kite' ? (tail ? .73 : .88) : 1;
    const pieces = Array.from({length:count},(_,j)=>{
      const p = strand.pieces[j % strand.pieces.length];
      return {...p,size:p.size*scale};
    });
    return {...strand,pieces};
  });
}
export default function HangMotion({lang}:{lang:Language}) {
  const [scene,choose] = useState(()=>scenes.find(s=>s.id===new URLSearchParams(location.search).get('layout')) ?? scenes[0]);
  const {id} = scene;
  const {board, tools, label, zh, playing, play, setPrint, background} = useStudio(lang,id,'layout');
  const [studies,setStudies] = useState<Partial<Record<Scene['id'],ReturnType<typeof defaults>>>>({});
  const values = studies[id] ?? defaults(scene);
  const update = (patch:Partial<typeof values>) => setStudies(prev=>({...prev,[id]:{...values,...patch}}));
  const {speed,reach,pulse,waveRate,wind,spin,drag,seed} = values;
  const [open,setOpen] = useState(true);
  const [revision,restart] = useState(0);
  const [failed,setFailed] = useState(false);
  const strands = useMemo(()=>strandsFor(id,seed),[id,seed]);
  const kite = id === 'kite';
  const anchorX = kite ? -.58 : 0, topInset = kite ? 1080 : 270;
  const action = open ? label('Gather','收拢') : label('Open','展开');
  const toggle = () => {setOpen(v=>!v);play(true);};
  const remix = () => update({seed:seed+1});
  const settings = {...defaultSettings('below'), angle:0, rotation:spin, facing:24, focus:175, depth:42, mist:21};
  const physics = {...DEFAULT_PHYSICS,...defaultStudyWind('below'),windDirect:kite ? 82 : 5,
    windAzimuth:kite ? 180 : 0, windRadial:38, windScale:1.6};
  return <>
    <StudioBoard {...board}>
      <HangingStudies key={id+revision} variation="below" format="portrait" palette={PALETTES[0]} strands={strands}
        levelRings rise={0} wind={wind} motion="breeze" speed={1} paused={!playing} zh={zh} physics={physics}
        settings={settings} seek={seek} onTime={()=>{}} onAnchorDrag={()=>play(true)} onReady={ready=>setFailed(!ready)} onRemix={remix}
        choreography={{id,anchorX,waveRate,reach:reach/100,pulse:pulse/100}}
        aperture={{topInset,open,speed,closedRotation:spin*.55,spinSpread:100,drag,toggle,action}} />
      <svg className="lc-canvas" viewBox="0 0 1080 1440" pointerEvents="none" aria-hidden="true">
        <circle cx={540*(1+anchorX)} cy={topInset} r="8" fill={PALETTES[0].colors[0]}/>
        <circle cx="540" cy="1228" r="7" fill={PALETTES[0].colors[2]}/>
      </svg>
      {failed && <span role="status">{label('WebGL unavailable','WebGL 不可用')}</span>}
    </StudioBoard>
    <aside className="hang-controls">
      <div className="wave-modes hang-scenes" role="group" aria-label={label('Motion','动态形态')}>
        {scenes.map(s=><button key={s.id} aria-pressed={id===s.id} onClick={()=>{if(s!==scene){choose(s);setOpen(true);}}}>
          <small>{s.number}</small>{s[lang]}</button>)}
      </div>
      <section>
        <Tools {...tools} onReset={()=>{update(defaults(scene));setOpen(true);setPrint(printDefaults);restart(n=>n+1);}}>
          <button className="flow-toggle" aria-expanded={open} onClick={toggle}>{action}</button>
          <button aria-label={label('Remix','重新组合')} title={label('Remix','重新组合')} onClick={remix}><Shuffle/></button>
        </Tools>
        {slider(label('Opening speed','开合速度'),speed,.3,1.4,.05,'×',speed=>update({speed}))}
        {slider(label('Reach','舒展幅度'),reach,50,120,1,'%',reach=>update({reach}))}
        {slider(label('Pulse','律动'),pulse,0,150,1,'%',pulse=>update({pulse}))}
        {slider(label('Wave speed','波速'),waveRate,.2,2,.05,'×',waveRate=>update({waveRate}))}
        {slider(label('Rotation','旋转速度'),spin,-10,10,.5,'',spin=>update({spin}))}
        {slider(label('Wind strength','风力'),wind,0,100,1,'%',wind=>update({wind}))}
        {slider(label('Air drag','空气阻力'),drag,0,2,.05,'×',drag=>update({drag}))}
      </section>
      {background}
    </aside>
  </>;
}
