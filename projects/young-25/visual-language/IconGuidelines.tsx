import React, { type CSSProperties } from 'react';
import { HandIcon } from '../../../src/components/handwritten/HandDrawnArt';
import { HANDWRITTEN_DESIGN as design } from '../../../src/data/handwrittenDesign';
import { ICON_UI_STUDY as study } from '../../../src/data/youngVisualStudy';
import type { Language } from '../../../src/types';

/** Static diagrams: the specimen must never acquire navigation or hover behavior. */
export function IconGuidelines({ language }: { language: Language }) {
  const copy = study.copy[language];
  const diagramStyle = {
    '--study-frame': `${design.icons.viewBox}px`,
    '--study-grid': `${design.icons.viewBox / 8}px`,
    '--study-touch-area': `${study.target.touchArea * 2}px`,
    '--study-touch-glyph': `${study.target.glyph * 2}px`,
  } as CSSProperties;

  return <section className="study-ui" style={diagramStyle} aria-labelledby="study-ui-title">
    <h2 id="study-ui-title">{copy.title}</h2>
    <div className="study-ui-scale">
      <h3>{copy.scaleTitle}</h3>
      <div className="study-ui-sizes">{design.icons.sizes.map(size => <figure key={size}>
        <div className="study-ui-size-art" style={{ '--study-glyph': `${size}px` } as CSSProperties}><HandIcon name="camera" /></div>
        <figcaption><strong>{size}px</strong><span>{study.scale[size][language]}</span><small>{Number((design.icons.stroke * size / design.icons.viewBox).toFixed(2))}px {copy.strokeLabel}</small></figcaption>
      </figure>)}</div>
      <p>{copy.scaleNote}</p>
    </div>
    <div className="study-ui-details">
      <div className="study-ui-rule">
        <div className="study-ui-diagram">
          <div className="study-ui-frame"><HandIcon name="camera" /></div>
          <span>{design.icons.viewBox} × {design.icons.viewBox} · {design.icons.stroke}u</span>
        </div>
        <div><h3>{copy.geometryTitle}</h3><p>{copy.geometryText}</p></div>
      </div>
      <div className="study-ui-rule">
        <div className="study-ui-diagram">
          <div className="study-ui-target"><HandIcon name="camera" /></div>
          <span>{study.target.glyph}px / {study.target.touchArea} × {study.target.touchArea}px</span>
        </div>
        <div><h3>{copy.targetTitle}</h3><p>{copy.targetText}</p><small>{copy.targetLabel}</small></div>
      </div>
    </div>
    <div className="study-ui-states">
      <h3>{copy.statesTitle}</h3>
      <div className="study-ui-state-grid">{study.states.map(state => <figure key={state}>
        <div className="study-ui-state-art"><span className={`study-ui-nav study-ui-nav-${state}`}><HandIcon name="work" /><span>{copy.navLabel}</span></span></div>
        <figcaption>{copy.stateLabels[state]}</figcaption>
      </figure>)}</div>
      <p>{copy.stateText}</p>
    </div>
  </section>;
}
