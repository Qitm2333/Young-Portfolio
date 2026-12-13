import React, {useEffect, useState} from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { SoftLightFilter } from '../Print';
import { initialPaper, PaperPicker, WavePaper, type PaperId } from './WavePaper';
import { printDefaults } from './Board';

const washes = ['base', 'spread', 'sweep'] as const;
type Background = { paper: PaperId; wash: typeof washes[number]; speed: number; density: number; playing: boolean };

function backgroundDefaults(wash: Background['wash'] = 'spread'): Background {
  return { paper: 'air', wash, speed: .65, density: 80, playing: true };
}

function readBackground(wash: Background['wash']): Background {
  const params = new URLSearchParams(location.search);
  const bg = backgroundDefaults(wash);
  if (params.has('paper')) bg.paper = initialPaper();
  bg.wash = washes.find(w => w === params.get('wash')) ?? bg.wash;
  const speed = Number(params.get('paperSpeed'));
  const density = Number(params.get('paperDensity'));
  if (speed >= .1 && speed <= 2) bg.speed = speed;
  if (params.has('paperDensity') && density >= 0 && density <= 100) bg.density = density;
  return bg;
}

export type Language = 'en' | 'zh';
export function slider(name: string, value: number, min: number, max: number, step: number, unit: string, change: (n: number) => void) {
    return <label className="slider" key={name}>{name}
      <input aria-label={name} type="range" min={min} max={max} step={step} value={value} onChange={e => change(e.target.valueAsNumber)} />
      <output>{value}{unit}</output>
    </label>;
  }
export function useStudio(lang: Language, id: string, queryKey?: string, defaultWash: Background['wash'] = 'spread') {
  const zh = lang === 'zh';
  const label = (en: string, cn: string) => zh ? cn : en;
  const [papers, setPapers] = useState<Record<string, Background>>(() => ({[id]:readBackground(defaultWash)}));
  const [playing, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [print, setPrint] = useState(() => ({ ...printDefaults, softLight: new URLSearchParams(location.search).get('glow') !== '0' }));
  const bg = papers[id] ?? backgroundDefaults(defaultWash);
  const setBackground = (patch: Partial<Background>) => setPapers(prev => ({...prev, [id]: {...(prev[id] ?? backgroundDefaults(defaultWash)), ...patch}}));
  const togglePaper = bg.playing ? label('Pause background','暂停背景') : label('Play background','播放背景');
  const resetPaper = label('Reset background','重置背景');
  useEffect(() => {
    const url = new URL(location.href);
    if (queryKey) url.searchParams.set(queryKey, id);
    url.searchParams.set('glow', print.softLight ? '1' : '0');
    url.searchParams.set('paper', bg.paper);
    url.searchParams.set('wash', bg.wash);
    url.searchParams.set('paperSpeed', String(bg.speed));
    url.searchParams.set('paperDensity', String(bg.density));
    history.replaceState(null, '', url);
  }, [id, queryKey, print.softLight, bg.paper, bg.wash, bg.speed, bg.density]);
  const background = (
      <section className="hang-paper">
        <div className="tools">
          <h2>{label('Background','背景')}</h2>
          {bg.wash !== 'base' && <button aria-label={togglePaper} title={togglePaper} onClick={() => setBackground({playing:!bg.playing})}>
            {bg.playing ? <Pause /> : <Play />}
          </button>}
          <button title={resetPaper} aria-label={resetPaper} onClick={() => setBackground(backgroundDefaults(defaultWash))}><RotateCcw /></button>
        </div>
        <PaperPicker includeAir value={bg.paper} lang={lang} onChange={paper => setBackground({paper})} />
        <div className="hang-options" role="group" aria-label={label('Paper motion','背景动效')}>
          {washes.map((wash,i) => <button key={wash} aria-pressed={bg.wash === wash} onClick={() => setBackground({wash})}>
            {(zh ? ['静态','中心扩散','单侧横流'] : ['Still','Spread','Sweep'])[i]}
          </button>)}
        </div>
        {bg.wash !== 'base' && slider(label('Flow speed','流动速度'),bg.speed,.1,2,.05,'×',speed => setBackground({speed}))}
        {slider(label('Ink density','色带浓度'),bg.density,0,100,1,'%',density => setBackground({density}))}
      </section>
  );
  return { playing, play, print, setPrint, label, zh, background, board: {bg, softLight:print.softLight}, tools: {label, playing, play, settings:print, set:setPrint} };
}

export function StudioBoard({bg,softLight,clipTime,children,overlay}: {bg: Background; softLight:boolean; clipTime?:number; children:React.ReactNode; overlay?:React.ReactNode}) {
  return (
    <div className="artboard hang-board">
      <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><defs><SoftLightFilter /></defs></svg>
      <div className="lc-postprocess" data-soft-light={softLight}>
        <svg width="100%" height="100%" viewBox="0 0 1080 1440" aria-hidden="true" opacity={bg.density/100}>
          <WavePaper clipTime={clipTime} id={bg.paper} wash={bg.wash} open={bg.wash === 'base' ? undefined : true}
            playing={bg.playing && bg.density > 0} speed={bg.speed} />
        </svg>
        {children}
      </div>
      {overlay}
    </div>
  );
}
