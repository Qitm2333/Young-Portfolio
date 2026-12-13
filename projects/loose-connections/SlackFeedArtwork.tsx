import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { CachedPaper } from './Print';
import { SpoolStrandArtwork, type PrintLayer, type StrandPrint } from './SpoolStrandArtwork';
import { FORMATS } from './score';
import type { ArtworkProps } from './TouchArtwork';
import { slackCycleDuration, slackPlayer, slackFeedPoints, slackFraming, type SlackFeedState, type SlackFeedSettings } from './strands/SlackFeedSimulation';

type Props = Pick<ArtworkProps, 'format' | 'palette' | 'paused' | 'speed' | 'zh' | 'svgRef'> & {
  transparent?: boolean;
  cached?: SlackFeedState;
  clipFrame?: number;
  print?: StrandPrint;
  softLight: boolean;
  rate: number;
  settings: SlackFeedSettings;
  guides?: boolean;
  seek: { time: number; revision: number };
  onTime: (time: number) => void;
};

export function StrandGuides({ width, height, settings, ink, upperGuide }: {
  width: number; height: number; settings: SlackFeedSettings; ink: string; upperGuide: React.Ref<SVGGElement>;
}) {
  return <g stroke={ink} opacity=".45" fill="none" strokeWidth="1.5">
      {[.5 - settings.span / 2, .5 + settings.span / 2].map((y, i) => <g key={i} ref={i === 0 ? upperGuide : undefined}><circle cx={width * .5} cy={height * y} r="10" /><path d={`M${width * .5 - 24} ${height * y}h48`} /><text x={width * .5 + 30} y={height * y + 5} fill={ink} stroke="none" fontSize="15">{i ? 'INLET' : settings.clamped ? 'CLAMP' : 'HINGE'}</text></g>)}
    </g>;
}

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

/** One player and one clock. Switching the print layer never restarts the rope. */
export function SlackFeedArtwork(props: Props) {
  const { format, palette, rate, settings, guides, zh, svgRef, print } = props;
  const { width, height } = FORMATS[format];
  const path = useRef<SVGPathElement>(null), group = useRef<SVGGElement>(null);
  const upperGuide = useRef<SVGGElement>(null), overlay = useRef<PrintLayer>(null);
  const current = useRef(props);
  current.current = props;
  const frame = useRef<SlackFeedState | null>(null);
  const draw = () => {
    const state = frame.current;
    if (!state) return;
    if (overlay.current) overlay.current.draw(state);
    else path.current?.setAttribute('d', linePath(state));
    upperGuide.current?.setAttribute('transform', 'translate(0 ' + height * (state.top - (.5 - settings.span / 2)) + ')');
    group.current?.setAttribute('data-feed-length', state.feed.toFixed(2));
    group.current?.setAttribute('data-material-count', String(state.materialIds.length - 3));
  };
  const redraw = useRef(draw);
  redraw.current = draw;
  useLayoutEffect(() => { draw(); }, [!!print, guides]);
  const preview = props.clipFrame !== undefined;
  useLayoutEffect(() => {
    if (!props.cached) return;
    frame.current = props.cached;
    redraw.current();
    group.current?.setAttribute('data-time', props.cached.elapsed.toFixed(3));
  }, [props.cached]);
  useEffect(() => {
    if (preview) return;
    const play = slackPlayer(width, height, settings, rate), duration = slackCycleDuration(rate);
    let clock = 0, last = 0, revision = -1, reported = -1, raf = 0;
    const resetStamp = () => { last = 0; };
    const tick = (stamp: number) => {
      raf = requestAnimationFrame(tick);
      const { paused, speed, seek, onTime } = current.current;
      const dt = last ? (stamp - last) / 1000 : 0;
      last = stamp;
      if (revision !== seek.revision) {
        revision = seek.revision;
        clock = Math.max(0, Math.min(duration, seek.time));
      } else if (!paused && !document.hidden && dt > 0) clock = (clock + dt * speed) % duration;
      else return;
      frame.current = play(clock);
      redraw.current();
      group.current?.setAttribute('data-time', clock.toFixed(3));
      if (Math.floor(clock * 10) !== reported) { reported = Math.floor(clock * 10); onTime(clock); }
    };
    document.addEventListener('visibilitychange', resetStamp);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', resetStamp); };
  }, [width, height, settings, rate, preview]);

  return <svg ref={svgRef} data-clip-frame={props.cached ? props.clipFrame : undefined} viewBox={`0 0 ${width} ${height}`} className={'lc-canvas lc-symbol-canvas ' + (print ? 'lc-spool-canvas' : 'lc-slack-canvas')} role="img"
    aria-label={print ? (zh ? '连续长串：送入、折叠与抽离' : 'Continuous strand: feed, fold and release') : (zh ? '定向送绳：从下方持续送入材料，折叠后从上方抽离' : 'Directional feed: material enters from below, folding before take-up from above')}>
    {print && !props.transparent && <CachedPaper softLight={props.softLight} width={width} height={height} palette={palette} />}
    <g style={print && props.softLight ? { filter: 'blur(.45px)', opacity: .84 } : undefined}
      transform={slackFraming(width, height)} ref={group} data-slack-feed="directional" data-spool-flow={print ? 'material-length' : undefined}>
      {guides && <StrandGuides width={width} height={height} settings={settings} ink={palette.ink} upperGuide={upperGuide} />}
      {print ? <SpoolStrandArtwork ref={overlay} {...print} format={format} palette={palette} settings={settings} frame={frame} />
        : <path ref={path} fill="none" stroke={palette.ink} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" opacity=".82" />}
    </g>
  </svg>;
}
