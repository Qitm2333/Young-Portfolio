import React, { useRef } from 'react';
import { partIDs, parts, reshape, type Drawing, type Node, type Part, type Shape, type XY } from './idleShape';

type Props = {
  drawings: Drawing[]; shape: Shape; part: Part; index: number; linked: boolean;
  select: (id: Part, index: number, onStage?: boolean) => void; change: (shape: Shape) => void; checkpoint: () => void;
};
type Gesture = { path: Drawing; original: Shape; start: DOMPoint; inverse: DOMMatrix;
  index: number; field: keyof Node; moved: boolean };

export function ShapeGuides({ drawings, shape, part, index, linked, select, change, checkpoint, scale }: Props & {scale: number}) {
  const drag = useRef<Gesture | null>(null);
  const active = drawings.find(d => d.id === part)!;
  const selected = active.nodes[index];
  function down(e: React.PointerEvent<SVGElement>, path: Drawing, i = -1, field: keyof Node = 'at') {
    if (!e.isPrimary || e.button !== 0) return;
    const target = e.currentTarget as SVGGraphicsElement;
    // A grip has a screen-size compensation transform, but the edit itself
    // must use the parent part's space (including rotation and stage zoom).
    const group = target.closest<SVGGElement>('[data-local]');
    const inverse = (group ?? target).getScreenCTM()!.inverse();
    const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    drag.current = { path, original: shape, start, inverse, index: i, field, moved: false };
    target.setPointerCapture(e.pointerId);
    select(path.id, i < 0 ? 0 : i, true);
  }
  function move(e: React.PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d || !e.isPrimary || !e.buttons) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(d.inverse);
    const delta: XY = [p.x - d.start.x, p.y - d.start.y];
    if (!d.moved) {
      if (Math.hypot(...delta) < .25) return;
      checkpoint(); d.moved = true;
    }
    change(reshape(d.original, d.path, d.index, d.field, delta, linked && !e.altKey));
  }
  function grip(i: number, field: keyof Node, [x, y]: XY) {
    const anchor = field === 'at';
    return <g key={`${i}-${field}`} transform={`translate(${x} ${y}) scale(${1/scale})`}>
      {anchor ? <rect x={-2.2} y={-2.2} width={4.4} height={4.4} rx={.6} className={index === i ? 'selected' : 'anchor'} />
        : <circle r={2} className="handle" />}
      <circle r={anchor ? 4 : 3.4} className="hit" data-node={i} data-field={field}
        onPointerDown={e => down(e, active, i, field)} />
    </g>;
  }
  return <g className="shape-guides" onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
    {drawings.map(path => <path key={path.id} d={path.d} transform={path.transform} className="part-hit"
      data-part={path.id} strokeWidth={path.stroke ?? 0} pointerEvents={path.stroke ? 'stroke' : 'fill'}
      onPointerDown={e => down(e, path)} />)}
    <g data-local="" transform={active.transform}>
      <path d={active.d} className="part-guide" pointerEvents="none" />
      {(['incoming', 'outgoing'] as const).map(field => {
        const control = selected[field];
        if (!control) return null;
        return <g key={field}><line x1={selected.at[0]} y1={selected.at[1]} x2={control[0]} y2={control[1]} pointerEvents="none" />
          {grip(index, field, control)}</g>;
      })}
      {active.nodes.map((p, i) => grip(i, 'at', p.at))}
    </g>
  </g>;
}

export function ShapePanel({ lang, part, index, linked, setLinked, select, shape, change, checkpoint, playing }: Omit<Props, 'drawings'> & {
  lang: 'zh' | 'en'; setLinked: (value: boolean) => void; playing: boolean;
}) {
  const zh = lang === 'zh';
  const reset = (all: boolean) => {
    checkpoint(); const next = { ...shape }; delete next[part]; change(all ? {} : next);
  };
  return <>
    <section>
      <div className="row"><h2>{zh ? '基础造型' : 'Base shape'}</h2><small>{zh ? '全片段' : 'All frames'}</small></div>
      <div className="path-tracks">{partIDs.map(id => <button key={id} className="shape-choice row" aria-pressed={part === id} onClick={() => select(id, 0)}>
        {parts[id][lang]}<small>{shape[id] && '● '}{parts[id].count} {zh ? '点' : 'pts'}</small></button>)}</div>
    </section>
    <section>
      <div className="row"><h2>{zh ? '锚点' : 'Anchor'}</h2><div className="speeds">{Array.from({length: parts[part].count}, (_, i) =>
        <button key={i} aria-pressed={i === index} onClick={() => select(part, i)}>{i+1}</button>)}</div></div>
      <label className="linked"><input type="checkbox" checked={linked} onChange={e => setLinked(e.target.checked)} />{zh ? '联动两侧手柄 · Alt 暂时断开' : 'Align handles · Alt to unlink'}</label>
      <p className="edit-hint">{zh ? '拖轮廓移动部件，拖方点改形，拖圆点调弧度。修改跟随本版动作，不加关键帧。' : 'Drag a part, square anchor or round handle. Edits follow this take without adding keys.'}</p>
    </section>
    <section className="shape-reset row">
      <button disabled={playing || !shape[part]} onClick={() => reset(false)}>{zh ? '还原部件' : 'Reset part'}</button>
      <button disabled={playing || !Object.keys(shape).length} onClick={() => reset(true)}>{zh ? '还原造型' : 'Reset shape'}</button>
    </section>
  </>;
}
