import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { slider } from '../../loose-connections/motion-edition/Studio';
import '../../loose-connections/motion-edition/style.css';
import { FORMATS, type SheepFormat } from './geometry';
import {
  extensionProgress,
  GROWTH_CYCLE_SECONDS,
  GROWTH_STATES,
  sceneAt,
  SHEEP_PATH,
  type GrowthState,
} from './lineGrowth';
import './style.css';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'zh';
const initialStudy = GROWTH_STATES.some(item => item.id === params.get('study')) ? params.get('study') as GrowthState : 'stretch';
const initialTime = GROWTH_STATES.findIndex(item => item.id === initialStudy) * (GROWTH_CYCLE_SECONDS / GROWTH_STATES.length);
const initialFormat: SheepFormat = params.get('format') === 'landscape' ? 'landscape' : 'portrait';
const initialSpeed = Math.max(.2, Math.min(2, Number(params.get('speed')) || 1));
const zh = lang === 'zh';
const label = (en: string, cn: string) => zh ? cn : en;
const defaultWeight = 1.4;
for (const key of ['glow', 'paper', 'wash', 'paperSpeed', 'paperDensity', 'palette', 'type']) params.delete(key);
document.documentElement.lang = zh ? 'zh-CN' : 'en';
document.title = zh ? '羊线 · 一根线的新年实验' : 'Sheep Line · A New Year Line Study';

