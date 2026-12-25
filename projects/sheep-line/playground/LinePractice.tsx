import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Pause, Play, Redo2, RotateCcw, StepBack, StepForward, Undo2 } from 'lucide-react';
import { useArtClock } from '../../torras-little-ice/inline-notes/useArtClock';
import { FPS, FRAMES, clamp, initialKeys, path, sample, segment, setPose, wrap, type Key, type Knot } from './motion';
import './style.css';

const zh = new URLSearchParams(location.search).get('lang') !== 'en';
const l = (cn: string, en: string) => zh ? cn : en;
document.documentElement.lang = l('zh-CN', 'en');
document.title = l('羊线', 'Sheep Line') + ' · Playground';
const names = { curl: l('卷曲', 'Curl'), bend: l('弯折', 'Bend'), wave: l('波动', 'Wave'), stretch: l('拉伸', 'Stretch') };
const title = (key: Key) => key.name ? names[key.name] : l('自定', 'Custom');
const position = (frame: number) => `${frame / FRAMES * 100}%`;
const stamp = (frame: number) => `${String(Math.floor(frame)).padStart(2, '0')}f`;
const defaults = { keys: initialKeys, weight: 18 };
const storageKey = 'sheep-line:playground:2';
function load(): typeof defaults {
  try {
    const current = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (current?.keys?.length >= 2) return current;
    const previous = JSON.parse(localStorage.getItem('sheep-line:playground:1') || 'null');
    if (previous?.keys?.length >= 2) return { ...previous, keys: previous.keys.map((k: Key) => ({ ...k, frame: k.frame * 2 })) };
    return defaults;
  }
  catch { return defaults; }
}

