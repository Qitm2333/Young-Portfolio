import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { bendContour, createCurveField, curvedDrift, curvedGestureTime, curvedWindow, pathCoordinates, type CurveStudy } from './curvedField';

const SCALE = .43;
const PAD = 18;
const AIR = 24;
const COPY = [
  ['a little room for', 'whatever comes next'],
  ['somewhere between', 'here and nowhere else'],
  ['let the day find', 'its own rhythm'],
  ['not quite a straight line', 'a softer way around'],
  ['nothing urgent', 'nothing missing'],
  ['a small change of plans', 'follow the feeling'],
  ['while the world keeps turning', 'take the long way home'],
  ['leave a little space', 'for something to grow'],
  ['more feeling, less hurry', 'one thing, then another'],
  ['in no particular order', 'somewhere to begin'],
  ['a little coffee, a daydream', 'stay for another minute'],
  ['begin again, differently', 'and see where it takes us'],
];
const CONTENT = ['a little detour', '☕', 'own rhythm', '〜(￣▽￣〜)', 'somewhere', '🌱', 'slow down', 'a soft turn', '🦋', 'and back', 'room to play', '(*˘︶˘*)'];
const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;
const REST = probe.frame('open', 0);
const restCoordinates = pathCoordinates(REST.path);
const set = (node: Element, name: string, value: string) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
type Nodes = { group: SVGGElement; contour: SVGPathElement; clip: SVGPathElement; before: SVGTextPathElement;
  after: SVGTextPathElement; content: SVGTextPathElement; plain: SVGTextPathElement | null };
type Pose = { coordinates: number[]; extension: number; innerEdge: number; openness: number };

export function createCurvedScore(width: number, index: number) {
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2',
    spread: Math.max(1, ((width / 2 + PAD) / SCALE - offset) / slope), openingDuration: 820,
    closingDuration: 760, returnSpeedLimit: 430 });
  const hold = index % 4 === 0 ? 3500 : 1700 + index % 3 * 240;
  const closingAt = sampler.openDuration + hold;
  const duration = closingAt + sampler.closeDuration;
  // Cache material-space poses; only the small visible contour is bent at paint.
  const cache = new Map<number, Pose>();
  const pose = (age: number) => {
    if (age < 0) return { coordinates: restCoordinates, extension: 0, innerEdge: 0, openness: 0 };
    if (age >= sampler.openDuration && age < closingAt) age = sampler.openDuration;
    const key = Math.round(age * .12);
    const cached = cache.get(key);
    if (cached) return cached;
    const elapsed = key / .12;
    const f = sampler.frame(elapsed >= closingAt ? 'close' : 'open', elapsed >= closingAt ? elapsed - closingAt : elapsed);
    const result = { coordinates: pathCoordinates(f.path), extension: f.extension, innerEdge: f.innerEdge, openness: f.openness };
    cache.set(key, result);
    return result;
  };
  return { pose, duration, closingAt, openDuration: sampler.openDuration };
}

function RunningCopy({ index, before }: { index: number; before: boolean }) {
  const words = COPY[index % COPY.length];
  const phrase = before ? words[0] : words[1];
  const lead = `${COPY[(index + 3) % COPY.length].join(' ')}; ${COPY[(index + 7) % COPY.length].join(' ')}; `;
  const tail = `; ${COPY[(index + 5) % COPY.length].join(' ')}; ${COPY[(index + 2) % COPY.length].join(' ')}; `;
  return before ? <>{lead}<tspan className={index % 5 === 2 ? 'curve-copy-focus' : undefined}>{phrase}</tspan></>
    : <><tspan className={index % 5 === 4 ? 'curve-copy-focus' : undefined}>{phrase}</tspan>{tail}</>;
}

