import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useArtClock } from '../inline-notes/useArtClock';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';
import { faceActionTiming } from '../playground/Faces';
import { faceEnvelope } from '../playground/faceGeometry';
import { growthFaceClock } from './growthFaceMotion';
import { createGrowthMotion, GROWTH_FACES, GROWTH_PITCH, GROWTH_SCALE as SCALE, GROWTH_STEP, growthBirth, growthCamera, growthFaceIndex, growthWindow } from './growthScore';

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const glyphs = GROWTH_FACES.map(face => Array.from(segmenter.segment(face.text)));
const actions = GROWTH_FACES.map(faceActionTiming);
const set = (node: Element, key: string, value: string) => { if (node.getAttribute(key) !== value) node.setAttribute(key, value); };
type FaceMetric = { width: number; height: number; offsets: number[] };
type Nodes = { group: SVGGElement; contour: SVGPathElement; clip: SVGRectElement; action: SVGGElement; left: SVGGElement; right: SVGGElement };
const MARGINS = [
  ['well, hello', 'there you are'], ['a little wave', 'and away we go'],
  ['take your time', 'no hurry here'], ['room for one', 'more little thing'],
  ['somewhere', 'in good company'], ['a new thought', 'passes through'],
  ['off we go', 'follow along'], ['nothing urgent', 'just like that'],
];