function IconButton({ label, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button className="icon" aria-label={label} title={label} {...props}>{children}</button>;
}

export function LinePractice() {
  const [model, setModel] = useState(load);
  const { keys, weight } = model;
  const [undo, setUndo] = useState<typeof defaults[]>([]);
  const [redo, setRedo] = useState<typeof defaults[]>([]);
  const [motion, setMotion] = useState(false);
  const [guides, setGuides] = useState(true);
  const [ghosts, setGhosts] = useState(false);
  const [selected, select] = useState(3);
  const [playing, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [frame, setFrame] = useState(0);
  const [saved, setSaved] = useState(true);
  const clock = useArtClock({ active: playing, paused: !playing, reduced: false, seek: 0, initialTime: 0,
    paint: ms => { if (playing) setFrame(wrap(ms * FPS * speed / 1000)); },
  });
  const { start, end, index, span } = segment(keys, frame);
  const exact = start.frame === frame;
  const points = sample(keys, frame);
  const point = points[selected];
  // Keep short tangents pickable when a curl opens and reverses direction.
  // Only the grips move outwards. The curve and drag offset use the actual handles.
  const length = Math.hypot(point.dx, point.dy);
  const reach = Math.max(1, 48 / (length || 1));
  const handleX = length ? point.dx * reach : 48;
  const handleY = point.dy * reach;
  const offset = useRef<{ x: number; y: number; handle: number; index: number; moved: boolean } | null>(null);
  const timing = useRef<{ index: number; moved: boolean } | null>(null);

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(model)); setSaved(true); }
    catch { setSaved(false); }
  }, [model]);

  function seek(f: number) { play(false); setFrame(wrap(f)); }
  function toggle() {
    clock.current = frame * 1000 / (FPS * speed);
    if (playing) setFrame(Math.round(frame));
    play(!playing);
  }
  function checkpoint() {
    setUndo(previous => [...previous.slice(-49), model]);
    setRedo([]);
  }
  function restore(forward: boolean) {
    const history = forward ? redo : undo;
    if (!history.length) return;
    play(false);
    (forward ? setRedo : setUndo)(history.slice(0, -1));
    (forward ? setUndo : setRedo)(previous => [...previous, model]);
    setModel(history[history.length - 1]);
  }
  function changePoint(i: number, patch: Partial<Knot>) {
    const next = points.map((p, id) => id === i ? { ...p, ...patch } : p);
    setModel({ ...model, keys: setPose(keys, frame, next) });
  }
  function editKey() {
    if (exact && (frame === 0 || keys.length === 2)) return;
    play(false); checkpoint();
    setModel({ ...model, keys: exact ? keys.filter(k => k !== start) : setPose(keys, frame, points) });
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement && e.key !== ' ' && !e.metaKey && !e.ctrlKey) return;
      if (e.target instanceof HTMLInputElement && e.target.type === 'checkbox' && e.key === ' ') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') restore(e.shiftKey);
      else if (e.code === 'Space') toggle();
      else if (e.key === 'ArrowRight') seek(frame + 1);
      else if (e.key === 'ArrowLeft') seek(frame - 1);
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });

  function local(e: React.PointerEvent<SVGSVGElement>) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
  }
  function grab(e: React.PointerEvent<SVGSVGElement>) {
    const hit = (e.target as SVGElement).dataset;
    if (!e.isPrimary || e.button !== 0 || !hit.point) return;
    const i = Number(hit.point), handle = Number(hit.handle), p = points[i];
    const cursor = local(e);
    offset.current = { index: i, handle, moved: false, x: cursor.x - p.x - handle * p.dx, y: cursor.y - p.y - handle * p.dy };
    select(i); e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: React.PointerEvent<SVGSVGElement>) {
    const d = offset.current;
    if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const cursor = local(e), p = points[d.index];
    const x = cursor.x - d.x, y = cursor.y - d.y;
    if (!d.moved) { checkpoint(); d.moved = true; }
    changePoint(d.index, d.handle ? { dx: (x - p.x) * d.handle, dy: (y - p.y) * d.handle } : { x: clamp(x, 16, 984), y: clamp(y, 16, 984) });
  }
  function grip(i: number, handle = 0) {
    const p = points[i];
    return <g key={`${i}:${handle}`} transform={`translate(${p.x + handle * handleX} ${p.y + handle * handleY})`}>
      <circle className={handle ? 'handle' : i === selected ? 'selected' : 'anchor'} r={handle ? 7 : 9} />
      <circle className="hit" data-point={i} data-handle={handle} r="21" />
    </g>;
  }
  function scrub(e: React.PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rail = e.currentTarget.getBoundingClientRect();
    const f = clamp(Math.round((e.clientX - rail.left) / rail.width * FRAMES), 0, FRAMES - 1);
    const d = timing.current;
    if (!d) { seek(f); return; }
    if (d.index === 0) return;
    const i = d.index;
    const value = clamp(f, keys[i - 1].frame + 1, (keys[i + 1]?.frame ?? FRAMES) - 1);
    if (keys[i].frame === value) return;
    if (!d.moved) { checkpoint(); d.moved = true; }
    setModel({ ...model, keys: keys.map((k, id) => id === i ? { ...k, frame: value } : k) });
    seek(value);
  }
  const previous = exact ? keys[(index + keys.length - 1) % keys.length] : start;
  const editable = !playing && guides;
  return <div className="layout">
    <aside className="sidebar">
      <a className="back-study" href="?study=notion">← {l('Notion AI 复刻', 'Notion AI study')}</a>
      <h1>{l('线条状态', 'Line states')}</h1>
      <p className="hint">{l('选择关键帧，直接在画布上调整。', 'Select a keyframe to edit the line.')}</p>
      <div className="choices">
        {keys.map(k => <button key={k.frame} className="choice" aria-pressed={k === start} onClick={() => seek(k.frame)}>
          <svg viewBox="0 130 1000 690" aria-hidden="true"><path d={path(k.points)} strokeWidth={28} /></svg>
          <span>{title(k)}<small>{stamp(k.frame)}</small></span>
        </button>)}
      </div>
      <div className="tabs">
        <button aria-pressed={!motion} onClick={() => setMotion(false)}>{l('路径', 'Path')}</button>
        <button aria-pressed={motion} onClick={() => setMotion(true)}>{l('动画', 'Motion')}</button>
      </div>
      {!motion ? <>
        <section>
          <div className="row"><h2>{l('锚点', 'Anchor')}</h2>
            <div className="row pager">
              <IconButton label={l('上个锚点', 'Previous point')} onClick={() => { select((selected + points.length - 1) % points.length); setGuides(true); }}><ChevronLeft /></IconButton>
              {selected + 1} / {points.length}
              <IconButton label={l('下个锚点', 'Next point')} onClick={() => { select((selected + 1) % points.length); setGuides(true); }}><ChevronRight /></IconButton>
            </div>
          </div>
          {(['x', 'y'] as const).map(axis => <label className="slider" key={axis}>
            {axis === 'x' ? l('水平', 'X') : l('垂直', 'Y')}
            <input type="range" min="16" max="984" value={Math.round(point[axis])} disabled={playing}
              onPointerDown={checkpoint} onKeyDown={e => { if (e.key.startsWith('Arrow') && !e.repeat) checkpoint(); }} onChange={e => changePoint(selected, { [axis]: e.target.valueAsNumber })} />
            <output>{Math.round(point[axis])}</output></label>)}
        </section>
        <section>
          <div className="row"><h2>{l('线条', 'Stroke')}</h2><label><input type="checkbox" checked={guides} onChange={() => setGuides(!guides)} />{l('显示锚点', 'Anchors')}</label></div>
          <label className="slider">{l('粗细', 'Width')}<input type="range" min="3" max="52" value={weight} onPointerDown={checkpoint} onKeyDown={e => { if (e.key.startsWith('Arrow') && !e.repeat) checkpoint(); }}
            onChange={e => setModel({ ...model, weight: e.target.valueAsNumber })} /><output>{weight}</output></label>
        </section>
      </> : <>
        <section>
          <div className="row"><h2>{l('过渡', 'Transition')}</h2>{stamp(start.frame)} → {stamp(end.frame)} · {Number((span / FPS).toFixed(2))} s</div>
          <div className="tabs easing">{(['flow','ease','linear'] as const).map((ease, i) => <button key={ease} disabled={playing} aria-pressed={start.ease === ease} onClick={() => {
            checkpoint(); setModel({ ...model, keys: keys.map(k => k === start ? { ...k, ease } : k) });
          }}>{[l('连续', 'Flow'), l('缓入缓出', 'Ease'), l('线性', 'Linear')][i]}</button>)}</div>
          <p>{l('拖动时间轴上的菱形，调整过渡时长。', 'Drag a diamond on the timeline to change the timing.')}</p>
        </section>
        <section><div className="row"><h2>{l('播放速度', 'Speed')}</h2>
          <div className="speeds">{[0.5, 1, 2].map(rate => <button key={rate} aria-pressed={speed === rate} onClick={() => {
            clock.current *= speed / rate; setSpeed(rate);
          }}>{rate}×</button>)}</div>
        </div></section>
      </>}
      <section>
        <div className="row"><h2>{l('关键帧', 'Keyframes')}</h2><label><input type="checkbox" checked={ghosts} onChange={() => setGhosts(!ghosts)} />{l('洋葱皮', 'Onion skin')}</label></div>
        <p>{l('在两个关键帧之间拖动锚点或手柄，自动添加关键帧。', 'Drag an anchor or handle between keys to create a keyframe.')}</p>
        <div className="actions">
          <button className="primary" onClick={toggle}>{playing ? <Pause /> : <Play />}{playing ? l('暂停', 'Pause') : l('播放', 'Play')}</button>
          <button disabled={playing || (exact && (frame === 0 || keys.length === 2))} onClick={editKey}>{exact ? l('删除帧', 'Delete key') : l('添加帧', 'Add key')}</button>
        </div>
      </section>
      <footer className="row"><span>{saved ? l('已保存在本机', 'Saved locally') : l('未保存', 'Not saved')}</span><button onClick={() => { checkpoint(); setModel(defaults); seek(0); select(3); }}><RotateCcw />{l('重置', 'Reset')}</button></footer>
    </aside>
    <main>
      <div className="meta row">
        <span className="status">{playing ? l('播放中', 'Playing') : exact ? title(start) : `${title(start)} → ${title(end)}`}</span>
        <span className="guide">{playing ? l('空格键暂停', 'Space to pause') : guides ? l('拖动锚点移动 · 拖动手柄调整弧度', 'Move anchors · Drag handles to bend the line') : l('预览', 'Preview')}</span>
        <div className="row tools">
          <IconButton label={l('撤销', 'Undo')} disabled={!undo.length} onClick={() => restore(false)}><Undo2 /></IconButton>
          <IconButton label={l('重做', 'Redo')} disabled={!redo.length} onClick={() => restore(true)}><Redo2 /></IconButton>
          <IconButton label={guides ? l('隐藏锚点', 'Hide anchors') : l('显示锚点', 'Show anchors')} onClick={() => setGuides(!guides)}>{guides ? <Eye /> : <EyeOff />}</IconButton>
        </div>
      </div>
      <svg className="artboard" viewBox="0 0 1000 1000" aria-label={l('线条画布', 'Line canvas')} onPointerDown={grab} onPointerMove={drag} onLostPointerCapture={() => { offset.current = null; }}>
        {editable && ghosts && <g className="ghosts" strokeWidth={weight}><path d={path(previous.points)} /><path d={path(end.points)} /></g>}
        <path className="line" d={path(points)} strokeWidth={weight} />
        {editable && <>
          {[-1, 1].map(side => (selected + side >= 0 && selected + side < points.length) && <g key={side}>
            <line x1={point.x} y1={point.y} x2={point.x + side * handleX} y2={point.y + side * handleY} />
            {grip(selected, side)}
          </g>)}
          {points.map((_, i) => grip(i))}
        </>}
      </svg>
      <div className="timeline">
        <div className="row transport">
          <IconButton label={l('上一关键帧', 'Previous key')} onClick={() => seek(previous.frame)}><StepBack /></IconButton>
          <IconButton label={playing ? l('暂停播放', 'Pause timeline') : l('从当前帧播放', 'Play timeline')} onClick={toggle}>{playing ? <Pause /> : <Play />}</IconButton>
          <IconButton label={l('下一关键帧', 'Next key')} onClick={() => seek(end.frame)}><StepForward /></IconButton>
          <output>{stamp(frame)}</output>
        </div>
        <div className="rail" onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const id = (e.target as HTMLElement).closest('button')?.dataset.key;
          if (id !== undefined) { timing.current = { index: +id, moved: false }; seek(keys[+id].frame); }
          else scrub(e);
        }} onPointerMove={scrub} onLostPointerCapture={() => { timing.current = null; }}>
          {[0, 1, 2, 3, 4].map(s => <span className="tick" key={s} style={{ left: position(s * FPS) }}>{s}s</span>)}
          <div className="track" />
          {keys.map((key, i) => <button className="diamond" key={i} style={{ left: position(key.frame) }} data-key={i} aria-pressed={frame === key.frame}
            title={`${title(key)} · ${stamp(key.frame)}`} aria-label={`${title(key)} ${stamp(key.frame)}`} onClick={e => { if (!e.detail) seek(key.frame); }} />)}
          <span className="cursor" style={{ left: position(frame) }} />
        </div>
      </div>
    </main>
  </div>;
}


