import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RefreshCw, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { clipFps, clipFrames, type ClipTiming } from '../distanceClip';
import type { BakeStatus } from '../hanging/DistanceCache';

export function useDistanceClip(enabled: boolean, playing: boolean, play: (value: boolean) => void) {
  const [frame, setFrame] = useState(0);
  const [checked, setChecked] = useState(false);
  const [revision, setRevision] = useState(0);
  const [status, report] = useState<BakeStatus>({phase:'loading',count:0});
  const active = enabled && checked;
  const ready = status.phase === 'cached' || status.phase === 'memory';
  const cursor = useRef(frame);
  cursor.current = frame;
  useEffect(() => {
    if (!ready) setFrame(0);
  }, [ready]);
  useEffect(() => {
    if (!active || !playing || !ready) return;
    let request = 0, start = performance.now(), first = cursor.current;
    function tick(now: number) {
      const next = Math.min(clipFrames, first + Math.floor(Math.max(0, now - start) * clipFps / 1000));
      setFrame(next);
      if (next === clipFrames) play(false);
      else request = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(request);
      if (document.hidden) return;
      first = cursor.current; start = performance.now();
      request = requestAnimationFrame(tick);
    }
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(request); document.removeEventListener('visibilitychange', visibility); };
  }, [active, playing, ready, play]);
  const seek = (to: number) => {
    play(false); setFrame(Math.max(0, Math.min(clipFrames, to)));
  };
  function toggle() {
    if (!ready) return;
    if (frame === clipFrames) { setFrame(0); play(true); }
    else play(!playing);
  }
  function select(value:boolean) {
    setChecked(value); report({phase:'loading',count:0}); setFrame(0); play(true);
  }
  function rebuild() { select(true); setRevision(v => v+1); }
  return {frame, active, ready, status, playing: active && playing, seek, toggle, select, rebuild,
    request: active ? {revision, report} : undefined};
}

export function DistanceTimeline({clip, zh, timing}: {timing: ClipTiming; clip: ReturnType<typeof useDistanceClip>; zh: boolean}) {
  const {frame, playing, seek, active} = clip;
  const label = (en: string, cn: string) => zh ? cn : en;
  const control = (title: string, icon: React.ReactNode, click: () => void) =>
    <button type="button" title={title} aria-label={title} onClick={click}>{icon}</button>;
  const seconds = (frame / clipFps).toFixed(2);
  const {phase,count} = clip.status;
  const rebuild = label('Rebuild cache','重新缓存');
  return <>
    <div className="clip-mode">
      <label><input type="checkbox" checked={active} onChange={e=>clip.select(e.target.checked)} />{label('6s cached preview','6 秒缓存预览')}</label>
      <span role="status">{!active ? label('Realtime','实时') : phase === 'loading' ? label('Preparing…','准备中…') :
        phase === 'failed' ? label('Cache failed','缓存失败') : phase === 'baking' ? count+' / '+clipFrames :
        phase === 'memory' ? label('Memory only','仅内存') : label(`Cached · ${clipFps} fps`,`已缓存 · ${clipFps} fps`)}</span>
      {active && <button type="button" title={rebuild} aria-label={rebuild} onClick={clip.rebuild}><RefreshCw/></button>}
    </div>
    {active && clip.ready && <div className="distance-timeline" role="group" aria-label={label('Timeline','时间轴')}>
    {control(playing ? label('Pause clip','暂停片段') : label('Play clip','播放片段'), playing ? <Pause/> : <Play/>, clip.toggle)}
    {control(label('Previous frame','上一帧'), <StepBack/>, () => seek(frame - 1))}
    {control(label('Next frame','下一帧'), <StepForward/>, () => seek(frame + 1))}
    <div className="clip-track">
      {timing.map(({openFrame, gatherFrame}) => (
        <span key={openFrame} style={{left:100*openFrame/clipFrames+'%',right:100*(1-gatherFrame/clipFrames)+'%'}} />
      ))}
      <input type="range" min="0" max={clipFrames} step="1" value={frame} aria-label={label('Clip time','片段时间')}
        aria-valuetext={seconds+' s'} onChange={e => seek(e.target.valueAsNumber)} />
    </div>
    <output>{active ? seconds : label('Manual','手动')} / 6.00</output>
    {control(label('Go to start','回到起点'), <RotateCcw/>, () => seek(0))}
  </div>}
  </>;
}
