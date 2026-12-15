import React, { useCallback, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { FreeArtwork, type GrowthFrame } from '../FreeArtwork';
import { DEFAULT_GROWTH, GrowthSimulation } from '../free/GrowthSimulation';
import { clipFps, clipFrames } from '../distanceClip';
import { FolioCaption } from './FolioCaption';
import { DistanceTimeline, useDistanceClip } from './DistanceTimeline';
import { useVectorClip } from './VectorClip';
import { PALETTES } from '../score';
import { Tools, printDefaults } from './Board';
import { slider, StudioBoard, useStudio, type Language } from './Studio';

const growDefaults = { ...DEFAULT_GROWTH, rate: 5.5, softness: 100, density: 150 };
const controls = [
  { key: 'rate', zh: '分裂速度', en: 'Division rate', min: .2, max: 6, step: .1, unit: '×' },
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
  const clip = useDistanceClip(true, playing, play);
  const bake = useCallback(function* () {
    const sim = new GrowthSimulation('portrait', seed, lettering, true);
    // Capacity depends on the random shapes and lettering. Measure one complete
    // cycle in solver ticks so even the last contraction fits the take.
    const hz = 120;
    let ticks = 0, growthTicks = 0;
    while (!sim.cycle) {
      if (sim.phase === 'growing') growthTicks = ticks + 1;
      sim.step(1/hz, settings);
      if (++ticks % 8 === 0) yield 0;
    }
    sim.reset();
    // Cut the loop on the rebound of the original seed, before its first split.
    // Keep the division cadence when it fits; give spare time to settling and closure.
    const seedFrames = Math.round(.25 * clipFps);
    const seedTicks = Math.round(seedFrames * hz / clipFps);
    const closeFrame = clipFrames - seedFrames;
    const growthFrames = Math.round((growthTicks - seedTicks) * Math.min(clipFps / hz, closeFrame / (ticks - seedTicks)));
    const frames: GrowthFrame[] = [];
    let tick = 0;
    for (let i = 0; i < clipFrames; i++) {
      if (i === closeFrame) { sim.reset(); tick = 0; }
      const target = i < growthFrames
        ? seedTicks + Math.round(i * (growthTicks - seedTicks) / growthFrames)
        : i < closeFrame
          ? growthTicks + Math.round((i - growthFrames) * (ticks - growthTicks) / (closeFrame - growthFrames))
          : Math.round((i - closeFrame + .5) * seedTicks / seedFrames);
      while (tick < target) {
        sim.step(1/hz, settings);
        if (++tick % 8 === 0) yield i;
      }
      frames.push({time:i / clipFps, cycle:sim.cycle, phase:sim.phase, containerScale:sim.containerScale,
        bodies:sim.bodies.map(({piece,accent,x,y,radius,size,angle,squashX,squashY}) =>
          ({piece,accent,x,y,radius,size,angle,squashX,squashY}))});
      yield i + 1;
    }
    return frames;
  }, [settings,seed,lettering]);
  const pose = useVectorClip('multiply', JSON.stringify(['multiply-v3',seed,lettering,settings,clipFrames]), clip.request, clip.frame, bake);
  function reset() {
    if (clip.active) clip.select(false);
    setSettings(growDefaults); setSeed(0); setLettering(true); setPrint(printDefaults);
    restart(n=>n+1); play(true);
  }
  return <>
    <div className="clip-stage">
      <StudioBoard {...board} clipTime={clip.active ? clip.frame / clipFps : undefined} overlay={<FolioCaption title="Grow" />}>
        <FreeArtwork key={revision} cached={pose} clipFrame={clip.active ? clip.frame : undefined} transparent brisk lettering={lettering} format="portrait" palette={PALETTES[0]} seed={seed}
          speed={1} paused={!playing} zh={zh} settings={settings} seek={seek} onTime={()=>{}} svgRef={svgRef} onInteract={()=>play(true)} />
      </StudioBoard>
      <DistanceTimeline clip={clip} timing={[]} zh={zh} />
    </div>
    <aside className="hang-controls">
      {background}
      <section>
        <Tools {...tools} play={clip.active ? clip.toggle : play} onReset={reset}>
          <button title={label('Remix','重新组合')} aria-label={label('Remix','重新组合')} onClick={()=>{ setSeed(s=>s+1); play(true); }}><Shuffle /></button>
        </Tools>
        {controls.map(c=>slider(c[lang],settings[c.key],c.min,c.max,c.step,c.unit,n=>setSettings({...settings,[c.key]:n})))}
        <div className="details"><label><input type="checkbox" checked={lettering} onChange={e=>setLettering(e.target.checked)} />{label('Letters','字母')}</label></div>
      </section>
    </aside>
  </>;
}
