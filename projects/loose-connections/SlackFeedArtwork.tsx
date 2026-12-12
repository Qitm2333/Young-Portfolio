import React, { useEffect, useRef } from 'react';
import { Paper } from './Print';
import { FORMATS } from './score';
import type { ArtworkProps } from './TouchArtwork';
import { SLACK_FEED_DURATION, createSlackFeed, slackFeedPoints, stepSlackFeed, type SlackFeedState } from './strands/SlackFeedSimulation';

type Props = Pick<ArtworkProps, 'format' | 'palette' | 'paused' | 'speed' | 'zh' | 'svgRef'> & {
  rate: number;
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
export function SlackFeedArtwork({ format, palette, paused, speed, rate, zh, svgRef, seek, onTime }: Props) {
  const { width, height } = FORMATS[format];
  const path = useRef<SVGPathElement>(null), group = useRef<SVGGElement>(null);
  const current = useRef({ paused, speed, rate, seek, onTime });
  current.current = { paused, speed, rate, seek, onTime };

  useEffect(() => {
    let state = createSlackFeed(width, height), clock = 0, last = 0, accumulator = 0, revision = -1, reported = -1, raf = 0;
    const fixed = 1 / 120;
    const draw = () => {
      path.current?.setAttribute('d', linePath(state));
      group.current?.setAttribute('data-time', clock.toFixed(3));
      group.current?.setAttribute('data-feed-length', state.feed.toFixed(2));
      group.current?.setAttribute('data-material-count', String(state.nextMaterialId - 1));
    };
    const tick = (stamp: number) => {
      const c = current.current;
      if (revision !== c.seek.revision) {
        revision = c.seek.revision;
        state = createSlackFeed(width, height); clock = 0; accumulator = 0;
        const target = Math.min(SLACK_FEED_DURATION, Math.max(0, c.seek.time));
        while (clock + fixed <= target) { stepSlackFeed(state, fixed, c.rate); clock += fixed; }
        if (clock < target) { stepSlackFeed(state, target - clock, c.rate); clock = target; }
        last = stamp;
      } else {
        const dt = last ? Math.min(.05, (stamp - last) / 1000) : 0; last = stamp;
        if (!c.paused && !document.hidden) {
          accumulator += dt * c.speed;
          while (accumulator >= fixed) {
            stepSlackFeed(state, fixed, c.rate);
            accumulator -= fixed;
            clock = Math.min(SLACK_FEED_DURATION, clock + fixed);
          }
        }
      }
      draw();
      if (Math.floor(clock * 10) !== reported) { reported = Math.floor(clock * 10); c.onTime(clock); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [width, height]);

  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-symbol-canvas lc-slack-canvas" role="img" aria-label={zh ? '定向送绳：从下方持续送入材料，观察折叠与滑动' : 'Directional feed: material enters from below, folding and sliding'}>
    <Paper width={width} height={height} palette={palette} />
    <g ref={group} data-slack-feed="directional" data-time="0" data-feed-length="0">
      <path ref={path} fill="none" stroke={palette.ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" opacity=".82" />
    </g>
  </svg>;
}
