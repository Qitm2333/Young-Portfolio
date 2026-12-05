import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useArtClock } from '../inline-notes/useArtClock';
import { createGrowthMotion, GROWTH_FACES, GROWTH_PITCH, GROWTH_SCALE as SCALE, GROWTH_STEP, growthBirth, growthCamera, growthFaceIndex, growthWindow } from './growthScore';

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
const glyphs = GROWTH_FACES.map(face => Array.from(segmenter.segment(face)));
const set = (node: Element, key: string, value: string) => { if (node.getAttribute(key) !== value) node.setAttribute(key, value); };
type FaceMetric = { width: number; offsets: number[] };
type Nodes = { group: SVGGElement; contour: SVGPathElement; clip: SVGRectElement; glyphs: SVGTextElement[] };

export function GrowthEdition({ width, height, paused, reduced, seek }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number;
}) {
  const host = useRef<HTMLElement>(null);
  const nodes = useRef(new Map<number, Nodes>());
  const measure = useRef<SVGGElement>(null);
  const lastTime = useRef(seek);
  const [window, setWindow] = useState(() => growthWindow(seek, height));
  const indices = useMemo(() => Array.from({ length: window.end - window.start + 1 }, (_, i) => window.start + i), [window]);
  const [metrics, setMetrics] = useState<FaceMetric[]>(() => glyphs.map(face => ({ width: face.length * 34, offsets: face.map((_, i) => i * 34) })));
  useLayoutEffect(() => {
    setMetrics(Array.from(measure.current!.querySelectorAll('text')).map((text, i) => ({
      width: text.getComputedTextLength(), offsets: glyphs[i].map(glyph => text.getStartPositionOfChar(glyph.index).x),
    })));
  }, []);
  const scores = useMemo(() => metrics.map(metric => createGrowthMotion(metric.width)), [metrics]);
  const paint = (time: number) => {
    lastTime.current = time;
    const camera = reduced ? GROWTH_PITCH : growthCamera(time);
    const next = growthWindow(reduced ? GROWTH_STEP : time, height);
    if (next.start !== window.start || next.end !== window.end) setWindow(next);
    if (host.current) {
      host.current.dataset.time = time.toFixed(2);
      host.current.dataset.camera = camera.toFixed(3);
      host.current.dataset.generation = String(Math.floor(time / GROWTH_STEP));
    }
    for (const index of indices) {
      const node = nodes.current.get(index);
      if (!node) continue;
      const face = growthFaceIndex(index), score = scores[face];
      const born = reduced ? { visible: index < 5, y: index * GROWTH_PITCH } : growthBirth(index, time);
      set(node.group, 'visibility', born.visible ? 'visible' : 'hidden');
      if (!born.visible) continue;
      const frame = score.at(index, time);
      const travel = reduced ? camera : growthCamera(time, index);
      set(node.group, 'transform', `translate(${width / 2} ${height / 2 + born.y - travel})`);
      const pose = reduced ? score.open : frame.pose;
      set(node.contour, 'd', pose.path);
      const room = Math.max(0, pose.innerEdge * SCALE * 2 - 8);
      set(node.clip, 'x', String(-room / 2));
      set(node.clip, 'width', String(room));
      const age = Math.max(0, frame.openingAge);
      node.glyphs.forEach((glyph, g) => {
        const rhythm = face % 3;
        const amplitude = reduced ? 0 : 2.5 + 8 * Math.exp(-age / 1000);
        const y = rhythm === 0 ? amplitude * Math.sin(age / 180 - g * .65) : rhythm === 1 ? amplitude * .65 * Math.sin(age / 230) : 0;
        const x = rhythm === 2 ? amplitude * .5 * Math.sin(age / 140) * Math.exp(-age / 2200) : 0;
        set(glyph, 'transform', `translate(${x.toFixed(3)} ${y.toFixed(3)})`);
      });
      node.group.dataset.room = room.toFixed(3);
      node.group.dataset.phase = !reduced && frame.openingAge === 0 ? 'hexagon' : 'open';
      node.group.dataset.contentWidth = metrics[face].width.toFixed(3);
    }
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  useLayoutEffect(() => { paint(lastTime.current); }, [metrics, indices]);
  return <section className="edition-growth" ref={host} aria-label="Hexagons unfold into faces as they appear. Each new face sends an upward ripple through the conversation.">
    <svg className="growth-field" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <g ref={measure} visibility="hidden" className="growth-metrics">{GROWTH_FACES.map((face, i) => <text key={face} className={`growth-face growth-face-${i % 3}`}>{face}</text>)}</g>
      {indices.map(index => {
        const face = growthFaceIndex(index);
        return <g key={index} data-generation={index} className={`growth-row growth-tone-${index % 3}`} ref={group => {
          if (group) nodes.current.set(index, { group, contour: group.querySelector('defs path')!, clip: group.querySelector('clipPath rect')!, glyphs: Array.from(group.querySelectorAll('.growth-glyph')) });
          else nodes.current.delete(index);
        }}>
          <defs><path id={`growth-path-${index}`} d={scores[face].rest.path} /><clipPath id={`growth-clip-${index}`}><rect x="0" y="-48" width="0" height="96" /></clipPath></defs>
          <g transform={`scale(${SCALE})`} fill="none" stroke="currentColor" strokeWidth={2.2 / SCALE} strokeLinecap="round" strokeLinejoin="round">
            <use href={`#growth-path-${index}`} /><use href={`#growth-path-${index}`} transform="rotate(180)" />
          </g>
          <g clipPath={`url(#growth-clip-${index})`} className={`growth-face growth-face-${face % 3}`}>
            {glyphs[face].map((glyph, i) => <text className="growth-glyph" key={i} x={metrics[face].offsets[i] - metrics[face].width / 2} dominantBaseline="central">{glyph.segment}</text>)}
          </g>
        </g>;
      })}
    </svg>
  </section>;
}
