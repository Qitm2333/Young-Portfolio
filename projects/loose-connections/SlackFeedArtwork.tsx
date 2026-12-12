import React, { useEffect, useRef } from 'react';
import { Paper } from './Print';
import { FORMATS } from './score';
import type { ArtworkProps } from './TouchArtwork';
import { slackCycleDuration, createSlackFeed, slackFeedPoints, slackFraming, stepSlackFeed, type SlackFeedState, type SlackFeedSettings } from './strands/SlackFeedSimulation';

type Props = Pick<ArtworkProps, 'format' | 'palette' | 'paused' | 'speed' | 'zh' | 'svgRef'> & {
  rate: number;
  settings: SlackFeedSettings;
  guides?: boolean;
  seek: { time: number; revision: number };
  onTime: (time: number) => void;
};

function linePath(state: SlackFeedState) {
  const points = slackFeedPoints(state);
  let d = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * .5;
    const midY = (points[i].y + points[i + 1].y) * .5;
    d += ` Q${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const end = points.at(-1)!;
  return `${d} L${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/** A line-only test of upward material delivery and passive folding. */
export function SlackFeedArtwork({ format, palette, paused, speed, rate, settings, guides = false, zh, svgRef, seek, onTime }: Props) {
  const { width, height } = FORMATS[format];
  const path = useRef<SVGPathElement>(null), group = useRef<SVGGElement>(null);
  const upperGuide = useRef<SVGGElement>(null);
  const current = useRef({ paused, speed, rate, seek, onTime });
  current.current = { paused, speed, rate, seek, onTime };

  useEffect(() => {
    let state = createSlackFeed(width, height, settings), clock = 0, last = 0, accumulator = 0, revision = -1, reported = -1, raf = 0;
    const fixed = 1 / 120;
    const draw = () => {
      path.current?.setAttribute('d', linePath(state));
      upperGuide.current?.setAttribute('transform', `translate(0 ${height * (state.top - (.5 - settings.span / 2))})`);
      group.current?.setAttribute('data-time', clock.toFixed(3));
      group.current?.setAttribute('data-feed-length', state.feed.toFixed(2));
      group.current?.setAttribute('data-material-count', String(state.materialIds.length - 3));
    };
    const tick = (stamp: number) => {
      const c = current.current;
      if (revision !== c.seek.revision) {
        revision = c.seek.revision;
        state = createSlackFeed(width, height, settings); clock = 0; accumulator = 0;
        const target = Math.min(slackCycleDuration(c.rate), Math.max(0, c.seek.time));
        const steps = Math.floor(target / fixed);
        for (let i = 0; i < steps; i++) stepSlackFeed(state, fixed, c.rate, true);
        const remainder = target - steps * fixed;
        if (remainder > 1e-8) stepSlackFeed(state, remainder, c.rate, true);
        clock = target;
        last = stamp;
      } else {
        const dt = last ? Math.min(.05, (stamp - last) / 1000) : 0; last = stamp;
        if (!c.paused && !document.hidden) {
          accumulator += dt * c.speed;
          while (accumulator >= fixed) {
            if (clock >= slackCycleDuration(c.rate) - 1e-8) {
              state = createSlackFeed(width, height, settings);
              clock = 0;
            }
            stepSlackFeed(state, fixed, c.rate, true);
            accumulator -= fixed;
            clock = Math.min(slackCycleDuration(c.rate), clock + fixed);
          }
        }
      }
      draw();
      if (Math.floor(clock * 10) !== reported) { reported = Math.floor(clock * 10); c.onTime(clock); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [width, height, settings]);

  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-symbol-canvas lc-slack-canvas" role="img" aria-label={zh ? '定向送绳：从下方持续送入材料，折叠后从上方抽离' : 'Directional feed: material enters from below, folding before take-up from above'}>
    <Paper width={width} height={height} palette={palette} />
    <g transform={slackFraming(width, height)}>
    {guides && <g stroke={palette.ink} opacity=".45" fill="none" strokeWidth="1.5">
      {[.5 - settings.span / 2, .5 + settings.span / 2].map((y, i) => <g key={i} ref={i === 0 ? upperGuide : undefined}><circle cx={width * .5} cy={height * y} r="10" /><path d={`M${width * .5 - 24} ${height * y}h48`} /><text x={width * .5 + 30} y={height * y + 5} fill={palette.ink} stroke="none" fontSize="15">{i ? 'INLET' : settings.clamped ? 'CLAMP' : 'HINGE'}</text></g>)}
    </g>}
    <g ref={group} data-slack-feed="directional" data-time="0" data-feed-length="0">
      <path ref={path} fill="none" stroke={palette.ink} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" opacity=".82" />
    </g>
    </g>
  </svg>;
}
