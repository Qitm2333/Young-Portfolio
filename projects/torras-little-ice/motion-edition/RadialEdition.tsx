import { useLayoutEffect, useMemo, useRef } from 'react';
import { useArtClock } from '../inline-notes/useArtClock';
import { createRadialScore, RADIAL_AXES, RADIAL_SCALE as SCALE, radialTime, type RadialStudy } from './radialScore';

const SIDES = [
  ['a different way to', 'look at things'],
  ['out of the ordinary', 'into something new'],
  ['a little off centre', 'just the right angle'],
];
const CENTRES = ['🌱', 'oh!', '✳', 'hello', '☀', 'again'];
const EMOJI_ACCENTS = [
  { angle: 30, radius: 420, text: '🍋' },
  { angle: 150, radius: 455, text: '🫧' },
  { angle: 270, radius: 405, text: '🍃' },
];
const set = (node: Element, name: string, value: string) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
type AxisNodes = { mark: SVGGElement; path: SVGPathElement; left: SVGGElement; right: SVGGElement; reveal: SVGCircleElement };

export function RadialEdition({ width, height, paused, reduced, seek, study }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number; study: RadialStudy;
}) {
  const host = useRef<HTMLElement>(null), flower = useRef<SVGGElement>(null), centreClip = useRef<SVGCircleElement>(null);
  const centre = useRef<SVGTextElement>(null);
  const emojiNodes = useRef(new Map<number, SVGGElement>());
  const nodes = useRef(new Map<number, AxisNodes>());
  const scores = useMemo(() => RADIAL_AXES.map((_, axis) => createRadialScore(axis, study)), [study]);
  const seedWindow = useMemo(() => {
    const contour = scores[0].rest.path;
    const scalePath = (scale: number) => contour.replace(/-?\d*\.?\d+(?:e[+-]?\d+)?/gi, value => String(Number(value) * scale));
    // The extra arms emerge from the shared seed. As they re-enter it, the
    // original contour takes over instead of stacking three dark outlines.
    return `M-2000 -2000H2000V2000H-2000Z ${scalePath(1.12)} ${scalePath(-1.12).replace(/^M/, 'L')}Z`;
  }, [scores]);
  const paint = (time: number) => {
    const clock = radialTime(reduced ? 2000 : time, study);
    set(flower.current!, 'transform', `rotate(${clock.rotation})`);
    let inner = Infinity, extension = 0;
    scores.forEach((score, i) => {
      const node = nodes.current.get(i);
      if (!node) return;
      const pose = reduced ? score.open : score.at(time);
      set(node.path, 'd', pose.path);
      set(node.mark, 'visibility', reduced || score.visible(time) ? 'visible' : 'hidden');
      const edge = score.shoulder(pose.extension);
      set(node.left, 'transform', `translate(${-edge} 0)`);
      set(node.right, 'transform', `translate(${edge} 0)`);
      // Typography is revealed by the physical opening, not a timed opacity.
      // It is already out of the central space before the six arms merge.
      set(node.reveal, 'r', String(Math.max(0, pose.extension * SCALE * 4.8)));
      inner = Math.min(inner, pose.innerEdge * SCALE);
      extension += pose.extension / scores.length;
    });
    if (study === 'spin') {
      const expansion = Math.max(0, Math.min(1.08, extension / scores[0].open.extension));
      const reveal = Math.max(0, Math.min(1, (expansion - .22) / .78));
      const alpha = reveal * reveal * (3 - 2 * reveal);
      EMOJI_ACCENTS.forEach((emoji, i) => {
        const node = emojiNodes.current.get(i);
        if (!node) return;
        const radius = 64 + (emoji.radius - 64) * expansion;
        // Positions follow the open gaps; the emoji themselves stay upright.
        set(node, 'transform', `rotate(${emoji.angle}) translate(${radius} 0) rotate(${-emoji.angle - clock.rotation})`);
        set(node, 'opacity', String(alpha));
      });
    }
    set(centreClip.current!, 'r', String(Math.max(0, Math.min(130, inner - 30))));
    centre.current!.textContent = CENTRES[clock.beat];
    centre.current!.classList.toggle('radial-centre-emoji', clock.beat === 0 || clock.beat === 4);
    if (host.current) {
      host.current.dataset.time = time.toFixed(2);
      host.current.dataset.rotation = clock.rotation.toFixed(3);
      host.current.dataset.beat = String(clock.beat);
    }
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  useLayoutEffect(() => { paint(seek); }, [width, height]);
  return <section className="edition-radial" ref={host} data-study={study} aria-label={study === 'piston'
    ? 'Three bracket pairs unfold, breathe inward and outward three times, then fold into the next angle.'
    : 'Three bracket pairs share a hexagon, unfold at sixty-degree offsets, and fold into the next angle.'}>
    <svg className="radial-field" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs><clipPath id="radial-centre-clip"><circle ref={centreClip} r="0" /></clipPath>
        <clipPath id="radial-shared-seed"><path d={seedWindow} clipRule="evenodd" fillRule="evenodd" /></clipPath>
      </defs>
      <g transform={`translate(${width / 2} ${height / 2})`}>
        <g ref={flower}>
          {study === 'spin' && <g className="radial-emoji-accents">
            {EMOJI_ACCENTS.map((emoji, i) => <g key={i} opacity="0" ref={node => {
              if (node) emojiNodes.current.set(i, node);
              else emojiNodes.current.delete(i);
            }}><text dominantBaseline="central" textAnchor="middle">{emoji.text}</text></g>)}
          </g>}
          {RADIAL_AXES.map((angle, i) => <g key={angle} className={`radial-axis radial-axis-${i}`} transform={`rotate(${angle})`} ref={axis => {
          if (axis) nodes.current.set(i, { mark: axis.querySelector('.radial-mark')!, path: axis.querySelector('defs path')!, left: axis.querySelector('.radial-left')!, right: axis.querySelector('.radial-right')!, reveal: axis.querySelector('clipPath circle')! });
          else nodes.current.delete(i);
        }}>
          <defs><path id={`radial-path-${i}`} d={scores[i].rest.path} /><clipPath id={`radial-reveal-${i}`}><circle r="0" /></clipPath></defs>
          <g className="radial-mark" clipPath={i ? 'url(#radial-shared-seed)' : undefined} transform={`scale(${SCALE})`} fill="none" stroke="currentColor" strokeWidth={2.2 / SCALE} strokeLinecap="round" strokeLinejoin="round">
            <use href={`#radial-path-${i}`} /><use href={`#radial-path-${i}`} transform="rotate(180)" />
          </g>
          <g clipPath={`url(#radial-reveal-${i})`}>
            <g className="radial-left"><text dominantBaseline="central" textAnchor="end">{SIDES[i][0]}</text></g>
            <g className="radial-right"><text dominantBaseline="central">{SIDES[i][1]}</text></g>
          </g>
        </g>)}</g>
        <g clipPath="url(#radial-centre-clip)"><text ref={centre} className="radial-centre" textAnchor="middle" dominantBaseline="central" /></g>
      </g>
    </svg>
  </section>;
}
