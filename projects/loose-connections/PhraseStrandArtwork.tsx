import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './Glyph';
import { Paper, PrintDefinitions } from './Print';
import { FORMATS, FORMS, type Piece } from './score';
import type { ArtworkProps } from './TouchArtwork';
import type { PhysicsSettings } from './hanging/physics';
import { atDistance, cordSegments, layoutPhrase, pathLengths, type TextMetrics } from './strands/phrase-layout';
import { joinedCord, phraseCurve } from './strands/curves';
import { strandTextStyle, type StrandFont, type StrandAccent } from './strands/fonts';
import { PhraseRope } from './strands/PhraseRope';
import type { StrandMode, SymbolStudy } from './strands/studies';

type Word = { text: string; script: boolean };
type Box = TextMetrics & { x: number; y: number };
export function phraseWords(text: string): Word[] {
  const words = /[\u3400-\u9fff]/u.test(text)
    ? text.split(/[，。！？、；,;!?\s]+/u).filter(Boolean).flatMap(run => run.match(/.{1,6}/gu) ?? [])
    : text.trim().split(/\s+/u).filter(Boolean);
  return words.map((text, index) => ({ text, script: !/[\u3400-\u9fff]/u.test(text) && index % 3 === 2 }));
}
const centers: Record<Piece['shape'], number> = { arch: 25, bean: 23, clover: 32.58, disc: 38, triangle: 34, star: 39, flower: 38, spark: 38, snowflake: 38 };
type Props = ArtworkProps & {
  transparent?: boolean;
  text: string; study: SymbolStudy; mode: StrandMode; font: StrandFont; accent: StrandAccent;
  fontScale: number; rate: number; physics: PhysicsSettings; wind: number;
  seek: { time: number; revision: number }; onTime: (time: number) => void;
};

