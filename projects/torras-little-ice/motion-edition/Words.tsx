import { useMemo, useRef } from 'react';
import { parsePassage, makeSequence } from '../inline-notes/content';
import { makeInlineMotion } from '../inline-notes/motion';
import { useArtClock } from '../inline-notes/useArtClock';

const COPY = 'A little coffee,\na little daydream,\nand room for\nsomething magical.';

/** The edition uses the same paths, spring and fixed-size emoji as the study. */
export function Words({ paused, reduced, seek }: { paused: boolean; reduced: boolean; seek: number }) {
  const nodes = useRef(new Map<number, HTMLButtonElement>());
  const host = useRef<HTMLElement>(null);
  const motion = useMemo(() => makeInlineMotion(66), []);
  const words = useMemo(() => parsePassage(COPY), []);
  const lines = useMemo(() => {
    const rows: (typeof words)[] = [[]];
    for (const word of words) {
      if (word.breakBefore && rows.at(-1)!.length) rows.push([]);
      rows.at(-1)!.push(word);
    }
    return rows;
  }, [words]);
  const sequence = useMemo(() => makeSequence(words.filter(word => word.emoji).map(word => word.id), 21), [words]);
  const rest = motion.frame(-1, 0);
  const paint = (time: number) => {
    const local = time % sequence.period;
    for (const cue of sequence.cues) {
      const age = local >= cue.start ? local - cue.start : time >= sequence.period ? local - cue.start + sequence.period : -1;
      const frame = motion.frame(reduced ? 900 : age, cue.hold, reduced);
      const node = nodes.current.get(cue.id);
      if (!node) continue;
      node.style.width = `${frame.width}px`;
      node.dataset.active = String(frame.active);
      node.querySelectorAll('path').forEach(path => path.setAttribute('d', frame.path));
      node.querySelector<HTMLElement>('.symbol-emoji')!.style.opacity = String(frame.reveal);
    }
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });
  return <section ref={host} className="edition-words" aria-label={COPY}>
    <div className="edition-passage">{lines.map((line, index) => <div className="edition-passage-line" key={index}>
      {line.map(word => <span className="word" key={word.id}>
        <span className={`word-text${word.italic ? ' is-italic' : ''}${word.emoji ? ' word-focus' : ''}`}>{word.text}</span>
        {word.emoji && <button className="inline-symbol" ref={node => { if (node) nodes.current.set(word.id, node); else nodes.current.delete(word.id); }}
          tabIndex={-1} aria-hidden="true" style={{ width: rest.width, height: motion.height }}>
          <svg className="symbol-contour" width="100%" height="100%"><g className="symbol-centre"><g transform={`scale(${motion.scale})`}
            fill="none" stroke="currentColor" strokeWidth={1.55 / motion.scale} strokeLinecap="round" strokeLinejoin="round">
            <path d={rest.path} /><path d={rest.path} transform="rotate(180)" />
          </g></g></svg>
          <span className="symbol-emoji" style={{ fontSize: motion.emojiSize }}>{word.emoji}</span>
        </button>}
      </span>)}
    </div>)}</div>
  </section>;
}
