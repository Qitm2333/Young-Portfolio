import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { CUBE_IDLE_SPEED, CUBE_OPEN_SPIN_DURATION, createCubeCoast, openingSpin, returnAngularSpeed } from '../playground/cubeSpin';
import { columnCubeOutline } from './columnCube';
import { ColumnMarginCopy, ColumnSideCopy, createColumnCopy, type ColumnCopyOptions } from './ColumnSurround';

const LINES = ['in', 'our', '"own time"', '〜(￣▽￣〜)', '< a little >', '"back & forth"', '& round again', '(〜￣▽￣)〜', '< less hurry >', '"more feeling"', '& a little play', 'in', 'between'];
const FACES = new Set([3, 7]);
const SCALE = .43;
const FONT_SIZE = 48;
const ROW_PITCH = 85;
const BEAT = 110;
const LEAD = 280;
const HOLD = 960;
const PERIOD = 6200;
const QUARTER_TURN = Math.PI / 2;
const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const rest = probe.frame('open', 0);
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;
const set = (node: Element, key: string, value: string) => { if (node.getAttribute(key) !== value) node.setAttribute(key, value); };
type RowNodes = { group: SVGGElement; cube: SVGPathElement; brackets: SVGGElement; contour: SVGPathElement; clip: SVGRectElement;
  left: SVGGElement | null; right: SVGGElement | null };

export function createColumnRowScore(width: number) {
  const spread = Math.max(1, ((width / 2 + 18) / SCALE - innerOffset) / innerSlope);
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread,
    openingDuration: 720, closingDuration: 600, returnSpeedLimit: 1600 });
  const exitSpeed = 2 * Math.PI * 4000 / 720;
  const spin = openingSpin(0, CUBE_IDLE_SPEED, exitSpeed, QUARTER_TURN);
  const closeAt = CUBE_OPEN_SPIN_DURATION + sampler.openDuration + HOLD;
  const contactAt = closeAt + sampler.closingContact;
  const coast = createCubeCoast(returnAngularSpeed(sampler.closingSpeed * SCALE, SCALE), .85);
  // The next opening takes the live angle and speed left by the last return.
  // No reset, forced stop or opacity crossfade occurs at the loop boundary.
  const coastAge = (PERIOD - contactAt) / 1000;
  const repeatSpin = openingSpin(coast.angleAt(coastAge), coast.speedAt(coastAge), exitSpeed, QUARTER_TURN);
  return { sampler, spin, repeatSpin, closeAt, contactAt, coast };
}