export function GrowthEdition({ width, height, paused, reduced, seek, interval = GROWTH_STEP }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number; interval?: number;
}) {
  const host = useRef<HTMLElement>(null);
  const nodes = useRef(new Map<number, Nodes>());
  const measure = useRef<SVGGElement>(null);
  const lastTime = useRef(seek);
  const [window, setWindow] = useState(() => growthWindow(seek, height, interval));
  const indices = useMemo(() => Array.from({ length: window.end - window.start + 1 }, (_, i) => window.start + i), [window]);
  const [metrics, setMetrics] = useState<FaceMetric[]>(() => glyphs.map(face => ({ width: face.length * 34, height: 76, offsets: face.map((_, i) => i * 34) })));
  useLayoutEffect(() => {
    setMetrics(Array.from(measure.current!.querySelectorAll('text')).map((text, i) => ({
      width: text.getComputedTextLength(), height: text.getBBox().height, offsets: glyphs[i].map(glyph => text.getStartPositionOfChar(glyph.index).x),
    })));
  }, []);
  const envelopes = useMemo(() => metrics.map((metric, i) => faceEnvelope(metric.width, metric.height, GROWTH_FACES[i].motion)), [metrics]);
  const scores = useMemo(() => envelopes.map(envelope => createGrowthMotion(envelope.x * 2, interval)), [envelopes, interval]);
  const paint = (time: number) => {
    lastTime.current = time;
    const camera = reduced ? GROWTH_PITCH : growthCamera(time, undefined, interval);
    const next = growthWindow(reduced ? interval : time, height, interval);
    if (next.start !== window.start || next.end !== window.end) setWindow(next);
    if (host.current) {
      host.current.dataset.time = time.toFixed(2);
      host.current.dataset.camera = camera.toFixed(3);
      host.current.dataset.generation = String(Math.floor(time / interval));
      host.current.dataset.interval = String(interval);
    }
    for (const index of indices) {
      const node = nodes.current.get(index);
      if (!node) continue;
      const face = growthFaceIndex(index), score = scores[face];
      const born = reduced ? { visible: index < 5, y: index * GROWTH_PITCH } : growthBirth(index, time, interval);
      set(node.group, 'visibility', born.visible ? 'visible' : 'hidden');
      if (!born.visible) continue;
      const frame = score.at(index, time);
      const travel = reduced ? camera : growthCamera(time, index, interval);
      set(node.group, 'transform', `translate(${width / 2} ${height / 2 + born.y - travel})`);
      const pose = reduced ? score.open : frame.pose;
      set(node.contour, 'd', pose.path);
      const shoulder = (REST_HEX_EXTENTS.halfWidth + pose.extension) * SCALE + 32;
      // The margins ride on the same row and shoulder. No separate tween can
      // lag behind an opening, rebound, or the upward travelling impulse.
      set(node.left, 'transform', `translate(${-shoulder} 0)`);
      set(node.right, 'transform', `translate(${shoulder} 0)`);
      const room = Math.max(0, pose.innerEdge * SCALE * 2 - 8);
      set(node.clip, 'x', String(-room / 2));
      set(node.clip, 'width', String(room));
      const action = actions[face], entry = GROWTH_FACES[face];
      const clock = reduced ? action.start + action.duration + action.travel
        : growthFaceClock(frame.openingAge, score.openingPeak, action, entry.motion);
      node.action.style.setProperty('--face-delay', `${-clock}ms`);
      node.group.dataset.actionTime = clock.toFixed(3);
      node.group.dataset.room = room.toFixed(3);
      node.group.dataset.phase = !reduced && frame.openingAge === 0 ? 'hexagon' : 'open';
      node.group.dataset.contentWidth = metrics[face].width.toFixed(3);
    }
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  useLayoutEffect(() => { paint(lastTime.current); }, [metrics, indices, interval]);
  return <section className="edition-growth" ref={host} aria-label="Hexagons unfold into faces as they appear. Each new face sends an upward ripple through the conversation.">
    <svg className="growth-field" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <g ref={measure} visibility="hidden" className="growth-metrics">{GROWTH_FACES.map((face, i) => <text key={face.id} className={`growth-face growth-face-${i % 3}`}>{face.text}</text>)}</g>
      {indices.map(index => {
        const face = growthFaceIndex(index);
        const entry = GROWTH_FACES[face], action = actions[face];
        return <g key={index} data-generation={index} data-motion={entry.motion} className={`growth-row growth-tone-${index % 3}`} ref={group => {
          if (group) nodes.current.set(index, { group, contour: group.querySelector('defs path')!, clip: group.querySelector('clipPath rect')!, action: group.querySelector('.growth-action')!, left: group.querySelector('.growth-margin-left')!, right: group.querySelector('.growth-margin-right')! });
          else nodes.current.delete(index);
        }}>
          <defs><path id={`growth-path-${index}`} d={scores[face].rest.path} /><clipPath id={`growth-clip-${index}`}><rect x="0" y={-envelopes[face].y - 2} width="0" height={envelopes[face].y * 2 + 4} /></clipPath></defs>
          <g transform={`scale(${SCALE})`} fill="none" stroke="currentColor" strokeWidth={2.2 / SCALE} strokeLinecap="round" strokeLinejoin="round">
            <use href={`#growth-path-${index}`} /><use href={`#growth-path-${index}`} transform="rotate(180)" />
          </g>
          <g className={`growth-margin growth-margin-left${index % 2 ? ' growth-margin-italic' : ''}`}><text textAnchor="end" dominantBaseline="central">{MARGINS[index % MARGINS.length][0]}</text></g>
          <g className={`growth-margin growth-margin-right${index % 2 ? '' : ' growth-margin-italic'}`}><text dominantBaseline="central">{MARGINS[index % MARGINS.length][1]}</text></g>
          <g clipPath={`url(#growth-clip-${index})`} className={`growth-face growth-face-${face % 3}`}>
            <g className="face-characters growth-action" data-motion={entry.motion} style={{ '--action-length': `${action.duration}ms`, '--action-delay': `${action.start}ms` } as CSSProperties}>
              {glyphs[face].map((glyph, i) => <text className="growth-glyph face-glyph" key={i} x={metrics[face].offsets[i] - metrics[face].width / 2} dominantBaseline="central"
                style={{ '--wave-offset': `${i / Math.max(2, glyphs[face].length - 1) * action.travel}ms` } as CSSProperties}>{glyph.segment}</text>)}
            </g>
          </g>
        </g>;
      })}
    </svg>
  </section>;
}
