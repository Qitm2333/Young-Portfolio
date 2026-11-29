import React, { type CSSProperties } from 'react';
import { HANDWRITTEN_DESIGN } from '../../src/data/handwrittenDesign';
import '../../src/styles/hand-display-text.css';

const strokes: Readonly<Record<string, number>> = HANDWRITTEN_DESIGN.displayGlyphStrokeEm;

/** Isolate Chinese display glyphs so optical thinning leaves Latin lettering intact. */
export function HandDisplayText({ text }: { text: string }) {
  return <>{Array.from(text, (char, index) => {
    if (!/[\p{Script=Han}\u3000-\u303f\uff01-\uff60]/u.test(char)) return char;
    const stroke = strokes[char];
    const style = stroke === undefined ? undefined : {
      '--hand-cjk-trim': `${Math.abs(stroke)}em`,
      '--hand-cjk-stroke-color': stroke > 0 ? 'currentColor' : 'var(--hand-paper, #fff)',
    } as CSSProperties;
    return <span className="hand-cjk-display" style={style} key={index}>{char}</span>;
  })}</>;
}
