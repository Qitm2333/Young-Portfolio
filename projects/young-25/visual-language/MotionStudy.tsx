import React, { useState } from 'react';
import type { Language } from '../../../types';
import { HandDrawnMotion } from '../../../components/handwritten/HandDrawnMotion';
import { HandDrawnPanorama } from '../../../components/handwritten/HandDrawnPanorama';
import { HANDWRITTEN_DESIGN } from '../../../src/data/handwrittenDesign';
import { STUDY_INTERACTIONS, VISUAL_STUDY_COPY } from '../../../src/data/youngVisualStudy';

/** Real scene components: case-study playback stays in sync with the website. */
export function MotionStudy({ language, reduced }: { language: Language; reduced: boolean }) {
  const [paused, setPaused] = useState(false);
  const copy = VISUAL_STUDY_COPY[language];
  const motion = HANDWRITTEN_DESIGN.motion;
  return <div className="study-motion-sheet">
    <section className="study-interactions" aria-label={copy.interactionTitle}>
      <header><h2>{copy.interactionTitle}</h2><p>{reduced ? copy.static : copy.interactionHint}</p></header>
      <ol className="study-interaction-stages">
        {copy.interactionStages.map((stage, index) => <li key={stage}><span>{stage}</span>{index === 1 && <span>{motion.performanceDuration / 1000}s</span>}</li>)}
      </ol>
      <div className="study-interaction-scenes">
        {STUDY_INTERACTIONS.map(scene => <figure className="study-interaction-scene" key={scene.page} data-study-interaction={scene.page}>
          <figcaption><h3>{scene.label}</h3><p>{scene.action[language]}</p></figcaption>
          <HandDrawnPanorama page={scene.page} language={language} />
        </figure>)}
      </div>
    </section>
    <section className="study-motion-idle" data-paused={paused} aria-label={copy.idleTitle}>
      <h2>{copy.idleTitle}</h2>
      <div className="study-motion-grid">{(['camera', 'tea', 'person', 'envelope'] as const).map((name, index) => <div key={name}><HandDrawnMotion name={name} /><span>{copy.motionNames[index]}</span></div>)}</div>
      <div className="study-motion-character"><HandDrawnMotion name="closer-look" /><span>{copy.motionNote}</span></div>
      <div className="study-motion-control"><button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused} disabled={reduced}>{paused ? copy.play : copy.pause}</button><span>{reduced ? copy.static : `${motion.frames} ${language === 'zh' ? '幅轮廓' : 'held drawings'} / ${motion.iconFrameDuration} ms`}</span></div>
    </section>
  </div>;
}
