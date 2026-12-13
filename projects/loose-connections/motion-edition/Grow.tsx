import React, { useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { FreeArtwork } from '../FreeArtwork';
import { DEFAULT_GROWTH } from '../free/GrowthSimulation';
import { PALETTES } from '../score';
import { Tools, printDefaults } from './Board';
import { slider, StudioBoard, useStudio, type Language } from './Studio';

const growDefaults = { ...DEFAULT_GROWTH, rate: 5, softness: 100, density: 150 };
const controls = [
  { key: 'rate', zh: '分裂速度', en: 'Division rate', min: .2, max: 5, step: .1, unit: '×' },
  { key: 'attraction', zh: '向心吸引', en: 'Inward pull', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'softness', zh: '柔软程度', en: 'Softness', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'density', zh: '生长密度', en: 'Density', min: 0, max: 150, step: 1, unit: '%' },
] as const;
const seek = { time: 0, revision: 0 };
export default function Grow({lang}: {lang: Language}) {
  const {board, background, tools, label, zh, playing, play, setPrint} = useStudio(lang,'multiply');
  const [settings, setSettings] = useState(growDefaults);
  const [seed, setSeed] = useState(0);
  const [lettering, setLettering] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const [revision, restart] = useState(0);
  function reset() {
    setSettings(growDefaults); setSeed(0); setLettering(true); setPrint(printDefaults);
    restart(n=>n+1); play(true);
  }
  return <>
    <StudioBoard {...board}>
      <FreeArtwork key={revision} transparent brisk lettering={lettering} format="portrait" palette={PALETTES[0]} seed={seed}
        speed={1} paused={!playing} zh={zh} settings={settings} seek={seek} onTime={()=>{}} svgRef={svgRef} onInteract={()=>play(true)} />
    </StudioBoard>
    <aside className="hang-controls">
      {background}
      <section>
        <Tools {...tools} onReset={reset}>
          <button title={label('Remix','重新组合')} aria-label={label('Remix','重新组合')} onClick={()=>{ setSeed(s=>s+1); play(true); }}><Shuffle /></button>
        </Tools>
        {controls.map(c=>slider(c[lang],settings[c.key],c.min,c.max,c.step,c.unit,n=>setSettings({...settings,[c.key]:n})))}
        <div className="details"><label><input type="checkbox" checked={lettering} onChange={e=>setLettering(e.target.checked)} />{label('Letters','字母')}</label></div>
      </section>
    </aside>
  </>;
}
