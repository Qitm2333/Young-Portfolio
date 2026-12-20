import React from 'react';
import type { Language } from '../../../src/types';
import { HomeStoryWidgets } from '../../../src/components/handwritten/HomeStoryWidgets';
import { HandDisplayText } from '../../../src/components/handwritten/HandDisplayText';
import { HANDWRITTEN_HOME_DATA } from '../../../src/data/handwrittenHome';
import { STUDY_CHARACTER_LABELS, STUDY_CHARACTER_POSES, STUDY_STANDALONE_ILLUSTRATIONS, STUDY_WIDGET_EXAMPLES } from '../../../src/data/youngVisualStudy';
import { toJsDelivr } from '../../../src/utils/cdn';
import './character-studies.css';

export function CharacterSheet({ language }: { language: Language }) {
  return <>
  <div className="study-standalone-sheet" aria-label={language === 'zh' ? '独立插画' : 'Standalone illustrations'}>
    {STUDY_STANDALONE_ILLUSTRATIONS.map(drawing => <figure key={drawing.id} data-study-illustration={drawing.id}>
      <img src={toJsDelivr(`illustration-studies/${drawing.id}.svg`)} alt={drawing.labels[language]} />
      <figcaption>{drawing.labels[language]}</figcaption>
    </figure>)}
  </div>
  <div className="study-character-sheet">
    {STUDY_CHARACTER_POSES.map(pose => <figure key={pose} data-study-pose={pose}>
      <div className="study-character-art"><img src={toJsDelivr(`illustration-studies/widget-${pose}.svg`)} alt={STUDY_CHARACTER_LABELS[pose][language]} /></div>
      <figcaption>{STUDY_CHARACTER_LABELS[pose][language]}</figcaption>
    </figure>)}
  </div>
  </>;
}

export function WidgetSheet({ language }: { language: Language }) {
  return <div className="study-widget-sheet">
    {STUDY_WIDGET_EXAMPLES.map(example => {
      const chapter = HANDWRITTEN_HOME_DATA[language].chapters.find(chapter => chapter.id === example.chapterId);
      if (!chapter?.widgets) return null;
      return <section className="study-widget-example" key={example.chapterId} aria-label={example.title[language]}>
        <h2><HandDisplayText text={example.title[language]} /></h2>
        {chapter.widgets.map((widget, index) => <HomeStoryWidgets key={index} widget={widget} language={language} title={example.title[language]} cast={example.cast} interactive={false} />)}
      </section>;
    })}
  </div>;
}
