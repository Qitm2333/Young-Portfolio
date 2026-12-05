import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { createKineticMotion, createKineticRows, kineticStrip, KINETIC_PERIOD, KINETIC_SCALE as SCALE, type KineticStudy } from './kineticScore';

const STRIP_WIDTH = 3600;
const set = (node: Element, name: string, value: string) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
type RowNodes = { strip: HTMLDivElement; path: SVGPathElement; outline: SVGGElement; clip: SVGRectElement;
  reveal: SVGRectElement; left: SVGGElement; right: SVGGElement; main: SVGTextElement };

export function KineticEdition({ study, width, height, paused, reduced, seek }: {
  study: KineticStudy; width: number; height: number; paused: boolean; reduced: boolean; seek: number;
}) {
  const host = useRef<HTMLElement>(null);
  const nodes = useRef(new Map<number, RowNodes>());
  const rows = useMemo(() => createKineticRows(study, height), [study, height]);
  const [metrics, setMetrics] = useState(() => rows.map(row => row.content.length * 25.68));
  useLayoutEffect(() => { setMetrics(rows.map(row => nodes.current.get(row.row)!.main.getComputedTextLength())); }, [rows]);
  const motions = useMemo(() => {
    const byWidth = new Map<number, ReturnType<typeof createKineticMotion>>();
    return metrics.map(width => {
      if (!byWidth.has(width)) byWidth.set(width, createKineticMotion(width));
      return byWidth.get(width)!;
    });
  }, [metrics]);
  const paint = (time: number) => {
    if (host.current) {
      host.current.dataset.time = time.toFixed(2);
      host.current.dataset.period = String(KINETIC_PERIOD[study]);
    }
    rows.forEach((row, i) => {
      const node = nodes.current.get(row.row);
      if (!node) return;
      const stage = reduced ? { ...kineticStrip(study, row, 4000, width, height), z: 0, rx: 0, ry: 0, scale: 1, reveal: 1, visible: true, phase: 'hold' }
        : kineticStrip(study, row, time, width, height);
      node.strip.style.visibility = stage.visible ? 'visible' : 'hidden';
      if (!stage.visible) return;
      node.strip.style.transform = `translate3d(${stage.x.toFixed(3)}px,${stage.y.toFixed(3)}px,${stage.z.toFixed(3)}px) rotateZ(${stage.rz.toFixed(4)}deg) rotateY(${stage.ry.toFixed(4)}deg) rotateX(${stage.rx.toFixed(4)}deg) scale(${stage.scale.toFixed(5)})`;
      node.strip.dataset.stage = stage.phase;
      const extent = 52 + (STRIP_WIDTH / 2 - 52) * stage.reveal;
      set(node.reveal, 'x', String(-extent));
      set(node.reveal, 'width', String(extent * 2));
      const motion = motions[i];
      const pose = reduced && row.symbol ? motion.open : motion.pose(study, row, time, height);
      const edge = (REST_HEX_EXTENTS.halfWidth + pose.extension) * SCALE + 24;
      set(node.left, 'transform', `translate(${-edge} 0)`);
      set(node.right, 'transform', `translate(${edge} 0)`);
      set(node.path, 'd', pose.path);
      const room = Math.max(0, pose.innerEdge * 2 * SCALE - 6);
      set(node.clip, 'x', String(-room / 2));
      set(node.clip, 'width', String(room));
      set(node.outline, 'opacity', (.6 + .3 * Math.max(0, Math.min(1, pose.openness))).toFixed(4));
      node.strip.dataset.room = room.toFixed(3);
      node.strip.dataset.contentWidth = metrics[i].toFixed(3);
      node.strip.dataset.phase = pose.phase;
    });
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  useLayoutEffect(() => { paint(seek); }, [metrics, rows]);
  return <section ref={host} className={`edition-kinetic kinetic-${study}`} aria-label={study === 'closer'
    ? 'A tiny hexagon unfurls into a fan of typography, then whirls back into a seed.'
    : 'Printed ribbons tumble out of depth, unfold, and roll past the viewer.'}
    style={{ perspective: Math.min(width, height) * 1.2 }}>
    <div className="kinetic-stage">{rows.map((row, i) => <div key={row.row} data-row={row.row}
      className={`kinetic-strip kinetic-row${row.italic ? ' kinetic-italic' : ''}${row.focus ? ' kinetic-focus' : ''}${row.hero ? ' kinetic-hero' : ''}`}
      ref={strip => {
        if (strip) nodes.current.set(row.row, { strip, path: strip.querySelector('defs path')!, outline: strip.querySelector('.kinetic-outline')!,
          clip: strip.querySelector('.kinetic-content-window rect')!, reveal: strip.querySelector('.kinetic-strip-window rect')!,
          left: strip.querySelector('.kinetic-copy-left')!, right: strip.querySelector('.kinetic-copy-right')!, main: strip.querySelector('.kinetic-content')! });
        else nodes.current.delete(row.row);
      }}>
      <svg className="kinetic-ribbon" viewBox={`-${STRIP_WIDTH / 2} -64 ${STRIP_WIDTH} 128`} width={STRIP_WIDTH} height="128" aria-hidden="true">
        <defs>
          <path id={`kinetic-path-${study}-${i}`} d={motions[i].rest.path} />
          <clipPath id={`kinetic-window-${study}-${i}`} className="kinetic-content-window"><rect x="0" y="-44" width="0" height="88" /></clipPath>
          <clipPath id={`kinetic-strip-${study}-${i}`} className="kinetic-strip-window"><rect x="-52" y="-64" width="104" height="128" /></clipPath>
        </defs>
        <g clipPath={`url(#kinetic-strip-${study}-${i})`}>
          <g className="kinetic-outline" transform={`scale(${SCALE})`} visibility={row.symbol ? 'visible' : 'hidden'} fill="none" stroke="currentColor" strokeWidth={2.2 / SCALE} strokeLinecap="round" strokeLinejoin="round">
            <use href={`#kinetic-path-${study}-${i}`} /><use href={`#kinetic-path-${study}-${i}`} transform="rotate(180)" />
          </g>
          <g clipPath={`url(#kinetic-window-${study}-${i})`} visibility={row.symbol ? 'visible' : 'hidden'}><text className={`kinetic-content${row.emoji ? ' kinetic-emoji' : ''}`} textAnchor="middle" dominantBaseline="central">{row.content}</text></g>
          <g className="kinetic-copy-left"><text textAnchor="end" dominantBaseline="central">{row.lead}<tspan className={row.row % 5 === 1 ? 'kinetic-emphasis' : undefined}>{row.before}</tspan></text></g>
          <g className="kinetic-copy-right"><text dominantBaseline="central"><tspan className={row.row % 5 === -2 ? 'kinetic-emphasis' : undefined}>{row.after}</tspan>{row.tail}</text></g>
          {!row.symbol && <text className="kinetic-plain" textAnchor="middle" dominantBaseline="central">&</text>}
        </g>
      </svg>
    </div>)}</div>
  </section>;
}