export function CurvedEdition({ study, width, height, paused, reduced, seek }: {
  study: CurveStudy; width: number; height: number; paused: boolean; reduced: boolean; seek: number;
}) {
  const host = useRef<HTMLElement>(null);
  const nodes = useRef(new Map<number, Nodes>());
  const lanes = useMemo(() => createCurveField(study, width, height), [study, width, height]);
  const [metrics, setMetrics] = useState(() => lanes.map(lane => ({ before: 2100, content: CONTENT[lane.id % CONTENT.length].length * 25 })));
  useLayoutEffect(() => {
    setMetrics(lanes.map(lane => {
      const node = nodes.current.get(lane.id)!;
      return { before: node.before.getComputedTextLength(), content: node.content.getComputedTextLength() };
    }));
  }, [lanes]);
  const scores = useMemo(() => metrics.map((m, i) => createCurvedScore(m.content, i)), [metrics]);
  const paint = (time: number) => {
    if (host.current) host.current.dataset.time = time.toFixed(2);
    lanes.forEach((lane, i) => {
      const node = nodes.current.get(i);
      if (!node) return;
      const anchor = lane.anchor + (reduced ? 0 : curvedDrift(time, i));
      const score = scores[i];
      const age = reduced ? score.openDuration : curvedGestureTime(time, i, score.duration);
      const pose = score.pose(age);
      const edge = (REST_HEX_EXTENTS.halfWidth + pose.extension) * SCALE + AIR;
      if (lane.symbol) {
        set(node.contour, 'd', bendContour(lane.curve, anchor, pose.coordinates, SCALE));
        const room = Math.max(0, pose.innerEdge * SCALE - 3);
        set(node.clip, 'd', curvedWindow(lane.curve, anchor, room));
        set(node.content, 'startOffset', String(anchor - metrics[i].content / 2));
        set(node.before, 'startOffset', String(anchor - edge - metrics[i].before));
        set(node.after, 'startOffset', String(anchor + edge));
        // Concentration follows geometry, including the settling tail. Crossing
        // the end of a gesture must not toggle between two unrelated colours.
        const presence = .5 + .38 * Math.max(0, Math.min(1, pose.openness));
        node.group.style.setProperty('--curve-presence', presence.toFixed(4));
        node.group.dataset.presence = presence.toFixed(4);
        node.group.dataset.room = (room * 2).toFixed(3);
        node.group.dataset.contentWidth = metrics[i].content.toFixed(3);
        node.group.dataset.phase = age < 0 ? 'rest' : age < score.openDuration ? 'opening' : age < score.closingAt ? 'hold' : 'closing';
        node.group.dataset.age = age.toFixed(3);
      } else if (node.plain) {
        set(node.plain, 'startOffset', String(anchor - metrics[i].before));
      }
    });
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  // Widths are measured after font loading, before the first visible paint.
  useLayoutEffect(() => { paint(seek); }, [metrics, lanes]);
  return <section className={`edition-curves curves-${study}`} ref={host} aria-label={`${study === 'arc' ? 'Cropped arcs' : study === 'wave' ? 'A flowing wave field' : 'An eccentric whirl'} of words and unfolding brackets.`}>
    <svg className="curved-field" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>{lanes.map(lane => <path key={lane.id} id={`curve-${study}-${lane.id}`} d={lane.curve.path} />)}</defs>
      {lanes.map(lane => {
        const i = lane.id;
        const content = CONTENT[i % CONTENT.length];
        const emoji = /\p{Extended_Pictographic}/u.test(content);
        return <g key={i} className={`curve-lane${lane.italic ? ' curve-italic' : ''}${lane.focus ? ' curve-focus-lane' : ''}`} data-lane={i} data-symbol={lane.symbol}
          data-duration={scores[i].duration} data-closing-at={scores[i].closingAt} ref={group => {
          if (group) nodes.current.set(i, { group, contour: group.querySelector('.curve-contour')!, clip: group.querySelector('clipPath path')!,
            before: group.querySelector('.curve-before textPath')!, after: group.querySelector('.curve-after textPath')!,
            content: group.querySelector('.curve-content textPath')!, plain: group.querySelector('.curve-plain textPath') });
          else nodes.current.delete(i);
        }}>
          <defs><clipPath id={`curve-window-${study}-${i}`}><path /></clipPath></defs>
          <g visibility={lane.symbol ? 'visible' : 'hidden'}>
            <path className="curve-contour" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <text className="curve-before" dominantBaseline="central"><textPath href={`#curve-${study}-${i}`}><RunningCopy index={i} before /></textPath></text>
            <text className="curve-after" dominantBaseline="central"><textPath href={`#curve-${study}-${i}`}><RunningCopy index={i} before={false} /></textPath></text>
          </g>
          <g clipPath={`url(#curve-window-${study}-${i})`} visibility={lane.symbol ? 'visible' : 'hidden'}>
            <text className={`curve-content${emoji ? ' curve-emoji' : ''}`} dominantBaseline="central"><textPath href={`#curve-${study}-${i}`}>{content}</textPath></text>
          </g>
          {!lane.symbol && <text className="curve-plain" dominantBaseline="central"><textPath href={`#curve-${study}-${i}`}><RunningCopy index={i} before /> {COPY[(i + 2) % COPY.length].join(' ')}; {COPY[(i + 6) % COPY.length].join(' ')}</textPath></text>}
        </g>;
      })}
    </svg>
  </section>;
}