export function PhraseStrandArtwork(props: Props) {
  const { format, palette, seed, text, svgRef, zh, study, mode, font, accent, fontScale } = props;
  const { width, height } = FORMATS[format], unit = Math.min(width, height);
  const fontSize = unit * .060 * fontScale;
  const words = useMemo(() => phraseWords(text), [text]);
  const measure = useRef<(SVGTextElement | null)[]>([]);
  const [measured, setMeasured] = useState<{ key: string; boxes: Box[] }>({ key: '', boxes: [] });
  const measureKey = JSON.stringify([text, format, font, accent, fontScale]);
  const textStyle = (word: Word) => strandTextStyle(word, fontSize, font, accent);
  useLayoutEffect(() => {
    let alive = true;
    const update = () => {
      if (!alive) return;
      const boxes = words.map((_, i) => { const b = measure.current[i]!.getBBox(); return { x: b.x, y: b.y, width: b.width, height: b.height }; });
      setMeasured({ key: measureKey, boxes });
    };
    Promise.all(words.map(word => {
      const style = strandTextStyle(word, fontSize, font, accent);
      return document.fonts.load(`${style.fontStyle} ${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`, word.text);
    })).then(update, update);
    return () => { alive = false; };
  }, [measureKey, words, fontSize, font, accent]);
  const ready = measured.key === measureKey;
  const boxes = useMemo(() => ready ? measured.boxes : words.map(word => ({ x: 0, y: -fontSize * .4, width: word.text.length * fontSize * .55, height: fontSize * .8 })), [ready, measured, words, fontSize]);
  const base = useMemo(() => phraseCurve(format, width, height), [format, width, height]);
  const baseLengths = useMemo(() => pathLengths(base), [base]);
  // Long phrases extend the repeat period and travel past the viewer. No shrinking.
  const slots = useMemo(() => layoutPhrase(baseLengths.at(-1)!, boxes, unit, seed), [baseLengths, boxes, unit, seed]);
  const period = Math.max(baseLengths.at(-1)!, ...slots.map(slot => slot.end)) + unit * .055;
  const physical = study === 'phrase' && mode === 'turbulence';
  const copies = physical ? [0] : Array.from({ length: Math.ceil(baseLengths.at(-1)! / period) + 3 }, (_, i) => i - 1);
  const instances = copies.flatMap(copy => slots.map(slot => ({ ...slot, copy })));
  const group = useRef<SVGGElement | null>(null), pathGroup = useRef<SVGGElement | null>(null);
  const nodes = useRef<(SVGGElement | null)[]>([]), clock = useRef(0), current = useRef(props); current.current = props;
  const wordPaths = useRef<(SVGPathElement | null)[]>([]);
  const pendingSeek = useRef(props.seek);
  useEffect(() => { pendingSeek.current = props.seek; }, [props.seek]);
  useEffect(() => {
    if (!ready) return;
    let raf = 0, last = 0, reported = -1, seekRevision = -1;
    clock.current = 0;
    const rope = physical ? new PhraseRope(unit, period, slots, boxes, base, width, height) : undefined;
    if (rope) rope.warmup(current.current.physics, current.current.wind, current.current.motion);
    const tick = (stamp: number) => {
      const c = current.current, dt = last ? Math.min(.04, (stamp - last) / 1000) : 0; last = stamp;
      if (seekRevision !== pendingSeek.current.revision) {
        seekRevision = pendingSeek.current.revision;
        clock.current = pendingSeek.current.time;
      } else if (!c.paused && !document.hidden) {
        clock.current += dt * c.speed * c.rate;
        rope?.step(dt * c.speed, c.physics, c.wind, c.motion);
      }
      const t = clock.current;
      let points = base, lengths = baseLengths, end = lengths.at(-1)!, offset = t * unit * .050 % period;
      if (rope) {
        points = rope.points(width, height); lengths = rope.distances; end = period; offset = 0;
      }
      const located = instances.map(slot => ({ ...slot, at: slot.at + slot.copy * period + offset, start: slot.start + slot.copy * period + offset, end: slot.end + slot.copy * period + offset }));
      const activeWords: typeof located = [];
      located.forEach((slot, i) => {
        const node = nodes.current[i]; if (!node) return;
        const visible = slot.start >= 0 && slot.end <= end;
        node.setAttribute('visibility', visible ? 'visible' : 'hidden');
        if (!visible) return;
        if (slot.kind === 'text') {
          // Typography follows this very same centerline. It does not force the
          // cord out to separately clamped, rigid screen-space word edges.
          const slice = [atDistance(points, lengths, slot.start), ...points.filter((_, j) => lengths[j] > slot.start && lengths[j] < slot.end), atDistance(points, lengths, slot.end)];
          wordPaths.current[i]?.setAttribute('d', joinedCord(slice));
          node.removeAttribute('transform');
          const half = boxes[slot.index].width / 2 + unit * .006;
          activeWords.push({ ...slot, start: slot.at - half, end: slot.at + half });
          return;
        }
        const half = 3;
        const before = atDistance(points, lengths, slot.at - half), after = atDistance(points, lengths, slot.at + half);
        const at = atDistance(points, lengths, slot.at);
        const distance = Math.hypot(after.x - before.x, after.y - before.y) || 1, dx = (after.x - before.x) / distance, dy = (after.y - before.y) / distance;
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        node.setAttribute('transform', `translate(${at.x.toFixed(3)} ${at.y.toFixed(3)}) rotate(${angle.toFixed(3)})`);
      });
      activeWords.sort((a, b) => a.at - b.at);
      // Material coordinates prevent lettering from sliding on the moving rope.
      const clippedPoints = [...points.filter((_, i) => lengths[i] < end), atDistance(points, lengths, end)];
      const clippedLengths = [...lengths.filter(d => d < end), end];
      const segments = cordSegments(clippedPoints, clippedLengths, activeWords);
      Array.from(pathGroup.current?.children ?? []).forEach((node, i) => node.setAttribute('d', segments[i] ? joinedCord(segments[i]) : ''));
      group.current?.setAttribute('data-time', t.toFixed(3));
      group.current?.setAttribute('data-physics', rope ? 'willow-xpbd' : 'none');
      if (Math.floor(t * 8) !== reported) { reported = Math.floor(t * 8); c.onTime(t); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [ready, base, baseLengths, slots, boxes, period, physical, study, width, height, unit]);
  return <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} className="lc-canvas lc-symbol-canvas lc-phrase-canvas" aria-label={zh ? '图形短句：' + text : 'Symbol phrase: ' + text}>
    <defs><PrintDefinitions palette={palette} />{instances.map((slot, i) => slot.kind === 'text' && <path key={`${slot.copy}-${slot.index}`} id={`lc-strand-word-${slot.copy}-${slot.index}`} ref={n => { wordPaths.current[i] = n; }} />)}</defs>{!props.transparent && <Paper width={width} height={height} palette={palette} />}
    <g visibility="hidden" aria-hidden="true">{words.map((word, i) => <text key={i} ref={n => { measure.current[i] = n; }} style={textStyle(word)}>{word.text}</text>)}</g>
    <g ref={group} opacity={ready ? 1 : 0} data-phrase-ready={ready}>
      <g ref={pathGroup} fill="none" stroke={palette.ink} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" opacity=".38">{Array.from({ length: words.length * copies.length + 1 }, (_, i) => <path key={i} />)}</g>
      {instances.map((slot, i) => {
        const word = words[slot.index], piece = FORMS[(slot.index * 3 + seed) % FORMS.length];
        return <g key={`${slot.copy}-${slot.kind}-${slot.index}`} ref={n => { nodes.current[i] = n; }} data-phrase-kind={slot.kind} data-slot-start={slot.start} data-slot-end={slot.end}>
          {slot.kind === 'text' ? <text style={textStyle(word)} fill={palette.ink} dy={-boxes[slot.index].y - boxes[slot.index].height / 2} textAnchor="middle"><textPath href={`#lc-strand-word-${slot.copy}-${slot.index}`} startOffset="50%">{word.text}</textPath></text>
            : <g transform={`translate(0 ${-centers[piece.shape] * slot.size / 75})`}><Glyph piece={{ ...piece, size: slot.size / 75 }} color={palette.compositionColors[(slot.index + Math.floor(slot.index / 4) + seed) % palette.compositionColors.length]} palette={palette} /></g>}
        </g>;
      })}
    </g>
  </svg>;
}
