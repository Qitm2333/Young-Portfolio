import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, EyeOff, Pause, Play, Redo2, RotateCcw, StepBack, StepForward, Undo2 } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { bounded, centerPath, cycle, PREVIEW_FPS, sampleTrack, shapePath, transform, writePose, type Clip, type Pose, type VectorTrack } from './animation';
import { isStudyDocument, STUDY_STORAGE_KEY, type StudyDocument } from './projectDocument';
import { defaultClips, phases, referenceClip, sourceURL } from './referenceStudy';

const zh = new URLSearchParams(location.search).get('lang') !== 'en';
const lang = zh ? 'zh' : 'en';
const l = (cn: string, en: string) => zh ? cn : en;
const time = (frame: number) => `${(frame / PREVIEW_FPS).toFixed(2)} s`;
const frameLabel = (frame: number) => `${String(Math.floor(frame)).padStart(3, '0')}f`;
const defaults: StudyDocument = { version: 2, clips: defaultClips };
function read(): StudyDocument {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STUDY_STORAGE_KEY) || 'null');
    if (isStudyDocument(value)) return value;
  } catch { /* A blocked or outdated store falls back to the bundled study. */ }
  return defaults;
}
function Icon({ label, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className="icon" title={label} aria-label={label} {...props}>{children}</button>;
}

export function ReferenceWorkspace() {
  const [document, setDocument] = useState(read);
  const [clipIndex, setClipIndex] = useState(0);
  const [trackId, setTrackId] = useState('main');
  const [selected, selectPoint] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [guides, setGuides] = useState(false);
  const [onion, setOnion] = useState(false);
  const [compare, setCompare] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const [pathTab, setPathTab] = useState(false);
  const [linked, setLinked] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [undo, setUndo] = useState<StudyDocument[]>([]);
  const [redo, setRedo] = useState<StudyDocument[]>([]);
  const [saved, setSaved] = useState(true);
  const [fps, setFps] = useState('—');
  const video = useRef<HTMLVideoElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const clock = useArtClock({ active: playing, paused: !playing, reduced: false, seek: 0, initialTime: 0,
    paint: milliseconds => {
      if (playing) {
        const next = cycle(milliseconds * PREVIEW_FPS / 1000 * speed, clip.duration);
        setFrame(next);
        if (video.current && compare && !clipIndex && !video.current.seeking && Math.abs(video.current.currentTime - next / PREVIEW_FPS) > .09) video.current.currentTime = next / PREVIEW_FPS;
      }
    },
  });
  const clip = document.clips[clipIndex];
  const track = clip.tracks.find(t => t.id === trackId)!;
  const pose = sampleTrack(track, frame);
  const pointIndex = Math.min(selected, pose.points.length - 1);
  const point = pose.points[pointIndex];
  const editingFrame = Math.min(clip.duration, Math.round(frame));
  const exact = track.keys.find(k => k.frame === editingFrame);
  const currentKey = [...track.keys].reverse().find(k => k.frame <= frame) ?? track.keys[0];
  const keyBefore = [...track.keys].reverse().find(k => k.frame < frame - .01) ?? track.keys[0];
  const keyAfter = track.keys.find(k => k.frame > frame + .01) ?? track.keys[track.keys.length - 1];
  const drag = useRef<{ index: number; handle: 'in' | 'out' | ''; x: number; y: number; moved: boolean } | null>(null);
  const keyDrag = useRef<{ id: string; frame: number; moved: boolean } | null>(null);
  const performanceWindow = useRef({ stamp: 0, frames: 0 });

  useEffect(() => {
    window.document.documentElement.lang = zh ? 'zh-CN' : 'en';
    window.document.title = l('羊线 · Notion AI 复刻研究', 'Sheep Line · Notion AI study');
  }, []);
  useEffect(() => {
    try { localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(document)); setSaved(true); }
    catch { setSaved(false); }
  }, [document]);
  useEffect(() => {
    const element = video.current;
    if (!element || clipIndex) return;
    element.playbackRate = speed;
    if (playing && compare) {
      element.currentTime = frame / PREVIEW_FPS;
      void element.play().catch(() => {});
    } else { element.pause(); element.currentTime = frame / PREVIEW_FPS; }
    return () => element.pause();
  }, [playing, speed, compare, clipIndex, overlay]);
  useEffect(() => {
    if (!playing && video.current && !clipIndex && compare) video.current.currentTime = frame / PREVIEW_FPS;
  }, [frame, playing, compare, clipIndex]);
  useEffect(() => {
    if (!playing) { performanceWindow.current = { stamp: 0, frames: 0 }; return; }
    const now = performance.now(), last = performanceWindow.current;
    if (!last.stamp) last.stamp = now;
    last.frames++;
    if (now - last.stamp >= 1000) {
      setFps(String(Math.round(last.frames * 1000 / (now - last.stamp))));
      performanceWindow.current = { stamp: now, frames: 0 };
    }
  }, [frame, playing]);

  function seek(next: number) { setPlaying(false); setFrame(bounded(Math.round(next), 0, clip.duration)); }
  function checkpoint() { setUndo(prev => [...prev.slice(-39), document]); setRedo([]); }
  function toggle() {
    if (playing) { setPlaying(false); setFrame(editingFrame); }
    else { clock.current = cycle(frame, clip.duration) * 1000 / (PREVIEW_FPS * speed); setPlaying(true); }
  }
  function chooseClip(index: number) {
    setPlaying(false); setClipIndex(index); setFrame(0); setHidden([]); selectPoint(0);
    if (index) setCompare(false);
  }
  function chooseTrack(id: string) { setTrackId(id); selectPoint(0); }
  function restore(forward = false) {
    const list = forward ? redo : undo;
    if (!list.length) return;
    (forward ? setRedo : setUndo)(list.slice(0, -1));
    (forward ? setUndo : setRedo)(prev => [...prev, document]);
    setDocument(list[list.length - 1]); setPlaying(false);
  }
  function updateTrack(next: VectorTrack) {
    setDocument(prev => ({ ...prev, clips: prev.clips.map((c, i) => i === clipIndex ? { ...c, tracks: c.tracks.map(t => t.id === next.id ? next : t) } : c) }));
  }
  function editPose(next: Pose) {
    let changed = writePose(track, editingFrame, next);
    if (editingFrame === 0 || editingFrame === clip.duration) changed = writePose(changed, editingFrame === 0 ? clip.duration : 0, next);
    updateTrack(changed);
  }
  function editTurn(patch: Partial<NonNullable<VectorTrack['keys'][number]['turn']>>) {
    updateTrack({ ...track, keys: track.keys.map(k => k === currentKey ? { ...k, turn: { angle: -90, x: 134, y: 134, ...k.turn, ...patch } } : k) });
  }
  function editPoint(patch: Partial<typeof point>) {
    editPose({ ...pose, points: pose.points.map((p, i) => i === pointIndex ? { ...p, ...patch } : p) });
  }
  function addOrDeleteKey() {
    checkpoint();
    if (exact && editingFrame !== 0 && editingFrame !== clip.duration) updateTrack({ ...track, keys: track.keys.filter(k => k !== exact) });
    else editPose(pose);
  }
  function reset() {
    checkpoint(); setDocument(prev => ({ ...prev, clips: prev.clips.map((c, i) => i === clipIndex ? defaultClips[i] : c) }));
    seek(0);
  }
  function download() {
    const blob = new Blob([JSON.stringify(document)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = window.document.createElement('a');
    link.href = url; link.download = 'sheep-line-notion-study.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function loadFile(file?: File) {
    if (!file) return;
    void file.text().then(text => {
      const loaded: unknown = JSON.parse(text);
      if (!isStudyDocument(loaded)) throw new Error('Invalid project');
      checkpoint(); setDocument(loaded); seek(0);
    }).catch(() => alert(l('这个文件不是有效的羊线研究项目，当前编辑已保留。', 'This is not a valid study project. Your edits have been preserved.')));
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.matches('input, select, textarea, [contenteditable=true]')) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') restore(event.shiftKey);
      else if (event.code === 'Space') toggle();
      else if (event.code === 'ArrowLeft') seek(frame - (event.shiftKey ? 10 : 1));
      else if (event.code === 'ArrowRight') seek(frame + (event.shiftKey ? 10 : 1));
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  function local(event: React.PointerEvent<SVGSVGElement>) { return new DOMPoint(event.clientX, event.clientY).matrixTransform(event.currentTarget.getScreenCTM()!.inverse()); }
  function down(event: React.PointerEvent<SVGSVGElement>) {
    if (!event.isPrimary || event.button !== 0 || playing || !guides) return;
    const hit = (event.target as SVGElement).dataset;
    if (!hit.anchor) return;
    const index = +hit.anchor, handle = (hit.handle ?? '') as 'in' | 'out' | '';
    const p = pose.points[index], cursor = local(event);
    // Convert the pointer into the selected path's local coordinates, including its edited transform.
    const inverse = new DOMMatrix().translate(pose.x, pose.y).translate(134,134).rotate(pose.rotation).translate(-134,-134).inverse();
    const relative = cursor.matrixTransform(inverse);
    drag.current = { index, handle, x: relative.x - p.x - (handle ? p[`${handle}X`] : 0), y: relative.y - p.y - (handle ? p[`${handle}Y`] : 0), moved: false };
    selectPoint(index); event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    if (!d.moved) { checkpoint(); d.moved = true; }
    const inverse = new DOMMatrix().translate(pose.x,pose.y).translate(134,134).rotate(pose.rotation).translate(-134,-134).inverse();
    const cursor = local(event).matrixTransform(inverse), p = pose.points[d.index];
    const x = cursor.x - d.x, y = cursor.y - d.y;
    let patch = d.handle ? { [`${d.handle}X`]: x - p.x, [`${d.handle}Y`]: y - p.y } : { x: bounded(x, 0, 268), y: bounded(y, 0, 268) };
    if (linked && d.handle) {
      const opposite = d.handle === 'in' ? 'out' : 'in';
      patch = { ...patch, [`${opposite}X`]: p.x - x, [`${opposite}Y`]: p.y - y };
    }
    editPose({ ...pose, points: pose.points.map((q, i) => i === d.index ? { ...q, ...patch } : q) });
  }
  function grip(index: number, handle: '' | 'in' | 'out' = '') {
    const p = pose.points[index];
    let dx = handle ? p[`${handle}X`] : 0, dy = handle ? p[`${handle}Y`] : 0;
    if (handle) { const length = Math.hypot(dx,dy); const reach = Math.max(1, 12 / (length || 1)); dx = length ? dx * reach : handle === 'in' ? -12 : 12; dy *= reach; }
    return <g key={`${index}-${handle}`} transform={`translate(${p.x + dx} ${p.y + dy})`}>
      <circle r={handle ? 1.5 : index === pointIndex ? 2 : 1.25} className={handle ? 'handle' : index === pointIndex ? 'selected' : 'anchor'} />
      <circle r={handle ? 4 : 3.1} className="hit" data-anchor={index} data-handle={handle} />
    </g>;
  }
  function scrub(event: React.PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const value = bounded(Math.round((event.clientX - rect.left) / rect.width * clip.duration), 0, clip.duration);
    if (!keyDrag.current) { seek(value); return; }
    const d = keyDrag.current, row = clip.tracks.find(t => t.id === d.id)!;
    const index = row.keys.findIndex(k => k.frame === d.frame);
    if (index <= 0 || index >= row.keys.length - 1) return;
    const next = bounded(value, row.keys[index - 1].frame + 1, row.keys[index + 1].frame - 1);
    if (next === d.frame) return;
    if (!d.moved) { checkpoint(); d.moved = true; }
    updateTrack({ ...row, keys: row.keys.map((key, i) => i === index ? { ...key, frame: next } : key) });
    d.frame = next; seek(next);
  }
  const keyPointer = (event: React.PointerEvent<HTMLDivElement>, id?: string) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const hit = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-frame]');
    if (hit && id) { chooseTrack(id); keyDrag.current = { id, frame: +hit.dataset.frame!, moved: false }; seek(+hit.dataset.frame!); }
    else scrub(event);
  };
  function slider(label: string, value: number, min: number, max: number, step: number, apply: (v: number) => void, output?: string) {
    return <label className="slider">{label}<input aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={playing}
      onPointerDown={checkpoint} onKeyDown={e => { if (e.key.startsWith('Arrow') && !e.repeat) checkpoint(); }} onChange={e => apply(e.target.valueAsNumber)} /><output>{output ?? value.toFixed(0)}</output></label>;
  }
  const sourceVisible = compare && clipIndex === 0;
  const phase = phases.find(p => frame >= p.start && frame < p.end) ?? phases[4];
  return <div className="layout study-layout">
    <aside className="sidebar study-sidebar">
      <h1>{l('动作研究', 'Motion study')}</h1>
      <p className="hint">Notion AI · {l('右上符号复刻', 'Upper-right symbol')}</p>
      <div className="clip-choices">
        {document.clips.map((c, i) => <button className="choice" key={c.id} aria-pressed={clipIndex === i} onClick={() => chooseClip(i)}>
          <span>{c.name[lang]}<small>{time(c.duration)} ↻</small></span>
        </button>)}
      </div>
      <div className="tabs"><button aria-pressed={!pathTab} onClick={() => setPathTab(false)}>{l('动画', 'Animation')}</button><button aria-pressed={pathTab} onClick={() => { setPathTab(true); setGuides(true); setPlaying(false); setFrame(editingFrame); }}>{l('路径', 'Path')}</button></div>
      <section>
        <div className="row"><h2>{l('路径轨道', 'Path tracks')}</h2><label><input type="checkbox" checked={guides} onChange={() => setGuides(!guides)} />{l('锚点', 'Points')}</label></div>
        <div className="path-tracks">{clip.tracks.map(t => <div className="path-track" key={t.id} data-active={t.id === trackId}>
          <button className="track-select" aria-pressed={t.id === trackId} onClick={() => chooseTrack(t.id)}><span className={`track-symbol ${t.kind}`} />{t.name[lang]}<small>{t.keys.length} ◆</small></button>
          <Icon label={hidden.includes(t.id) ? l('显示', 'Show') + t.name[lang] : l('隐藏', 'Hide') + t.name[lang]} onClick={() => setHidden(hidden.includes(t.id) ? hidden.filter(id => id !== t.id) : [...hidden, t.id])}>{hidden.includes(t.id) ? <EyeOff /> : <Eye />}</Icon>
        </div>)}</div>
      </section>
      {pathTab ? <section>
        <div className="row"><h2>{l('锚点', 'Anchor')}</h2><div className="row pager"><Icon label={l('上一点', 'Previous point')} onClick={() => selectPoint((pointIndex + pose.points.length - 1) % pose.points.length)}><ChevronLeft /></Icon>{pointIndex + 1} / {pose.points.length}<Icon label={l('下一点', 'Next point')} onClick={() => selectPoint((pointIndex + 1) % pose.points.length)}><ChevronRight /></Icon></div></div>
        {slider('X', point.x, 0, 268, .1, v => editPoint({ x: v }), point.x.toFixed(1))}
        {slider('Y', point.y, 0, 268, .1, v => editPoint({ y: v }), point.y.toFixed(1))}
        {track.kind === 'stroke' && slider(l('局部宽度', 'Width'), point.width, 2, 22, .1, v => editPoint({ width: v }), point.width.toFixed(1))}
        <label className="linked"><input type="checkbox" checked={linked} onChange={() => setLinked(!linked)} />{l('手柄镜像联动', 'Mirror handles')}</label>
      </section> : <section>
        <div className="row"><h2>{l('当前轨道', 'Selected path')}</h2>{track.name[lang]}</div>
        {track.kind === 'stroke' && slider(l('线宽倍率', 'Weight'), pose.thickness, .4, 1.8, .01, v => editPose({ ...pose, thickness: v }), `${pose.thickness.toFixed(2)}×`)}
        {slider(l('不透明度', 'Opacity'), pose.opacity, 0, 1, .01, v => editPose({ ...pose, opacity: v }), `${Math.round(pose.opacity * 100)}%`)}
        {slider(l('旋转', 'Rotation'), pose.rotation, -180, 180, 1, v => editPose({ ...pose, rotation: v }), `${Math.round(pose.rotation)}°`)}
        <div className="row ease-row"><label htmlFor="key-ease">{l('出帧插值', 'Interpolation')}</label><select id="key-ease" value={currentKey.ease} disabled={playing} onChange={e => { checkpoint(); updateTrack({ ...track, keys: track.keys.map(k => k === currentKey ? { ...k, ease: e.target.value as VectorTrack['keys'][number]['ease'], turn: k.turn ?? { angle: -90, x: 134, y: 134 } } : k) }); }}><option value="flow">{l('连续', 'Flow')}</option><option value="ease">{l('缓入缓出', 'Ease in/out')}</option><option value="turn">{l('旋转展开', 'Turning morph')}</option><option value="linear">{l('线性', 'Linear')}</option><option value="hold">{l('保持', 'Hold')}</option></select></div>
        {currentKey.ease === 'turn' && <>
          {slider(l('转动角度', 'Turn angle'), currentKey.turn?.angle ?? -90, -180, 180, 1, angle => editTurn({ angle }), `${currentKey.turn?.angle ?? -90}°`)}
          {slider(l('中心 X', 'Pivot X'), currentKey.turn?.x ?? 134, 0, 268, 1, x => editTurn({ x }), String(currentKey.turn?.x ?? 134))}
          {slider(l('中心 Y', 'Pivot Y'), currentKey.turn?.y ?? 134, 0, 268, 1, y => editTurn({ y }), String(currentKey.turn?.y ?? 134))}
          <label className="linked"><input type="checkbox" checked={!!currentKey.turn?.range} disabled={playing} onChange={e => { checkpoint(); editTurn({ range: e.target.checked ? [0, pose.points.length - 1] : undefined }); }} />{l('仅转动部分锚点', 'Turn a point range')}</label>
          {currentKey.turn?.range && <>
            {slider(l('起始锚点', 'First point'), currentKey.turn.range[0] + 1, 1, currentKey.turn.range[1] + 1, 1, v => editTurn({ range: [v - 1, currentKey.turn!.range![1]] }))}
            {slider(l('结束锚点', 'Last point'), currentKey.turn.range[1] + 1, currentKey.turn.range[0] + 1, pose.points.length, 1, v => editTurn({ range: [currentKey.turn!.range![0], v - 1] }))}
          </>}

        </>}

      </section>}
      <section>
        <div className="row"><h2>{l('关键帧', 'Keyframes')}</h2><label><input type="checkbox" checked={onion} onChange={() => setOnion(!onion)} />{l('洋葱皮', 'Onion skin')}</label></div>
        <p className="edit-hint">{l('修改自动记到当前轨道。拖动菱形调整时间。', 'Edits key the selected path. Drag diamonds to retime.')}</p>
        <div className="actions"><button className="primary" onClick={toggle}>{playing ? <Pause /> : <Play />}{playing ? l('暂停', 'Pause') : l('播放', 'Play')}</button><button onClick={addOrDeleteKey} disabled={playing || (!!exact && (editingFrame === 0 || editingFrame === clip.duration))}>{exact ? l('删除帧', 'Delete key') : l('添加帧', 'Add key')}</button></div>
      </section>
      <footer className="study-footer">
        <div className="row"><span>{saved ? l('已保存在本机', 'Saved locally') : l('未保存', 'Not saved')}</span><div className="row"><Icon label={l('保存项目 JSON', 'Save project JSON')} onClick={download}><Download /></Icon><Icon label={l('重置本动画', 'Reset this animation')} onClick={reset}><RotateCcw /></Icon></div></div>
        <div className="row"><a href={`?study=line&lang=${lang}`}>{l('单线练习', 'Line practice')} ↗</a><label className="file-label">{l('导入项目', 'Import project')}<input type="file" accept="application/json,.json" onChange={e => { loadFile(e.target.files?.[0]); e.target.value = ''; }} /></label></div>
      </footer>
    </aside>
    <main className={`study-main ${sourceVisible ? 'has-reference' : ''} ${overlay ? 'overlay-reference' : ''}`}>
      <header className="meta row">
        <span className="status">{clip.name[lang]} · 60 FPS</span>
        <div className="row study-options"><label><input type="checkbox" checked={sourceVisible} disabled={!!clipIndex} onChange={() => setCompare(!compare)} />{l('原片对照', 'Reference')}</label>{sourceVisible && <label><input type="checkbox" checked={overlay} onChange={() => setOverlay(!overlay)} />{l('叠加', 'Overlay')}</label>}<Icon label={l('撤销', 'Undo')} disabled={!undo.length} onClick={() => restore()}><Undo2 /></Icon><Icon label={l('重做', 'Redo')} disabled={!redo.length} onClick={() => restore(true)}><Redo2 /></Icon></div>
      </header>
      <div className="comparison-canvases">
        {sourceVisible && <div className="reference-pane"><span className="canvas-label">{l('原片 · 24fps', 'Reference · 24fps')}</span><div className="reference-window"><video ref={video} muted loop playsInline preload="auto" src={sourceURL} onLoadedData={e => { e.currentTarget.currentTime = frame / PREVIEW_FPS; }} /></div></div>}
        <div className="vector-pane"><span className="canvas-label">{l('矢量复刻 · 60fps', 'Vector study · 60fps')}{playing && fps !== '—' && <small>{l('实测', 'live')} {fps}</small>}</span>
          <svg ref={svg} className="artboard study-artboard" data-preview-frame={frame} data-clip={clip.id} viewBox="0 0 268 268" aria-label={l('矢量动画画布', 'Vector animation canvas')} onPointerDown={down} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
            <circle className="study-disc" cx="132" cy="132" r="122" />
            {clip.tracks.filter(t => !hidden.includes(t.id)).map(t => { const p = sampleTrack(t, frame); return <path key={t.id} data-render-track={t.id} className="vector-shape" d={shapePath(t,p)} opacity={p.opacity} transform={transform(p)} />; })}
            {guides && !playing && <g className="vector-guides" transform={transform(pose)}>
              {onion && [keyBefore,keyAfter].map((k,i) => <path key={i} className="ghosts" strokeWidth="1.2" d={centerPath(k.pose.points, track.kind === 'fill')} />)}
              <path className="center-guide" d={centerPath(pose.points, track.kind === 'fill')} />
              {(['in','out'] as const).map(handle => {
                if (track.kind !== 'fill' && (handle === 'in' && pointIndex === 0 || handle === 'out' && pointIndex === pose.points.length-1)) return null;
                const dx=point[`${handle}X`],dy=point[`${handle}Y`], length=Math.hypot(dx,dy), reach=Math.max(1,12/(length||1));
                return <g key={handle}><line x1={point.x} y1={point.y} x2={point.x+(length?dx*reach:handle==='in'?-12:12)} y2={point.y+dy*reach} />{grip(pointIndex,handle)}</g>;
              })}
              {pose.points.map((_,i)=>grip(i))}
            </g>}
          </svg>
        </div>
      </div>
      {!clipIndex ? <nav className="phase-strip" aria-label={l('动作阶段', 'Animation phases')}>{phases.map(p => <button key={p.start} aria-pressed={p===phase} onClick={()=>seek(p.start)}>{p.name[lang]}<small>{(p.start/PREVIEW_FPS).toFixed(2)}s</small></button>)}</nav> : <p className="loop-note">{l('以关键姿态组织卷线，另用 36 帧舒展回接。独立编辑，不改变主片段。', 'Key pose coil study with a 36-frame return. Edits independently of the main clip.')}</p>}
      <div className="study-transport row">
        <div className="row"><Icon label={l('上一关键帧', 'Previous keyframe')} onClick={()=>seek(keyBefore.frame)}><StepBack /></Icon><Icon label={playing?l('暂停时间轴','Pause timeline'):l('播放时间轴','Play timeline')} onClick={toggle}>{playing?<Pause />:<Play />}</Icon><Icon label={l('下一关键帧','Next keyframe')} onClick={()=>seek(keyAfter.frame)}><StepForward /></Icon><output>{frameLabel(frame)} <span>/ {clip.duration}f</span></output><span className="seconds">{time(frame)}</span></div>
        <div className="speeds">{[.25,.5,1,2].map(rate=><button key={rate} aria-pressed={rate===speed} onClick={()=>{clock.current*=speed/rate;setSpeed(rate);}}>{rate}×</button>)}</div>
      </div>
      <div className="multi-timeline">
        <span className="timeline-title">{l('轨道', 'Tracks')}</span>
        <div className="time-ruler" onPointerDown={e=>keyPointer(e)} onPointerMove={scrub} onLostPointerCapture={()=>{keyDrag.current=null;}}>
          {Array.from({length:Math.floor(clip.duration/PREVIEW_FPS)+1},(_,i)=><span key={i} style={{left:`${i*PREVIEW_FPS/clip.duration*100}%`}}>{i}s</span>)}
          <div className="time-needle" style={{left:`${frame/clip.duration*100}%`}} />
        </div>
        {clip.tracks.map(t=><React.Fragment key={t.id}><button className="timeline-name" aria-pressed={t.id===trackId} onClick={()=>chooseTrack(t.id)}>{t.name[lang]}</button><div className="key-row" data-track={t.id} data-selected={t.id===trackId} onPointerDown={e=>keyPointer(e,t.id)} onPointerMove={scrub} onLostPointerCapture={()=>{keyDrag.current=null;}}>
          {t.keys.map((key,i)=><button key={i} type="button" className="key-diamond" data-frame={key.frame} aria-label={`${t.name[lang]} ${frameLabel(key.frame)}`} aria-pressed={key.frame===editingFrame && t.id===trackId} title={`${t.name[lang]} · ${frameLabel(key.frame)}`} style={{left:`${key.frame/clip.duration*100}%`}} onClick={e=>{if(!e.detail){chooseTrack(t.id);seek(key.frame);}}} />)}
          <div className="time-needle" style={{left:`${frame/clip.duration*100}%`}} />
        </div></React.Fragment>)}
      </div>
      <div className="study-credit row"><span>BUCK / Notion AI · {l('临摹研究，非原创发布素材', 'Reconstruction study · original by BUCK')}</span><span>{guides?l('拖动锚点或手柄编辑','Drag anchors or handles'):l('空格播放 · ← → 逐帧','Space to play · ← → step')}</span></div>
    </main>
  </div>;
}