/** A vertical score. Every line has one clock for its cube, contour and copy. */
export function ColumnEdition({ width, height, paused, reduced, seek, surrounded = false, copySeed = 17, randomText = true, randomEmoji = true }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number; surrounded?: boolean;
  copySeed?: number; randomText?: boolean; randomEmoji?: boolean;
}) {
  const host = useRef<HTMLElement>(null);
  const nodes = useRef(new Map<number, RowNodes>());
  const [metrics, setMetrics] = useState(() => LINES.map(line => line.length * FONT_SIZE * .6));
  const copy = useMemo(() => createColumnCopy({ seed: copySeed, randomText, randomEmoji } satisfies ColumnCopyOptions), [copySeed, randomText, randomEmoji]);
  useLayoutEffect(() => {
    setMetrics(LINES.map((_, i) => nodes.current.get(i)!.group.querySelector<SVGTextElement>('.column-main-copy')!.getComputedTextLength()));
  }, []);
  const scores = useMemo(() => metrics.map(createColumnRowScore), [metrics]);
  const pitch = Math.min(ROW_PITCH, (height - 250) / (LINES.length - 1));
  const paint = (time: number) => {
    const cycle = Math.floor(time / PERIOD);
    const local = time % PERIOD;
    if (host.current) {
      host.current.dataset.time = String(time);
      host.current.dataset.period = String(PERIOD);
      host.current.dataset.cycle = String(cycle);
    }
    scores.forEach((score, i) => {
      const node = nodes.current.get(i);
      if (!node) return;
      const age = local - LEAD - i * BEAT;
      const opening = age >= CUBE_OPEN_SPIN_DURATION && age < score.closeAt;
      const closing = age >= score.closeAt && age < score.contactAt;
      const brackets = reduced || opening || closing;
      let angle = 0;
      if (age < 0 && cycle > 0) angle = score.coast.angleAt((age + PERIOD - score.contactAt) / 1000);
      else if (age >= 0 && age < CUBE_OPEN_SPIN_DURATION) angle = (cycle ? score.repeatSpin : score.spin).angleAt(age / CUBE_OPEN_SPIN_DURATION);
      else if (age >= score.contactAt) {
        angle = score.coast.angleAt((age - score.contactAt) / 1000);
      }
      set(node.cube, 'visibility', brackets ? 'hidden' : 'visible');
      set(node.brackets, 'visibility', brackets ? 'visible' : 'hidden');
      let extension = 0;
      if (!brackets) {
        set(node.cube, 'd', columnCubeOutline(angle));
        set(node.clip, 'width', '0');
      } else {
        const pose = reduced ? score.sampler.frame('open', score.sampler.openDuration)
          : closing ? score.sampler.frame('close', age - score.closeAt)
          : score.sampler.frame('open', age - CUBE_OPEN_SPIN_DURATION);
        set(node.contour, 'd', pose.path);
        extension = pose.extension;
        // Fixed-size type is revealed by the actual gap, including on return.
        const room = Math.max(0, pose.innerEdge * 2 * SCALE - 8);
        set(node.clip, 'x', String(-room / 2));
        set(node.clip, 'width', String(room));
      }
      if (node.left && node.right) {
        // The shoulder is the widest point of the same deformed contour.
        // Running copy inherits its real spring travel, with 24px of clear air.
        const edge = (REST_HEX_EXTENTS.halfWidth + extension) * SCALE + 24;
        set(node.left, 'transform', `translate(${-edge} 0)`);
        set(node.right, 'transform', `translate(${edge} 0)`);
        node.group.dataset.copyEdge = edge.toFixed(3);
      }
      node.group.dataset.phase = brackets ? closing ? 'closing' : 'opening' : age < 0 ? 'rest' : age < CUBE_OPEN_SPIN_DURATION ? 'spin' : 'coast';
      node.group.dataset.age = age.toFixed(2);
      node.group.dataset.angle = angle.toFixed(5);
    });
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });

  return <section ref={host} className={`edition-column${surrounded ? ' column-surrounded' : ''}`}
    aria-label={surrounded ? 'A dense field of words is pushed aside by a column of unfolding brackets, then flows back as they close.'
      : 'A vertical column of rotating cubes unfolds into words, then gathers back in a rhythmic wave.'}>
    <svg className="column-field" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {surrounded && <ColumnMarginCopy height={height} pitch={pitch} copy={copy} />}
      {LINES.map((line, i) => <g key={i} className={`column-row${FACES.has(i) ? ' column-face' : ''}`}
        transform={`translate(${width / 2} ${height / 2 + (i - (LINES.length - 1) / 2) * pitch})`} ref={group => {
          if (group) nodes.current.set(i, { group, cube: group.querySelector('.column-cube')!, brackets: group.querySelector('.column-brackets')!,
            contour: group.querySelector('defs path')!, clip: group.querySelector('clipPath rect')!,
            left: group.querySelector('.column-copy-left'), right: group.querySelector('.column-copy-right') });
          else nodes.current.delete(i);
        }}>
        <defs><path id={`column-path-${i}`} d={rest.path} /><clipPath id={`column-clip-${i}`}><rect x="0" y="-36" width="0" height="72" /></clipPath></defs>
        <g transform={`scale(${SCALE})`} fill="none" stroke="currentColor" strokeWidth={2.2 / SCALE} strokeLinecap="round" strokeLinejoin="round">
          <path className="column-cube" d={columnCubeOutline(0)} />
          <g className="column-brackets" visibility="hidden"><use href={`#column-path-${i}`} /><use href={`#column-path-${i}`} transform="rotate(180)" /></g>
        </g>
        <g clipPath={`url(#column-clip-${i})`}><text className="column-main-copy" textAnchor="middle" dominantBaseline="central">{line}</text></g>
        {surrounded && <ColumnSideCopy index={i} restEdge={REST_HEX_EXTENTS.halfWidth * SCALE + 24} copy={copy} />}
      </g>)}
    </svg>
  </section>;
}