function useClock(speed: number, paused: boolean): [number, (time: number) => void] {
  const [time, setTimeState] = useState(initialTime + .16);
  const timeRef = useRef(initialTime + .16);
  const setTime = (next: number) => { timeRef.current = next; setTimeState(next); };
  useEffect(() => {
    if (paused) return;
    let frame = 0, last = 0;
    const tick = (stamp: number) => {
      const dt = last ? Math.min(.05, (stamp - last) / 1000) : 0;
      last = stamp;
      timeRef.current += dt * speed;
      setTime(timeRef.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, speed]);
  return [time, setTime];
}

function PosterType({ time }: { time: number }) {
  const scene = sceneAt(time);
  const text = scene.text[lang];
  const sceneIndex = GROWTH_STATES.findIndex(item => item.id === scene.id);
  const active = String(sceneIndex + 1).padStart(2, '0');
  return <g className={`poster-type poster-type--${text.layout}`}>
    <text className="poster-eyebrow" x="88" y="139">{text.eyebrow}</text>
    <text className="poster-counter" x="912" y="139" textAnchor="end">{active} / 03</text>
    {text.layout === 'stretch' && <text className="poster-headline poster-headline--stretch" x="101" y="326" textLength="790" lengthAdjust="spacingAndGlyphs">{text.headline}</text>}
    {text.layout === 'loop' && zh && <>
      <text className="poster-headline poster-headline--loop-first" x="101" y="311" textLength="316" lengthAdjust="spacingAndGlyphs">好事</text>
      <text className="poster-headline poster-headline--loop-second" x="403" y="414" textLength="470" lengthAdjust="spacingAndGlyphs">绕一圈</text>
    </>}
    {text.layout === 'bounce' && zh && <>
      <text className="poster-headline poster-headline--bounce-first" x="101" y="316" textLength="316" lengthAdjust="spacingAndGlyphs">羊羊</text>
      <text className="poster-headline poster-headline--bounce-second" x="532" y="408" textLength="330" lengthAdjust="spacingAndGlyphs" transform="rotate(-7 532 408)">得意</text>
    </>}
    {text.layout !== 'stretch' && !zh && <text className={`poster-headline poster-headline--${text.layout}`} x="101" y="326" textLength="790" lengthAdjust="spacingAndGlyphs">{text.headline}</text>}
    <text className="poster-caption" x="112" y={text.layout === 'stretch' ? '392' : '458'}>{text.line}</text>
    {text.layout === 'stretch' && <text className="poster-note" x="858" y="431" textAnchor="end">{label('TAKE YOUR TIME ↗', '把时间拉长一点 ↗')}</text>}
    {text.layout === 'loop' && <text className="poster-note" x="858" y="486" textAnchor="end">{label('A DETOUR IS A WAY', '绕远一点也没关系')}</text>}
    {text.layout === 'bounce' && <text className="poster-note" x="858" y="486" textAnchor="end">{label('SOFT IS A SUPERPOWER', '软乎乎也很有力')}</text>}
    <text className="poster-footer" x="88" y="918">SHEEP LINE — ONE STROKE, MANY MOODS</text>
    <text className="poster-footer poster-footer--right" x="912" y="918" textAnchor="end">{label('A NEW YEAR STUDY', '新年视觉试样')}</text>
  </g>;
}

function Canvas({ time, scale }: { time: number; scale: number }) {
  const scene = sceneAt(time);
  const progress = extensionProgress(time);
  const dashOffset = 1 - progress;
  const accessibleName = zh
    ? `${scene.text.zh.headline}：一根线从一笔羊符号长出来，再收回。`
    : `${scene.text.en.headline}: one line grows from the sheep mark, then returns.`;

  return <svg className="sheep-canvas" viewBox="0 0 1000 1000" role="img" aria-label={accessibleName}>
    <g className="sheep-art" transform={`translate(500 500) scale(${scale}) translate(-500 -500)`}>
      <PosterType time={time} />
      <path className="line-underlay" d={scene.extension} pathLength="1" strokeDasharray="1" strokeDashoffset={dashOffset} />
      <path className="growth-line" d={scene.extension} pathLength="1" strokeDasharray="1" strokeDashoffset={dashOffset} />
      <path className="sheep-mark" d={SHEEP_PATH} />
    </g>
  </svg>;
}

function App() {
  const [study, setStudy] = useState<GrowthState>(initialStudy);
  const [format, setFormat] = useState<SheepFormat>(initialFormat);
  const [speed, setSpeed] = useState(initialSpeed);
  const [visible, setVisible] = useState(!document.hidden);
  const [playing, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [scale, setScale] = useState(1);
  const [weight, setWeight] = useState(defaultWeight);
  const [time, setTime] = useClock(speed, !playing || !visible);
  const { width, height } = FORMATS[format];
  const restart = () => setTime(GROWTH_STATES.findIndex(item => item.id === study) * (GROWTH_CYCLE_SECONDS / GROWTH_STATES.length));
  const currentIndex = GROWTH_STATES.findIndex(item => item.id === sceneAt(time).id);
  const scrubTime = ((time % GROWTH_CYCLE_SECONDS) + GROWTH_CYCLE_SECONDS) % GROWTH_CYCLE_SECONDS;

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  const studyQuery = (id: GrowthState) => {
    const query = new URLSearchParams(params);
    query.set('lang', lang);
    query.set('study', id);
    query.set('format', format);
    query.set('speed', String(speed));
    return '?' + query;
  };
  const search = studyQuery(study);
  useEffect(() => { history.replaceState(null, '', search + location.hash); }, [search]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select, button, a, [contenteditable]')) return;
      if (event.code === 'Space') { event.preventDefault(); play(!playing); }
      if (event.key.toLowerCase() === 'r') restart();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [playing]);

  return <>
    <header>
      <a href={import.meta.env.BASE_URL + '#/explore'}><ArrowUpLeft size={16} strokeWidth={1.5} />Sheep Line</a>
      <span>{label('Motion edition', '动态实验')}</span>
    </header>
    <nav aria-label={label('Sheep Line studies', '羊线实验')}>
      {GROWTH_STATES.map(item => <a key={item.id}
        href={studyQuery(item.id)}
        aria-current={item.id === study ? 'page' : undefined}
        onClick={event => {
          event.preventDefault();
          if (study !== item.id) {
            setStudy(item.id);
            setTime(GROWTH_STATES.findIndex(state => state.id === item.id) * (GROWTH_CYCLE_SECONDS / GROWTH_STATES.length) + .16);
          }
        }}>
        <span>{item.number}</span>{zh ? item.zh : item.en}
      </a>)}
    </nav>
    <main className="sheep-studio" data-format={format}>
      <div className="sheep-stage" style={{
        '--board-ratio': `${width} / ${height}`,
        '--line-weight': weight / defaultWeight,
      } as React.CSSProperties}>
        <div className="artboard sheep-artboard">
          <Canvas time={time} scale={scale} />
        </div>
        <div className="distance-timeline sheep-playback">
          <button type="button" title={label('Restart', '重新开始')} aria-label={label('Restart', '重新开始')} onClick={restart}><RotateCcw /></button>
          <button type="button" title={playing ? label('Pause', '暂停') : label('Play', '播放')} aria-label={playing ? label('Pause', '暂停') : label('Play', '播放')} onClick={() => play(!playing)}>{playing ? <Pause /> : <Play />}</button>
          <output>{width} × {height}</output>
          <span>{label('Scene', '段落')} {GROWTH_STATES[currentIndex].number}</span>
        </div>
      </div>
      <aside className="hang-controls">
        <section>
          <div className="tools">
            <h2>{label('Motion', '动态')}</h2>
            <button title={label('Reset settings', '恢复默认参数')} aria-label={label('Reset settings', '恢复默认参数')}
              onClick={() => { setSpeed(1); setScale(1); setWeight(defaultWeight); restart(); }}><RotateCcw /></button>
          </div>
          {slider(label('Tempo', '节奏'), speed, .2, 2, .1, '×', setSpeed)}
          {slider(label('Scale', '整体大小'), scale, .5, 1.5, .05, '×', setScale)}
          {slider(label('Line weight', '线条粗细'), weight, .5, 3, .1, '×', setWeight)}
          <label className="growth-scrubber">{label('Cycle', '循环')}<input aria-label={label('Cycle', '循环')} type="range" min="0" max={GROWTH_CYCLE_SECONDS} step="0.01" value={scrubTime} onChange={event => { setTime(event.currentTarget.valueAsNumber); play(false); }} /><output>{scrubTime.toFixed(1)} s</output></label>
        </section>
        <section>
          <h2>{label('Format', '画幅')}</h2>
          <div className="hang-options" role="group" aria-label={label('Format', '画幅')}>
            {(['portrait', 'landscape'] as const).map(id => <button key={id} aria-pressed={format === id}
              onClick={() => { if (format !== id) { setFormat(id); restart(); } }}>{id === 'portrait' ? label('Portrait', '竖版') : label('Landscape', '横版')}</button>)}
          </div>
        </section>
      </aside>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
