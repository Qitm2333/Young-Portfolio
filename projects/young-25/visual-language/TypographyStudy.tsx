import React from 'react';
import type { Language } from '../../../src/types';
import { HandDisplayText } from '../../../src/components/handwritten/HandDisplayText';
import { HANDWRITTEN_DESIGN as design } from '../../../src/data/handwrittenDesign';
import { projectResourceUrl } from '../../../src/data/projectResources';
import { VISUAL_STUDY_COPY } from '../../../src/data/youngVisualStudy';

/** Final specimens use the site's font stack and optical corrections, not a copied face. */
export function TypographyStudy({ language }: { language: Language }) {
  const copy = VISUAL_STUDY_COPY[language];
  const zh = language === 'zh';
  const baseline = -parseFloat(design.displayStrokeTrim);
  const corrections = Object.entries(design.displayGlyphStrokeEm);
  const standalone = window.parent === window;
  return <div className="study-type-sheet">
    <div className="study-type-row"><span className="study-label">{copy.typeLabels[0]}</span><p className="study-type-en">Hello, I'm Young.</p></div>
    <div className="study-type-row"><span className="study-label">{copy.typeLabels[1]}</span><p className="study-type-zh"><HandDisplayText text="对世界，保持好奇。" /></p></div>
    <div className="study-type-row study-type-body"><span className="study-label">{copy.typeLabels[2]}</span><p>{copy.lead}</p><p>{copy.body}</p></div>
    <div className="study-measure"><span>{design.heading.desktop} / {design.heading.mobile} px</span><span>{zh ? '标题 / 桌面与手机' : 'Headings / desktop & mobile'}</span><span>{design.heading.lineHeight} {zh ? '行高' : 'line height'}</span></div>
    <section className="study-type-calibration" aria-label={zh ? '最终字重校准' : 'Final optical corrections'}>
      <div className="study-type-calibration-heading"><span className="study-label">{zh ? '笔画的轻重，逐字看' : 'Balancing the ink, glyph by glyph'}</span>{standalone && <a href={projectResourceUrl('young-type-calibration', language)!} target="_blank" rel="noopener noreferrer">{zh ? '打开校准实验' : 'Open calibration lab'} ↗</a>}</div>
      <div className="study-type-glyphs">
        <div className="study-type-reference"><p><HandDisplayText text="你好" /></p><span>{baseline.toFixed(3)} em</span></div>
        <div className="study-type-corrections">{corrections.map(([char, stroke]) => <div key={char}><p><HandDisplayText text={char} /></p><span>{stroke.toFixed(3)}</span></div>)}</div>
      </div>
      <p className="study-note">{zh ? '保留原字形与字宽，只校准视觉笔画。完整滑块与语境试样保留在实验页面。' : 'Original outlines and spacing, with optical stroke corrections. The full sliders and contextual previews remain in the lab.'}</p>
    </section>
  </div>;
}
