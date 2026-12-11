import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { Paper, PrintDefinitions } from './Print';
import { FORMATS, FORMS, type Piece } from './score';
import { phraseWords, PhraseStrandArtwork } from './PhraseStrandArtwork';
import { atDistance, cordSegments, layoutPhrase } from './strands/phrase-layout';
import { joinedCord } from './strands/curves';
import { spoolFrame, spoolTiming } from './strands/SpoolMotion';
import { strandTextStyle } from './strands/fonts';

type Props = React.ComponentProps<typeof PhraseStrandArtwork>;
type Box = { x: number; y: number; width: number; height: number };
const centers: Record<Piece['shape'], number> = { arch: 25, bean: 23, clover: 32.58, disc: 38, triangle: 34, star: 39, flower: 38, spark: 38, snowflake: 38 };

/** 02 owns its transport clock and geometry; 01's scrolling/Willow mechanics are
 * intentionally not modified by this directed folding experiment. */
export function SpoolStrandArtwork(props: Props) {
  const { format, palette, seed, text, font, accent, fontScale, zh, svgRef } = props;
  const { width, height } = FORMATS[format], unit = Math.min(width, height);
  const fontSize = unit * .06 * fontScale;
  const words = useMemo(() => phraseWords(text), [text]);
  const measure = useRef<(SVGTextElement | null)[]>([]);
  const measureKey = JSON.stringify([text, font, accent, fontScale, format]);
  const [measured, setMeasured] = useState<{ key: string; boxes: Box[] }>({ key: '', boxes: [] });
  useLayoutEffect(() => {
    let alive = true;
    const update = () => {
      if (!alive) return;
      setMeasured({ key: measureKey, boxes: words.map((_, i) => { const b = measure.current[i]!.getBBox(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }) });
    };
    Promise.all(words.map(word => { const s = strandTextStyle(word, fontSize, font, accent); return document.fonts.load(`${s.fontStyle} ${s.fontWeight} ${s.fontSize}px ${s.fontFamily}`, word.text); })).then(update, update);
    return () => { alive = false; };
  }, [measureKey, words, fontSize, font, accent]);
  const ready = measured.key === measureKey;
  const boxes = measured.boxes;
  const instances = useMemo(() => {
    if (!ready) return [];
    const slots = layoutPhrase(unit * 2.65, boxes, unit, seed, 1.65);
    const period = Math.max(unit * 2.65, ...slots.map(s => s.end)) + unit * .08;
    return Array.from({ length: Math.ceil(spoolTiming(0, width, height).total / period) }, (_, copy) => slots.map(slot => ({ ...slot, copy,
      at: slot.at + copy * period, start: slot.start + copy * period, end: slot.end + copy * period }))).flat();
  }, [ready, boxes, unit, width, height, seed]);
  const paths = useRef<SVGGElement>(null), group = useRef<SVGGElement>(null), tip = useRef<SVGCircleElement>(null);
  const wordPaths = useRef<(SVGPathElement | null)[]>([]);
  const nodes = useRef<(SVGGElement | null)[]>([]), current = useRef(props); current.current = props;
  useEffect(() => {
    if (!ready) return;
    let raf = 0, last = 0, time = 0, revision = -1, reported = -1;
    const tick = (stamp: number) => {
      const c = current.current, dt = last ? Math.min(.05, (stamp - last) / 1000) : 0; last = stamp;
      if (revision !== c.seek.revision) { revision = c.seek.revision; time = c.seek.time; }
      else if (!c.paused && !document.hidden) time += dt * c.speed * c.rate;
      const frame = spoolFrame(time, width, height), { points, lengths, feed } = frame;
      const activeWords: typeof instances = [];
      instances.forEach((slot, i) => {
        const node = nodes.current[i]; if (!node) return;
        const visible = slot.end <= feed;
        node.setAttribute('visibility', visible ? 'visible' : 'hidden');
        if (!visible) return;
        if (slot.kind === 'text') {
          const half = boxes[slot.index].width / 2 + unit * .008;
          const start = slot.at - half, end = slot.at + half;
          const slice = [atDistance(points, lengths, start), ...points.filter((_, j) => lengths[j] > start && lengths[j] < end), atDistance(points, lengths, end)];
          wordPaths.current[i]?.setAttribute('d', joinedCord(slice));
          activeWords.push({ ...slot, start, end });
          return;
        }
        const at = atDistance(points, lengths, slot.at);
        const before = atDistance(points, lengths, slot.at - 4), after = atDistance(points, lengths, slot.at + 4);
        const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
        node.setAttribute('transform', `translate(${at.x.toFixed(3)} ${at.y.toFixed(3)}) rotate(${angle.toFixed(3)})`);
        node.dataset.material = slot.at.toFixed(3);
      });
      const segments = cordSegments(points, lengths, activeWords);
      Array.from(paths.current?.children ?? []).forEach((p, i) => p.setAttribute('d', segments[i] ? joinedCord(segments[i]) : ''));
      tip.current?.setAttribute('cx', String(points[0].x)); tip.current?.setAttribute('cy', String(points[0].y));
      group.current?.setAttribute('data-phase', frame.phase);
      group.current?.setAttribute('data-time', frame.time.toFixed(3));
      group.current?.setAttribute('data-feed', feed.toFixed(3));
      if (Math.floor(time * 10) !== reported) { reported = Math.floor(time * 10); c.onTime(time); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [ready, instances, boxes, width, height, unit]);

  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-symbol-canvas lc-spool-canvas" role="img" aria-label={zh ? '连续长串：送入、折叠与抽离' : 'Continuous strand: feed, fold and release'}>
    <defs><PrintDefinitions palette={palette} />{instances.map((slot, i) => slot.kind === 'text' && <path key={`${slot.copy}-${slot.index}`} id={`lc-spool-word-${slot.copy}-${slot.index}`} ref={n => { wordPaths.current[i] = n; }} />)}</defs><Paper width={width} height={height} palette={palette} />
    <g visibility="hidden" aria-hidden="true">{words.map((word, i) => <text key={i} ref={n => { measure.current[i] = n; }} style={strandTextStyle(word, fontSize, font, accent)}>{word.text}</text>)}</g>
    <g ref={group} opacity={ready ? 1 : 0} data-spool-flow="material-length">
      <g ref={paths} fill="none" stroke={palette.ink} strokeWidth="1.6" opacity=".48" strokeLinecap="round" strokeLinejoin="round">{Array.from({ length: instances.filter(s => s.kind === 'text').length + 1 }, (_, i) => <path key={i} />)}</g>
      {instances.map((slot, i) => {
        const piece = FORMS[(slot.index * 3 + seed) % FORMS.length], box = boxes[slot.index];
        return <g key={`${slot.copy}-${slot.kind}-${slot.index}`} ref={n => { nodes.current[i] = n; }} data-phrase-kind={slot.kind} visibility="hidden">
          {slot.kind === 'text' ? <text dy={-box.y - box.height / 2} textAnchor="middle" style={strandTextStyle(words[slot.index], fontSize, font, accent)} fill={palette.ink}><textPath href={`#lc-spool-word-${slot.copy}-${slot.index}`} startOffset="50%">{words[slot.index].text}</textPath></text>
            : <g transform={`translate(0 ${-centers[piece.shape] * slot.size / 75})`}><Glyph piece={{ ...piece, size: slot.size / 75 }} color={palette.compositionColors[(slot.index + Math.floor(slot.index / 4) + seed) % palette.compositionColors.length]} palette={palette} /></g>}
        </g>;
      })}
      <circle ref={tip} r={unit * .004} fill={palette.compositionColors[0]} />
    </g>
  </svg>;
}
