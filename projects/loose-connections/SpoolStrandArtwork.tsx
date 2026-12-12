import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { FORMATS, FORMS, type Piece } from './score';
import { phraseWords, PhraseStrandArtwork } from './PhraseStrandArtwork';
import { atDistance, cordSegments, layoutPhrase } from './strands/phrase-layout';
import { joinedCord } from './strands/curves';
import type { SlackFeedSettings, SlackFeedState } from './strands/SlackFeedSimulation';
import { spoolPeriod, spoolFrame } from './strands/SpoolMotion';
import { strandTextStyle } from './strands/fonts';

type PhraseProps = React.ComponentProps<typeof PhraseStrandArtwork>;
export type StrandPrint = Pick<PhraseProps, 'seed' | 'text' | 'font' | 'accent' | 'fontScale'>;
export type PrintLayer = { draw: (state: SlackFeedState) => void };
type Props = StrandPrint & Pick<PhraseProps, 'format' | 'palette'> & {
  settings: SlackFeedSettings; frame: React.RefObject<SlackFeedState | null>;
};
type Box = { y: number; width: number; height: number };
const centers: Record<Piece['shape'], number> = { arch: 25, bean: 23, clover: 32.58, disc: 38, triangle: 34, star: 39, flower: 38, spark: 38, snowflake: 38 };

export const SpoolStrandArtwork = React.forwardRef<PrintLayer, Props>(function SpoolStrandArtwork(props, ref) {
  const { format, palette, seed, text, font, accent, fontScale, settings, frame } = props;
  const { width, height } = FORMATS[format], unit = Math.min(width, height);
  const fontSize = unit * .037 * fontScale;
  const words = useMemo(() => phraseWords(text).reverse(), [text]);
  const measure = useRef<(SVGTextElement | null)[]>([]);
  const measureKey = JSON.stringify([text, font, accent, fontScale, format]);
  const [measured, setMeasured] = useState<{ key: string; boxes: Box[] }>({ key: '', boxes: [] });
  useLayoutEffect(() => {
    let alive = true;
    const update = () => {
      if (!alive) return;
      setMeasured({ key: measureKey, boxes: words.map((_, i) => { const b = measure.current[i]!.getBBox(); return { y: b.y, width: b.width, height: b.height }; }) });
    };
    Promise.all(words.map(word => { const s = strandTextStyle(word, fontSize, font, accent); return document.fonts.load(`${s.fontStyle} ${s.fontWeight} ${s.fontSize}px ${s.fontFamily}`, word.text); })).then(update, update);
    return () => { alive = false; };
  }, [measureKey, words, fontSize, font, accent]);
  const ready = measured.key === measureKey;
  const period = spoolPeriod(height, settings.surplus);
  // Very long custom phrases must still fit inside a single print repeat.
  const required = measured.boxes.reduce((n, b) => n + b.width + unit * .152, unit * .1);
  const fit = Math.min(1, period / required);
  const boxes = useMemo(() => measured.boxes.map(b => ({ y: b.y * fit,
    width: b.width * fit, height: b.height * fit })), [measured, fit]);
  const instances = useMemo(() => {
    if (!ready) return [];
    // Keep a wider footprint than the printed shape so the cord shows between marks, as in Willow.
    const slots = layoutPhrase(period, boxes, unit * fit, seed, 1.06);
    return Array.from({ length: 1 + Math.ceil(1.4 * height / period) }, (_, copy) => copy).flatMap(copy => slots.map(slot => ({ ...slot, copy,
      size: slot.kind === 'symbol' ? slot.size * .49 : slot.size,
      at: slot.at + copy * period - height * .095 })));
  }, [ready, boxes, unit, height, seed, fit, period]);
  const paths = useRef<SVGGElement>(null);
  const wordPaths = useRef<(SVGPathElement | null)[]>([]);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const draw = React.useCallback((state: SlackFeedState) => {
    if (!ready) return;
    const { points, lengths, length, distanceAt } = spoolFrame(state);
    const activeWords: typeof instances = [];
    instances.forEach((slot, i) => {
      const node = nodes.current[i]; if (!node) return;
      const distance = distanceAt(slot.at);
      const visible = distance >= 0 && distance <= length;
      const visibility = visible ? 'visible' : 'hidden';
      if (node.getAttribute('visibility') !== visibility) node.setAttribute('visibility', visibility);
      if (!visible) return;
      if (slot.kind === 'text') {
        const half = boxes[slot.index].width / 2 + unit * fit * .009;
        const start = distance - half, end = distance + half;
        const slice = [atDistance(points, lengths, start), ...points.filter((_, j) => lengths[j] > start && lengths[j] < end), atDistance(points, lengths, end)];
        wordPaths.current[i]?.setAttribute('d', joinedCord(slice.reverse()));
        activeWords.push({ ...slot, start, end });
        return;
      }
      const at = atDistance(points, lengths, distance);
      const before = atDistance(points, lengths, distance - slot.size * .32), after = atDistance(points, lengths, distance + slot.size * .32);
      const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
      node.setAttribute('transform', `translate(${at.x.toFixed(3)} ${at.y.toFixed(3)}) rotate(${angle.toFixed(3)})`);
    });
    const segments = cordSegments(points, lengths, activeWords);
    Array.from(paths.current?.children ?? []).forEach((p, i) => p.setAttribute('d', segments[i] ? joinedCord(segments[i]) : ''));
  }, [ready, instances, boxes, unit, fit]);
  React.useImperativeHandle(ref, () => ({ draw }), [draw]);
  useLayoutEffect(() => { if (frame.current) draw(frame.current); }, [frame, draw]);

  return <>
    <defs>{instances.map((slot, i) => slot.kind === 'text' && <path key={`${slot.copy}-${slot.index}`} id={`lc-spool-word-${slot.copy}-${slot.index}`} ref={n => { wordPaths.current[i] = n; }} />)}</defs>
    <g visibility="hidden" aria-hidden="true">{words.map((word, i) => <text key={i} ref={n => { measure.current[i] = n; }} style={strandTextStyle(word, fontSize, font, accent)}>{word.text}</text>)}</g>
    <g opacity={ready ? 1 : 0}>
      <g ref={paths} fill="none" stroke={palette.ink} strokeWidth="1.65" opacity=".82" strokeLinecap="round" strokeLinejoin="round">{Array.from({ length: instances.filter(s => s.kind === 'text').length + 1 }, (_, i) => <path key={i} />)}</g>
      {instances.map((slot, i) => {
        const piece = FORMS[(slot.index * 5 + seed) % FORMS.length], box = boxes[slot.index];
        return <g key={`${slot.copy}-${slot.kind}-${slot.index}`} ref={n => { nodes.current[i] = n; }} data-phrase-kind={slot.kind} data-material={slot.at.toFixed(3)} visibility="hidden">
          {slot.kind === 'text' ? <text dy={-box.y - box.height / 2} textAnchor="middle" style={strandTextStyle(words[slot.index], fontSize * fit, font, accent)} fill={palette.ink}><textPath href={`#lc-spool-word-${slot.copy}-${slot.index}`} startOffset="50%">{words[slot.index].text}</textPath></text>
            : <g transform={`translate(0 ${-centers[piece.shape] * slot.size / 75})`}><Glyph piece={{ ...piece, size: slot.size / 75 }} color={palette.compositionColors[(slot.index + Math.floor(slot.index / 4) + seed) % palette.compositionColors.length]} palette={palette} /></g>}
        </g>;
      })}
    </g>
  </>;
});
