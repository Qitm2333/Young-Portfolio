import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PROJECTS } from '../../../constants';
import { PROJECT_DOODLE_IDS, WorkDoodle } from '../../../components/handwritten/HandProjectDoodle';
import { HandIcon } from '../../../components/handwritten/HandDrawnArt';
import { HandDisplayText } from '../../../components/handwritten/HandDisplayText';
import { HandDrawnMotion } from '../../../components/handwritten/HandDrawnMotion';
import { HandDrawnPanorama } from '../../../components/handwritten/HandDrawnPanorama';
import { HANDWRITTEN_DESIGN as design, HANDWRITTEN_VARIABLES } from '../../../src/data/handwrittenDesign';
import { ICON_UI_STUDY, STUDY_ICONS, STUDY_SCENES, VISUAL_STUDY_COPY } from '../../../src/data/youngVisualStudy';
import { IconGuidelines } from './IconGuidelines';
import { CharacterSheet, WidgetSheet } from './CharacterStudies';
import { MotionStudy } from './MotionStudy';
import '../../../src/styles/hand-drawn-base.css';
import './study.css';
import { useEmbedSize } from '../../../project-embeds/shared/useEmbedSize';
import { PROJECT_EMBEDS } from '../../../src/data/projectEmbeds';
import { PROJECT_RESOURCES, projectCaseUrl, YOUNG25_PROJECT_ID } from '../../../src/data/projectResources';

const params = new URLSearchParams(location.search);
const language = params.get('lang') === 'zh' ? 'zh' : 'en';
const panel = params.get('panel') || 'overview';
const copy = VISUAL_STUDY_COPY[language];
const standalone = window.parent === window;
const panels = Object.values(PROJECT_EMBEDS).filter(study => study.entry === PROJECT_RESOURCES['young-visual-language'].entry);
document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
document.documentElement.classList.toggle('standalone-study-page', standalone);

function Study() {
  const root = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEmbedSize(root);

  return <div ref={root} className={`design-study study-${panel}`} style={HANDWRITTEN_VARIABLES} data-host-theme={params.get('theme')}>
    {standalone && <header className="study-directory">
      <a className="study-case-back" href={projectCaseUrl(YOUNG25_PROJECT_ID)}>← Young 25</a>
      <nav aria-label={language === 'zh' ? '视觉实验分类' : 'Visual studies'}>{panels.map(study =>
        <a key={study.panel} href={`?${new URLSearchParams({ panel: study.panel, lang: language })}`} aria-current={panel === study.panel ? 'page' : undefined}>{study.title[language]}</a>
      )}</nav>
    </header>}
    {panel === 'overview' && <div className="study-poster">
      <div className="study-poster-copy"><div className="study-wordmark">Young 25</div><p className="study-poster-line">{copy.overview}</p></div>
      <HandDrawnMotion name="closer-look" className="study-poster-illustration" />
    </div>}
    {panel === 'typography' && <div className="study-type-sheet">
      <div className="study-type-row"><span className="study-label">{copy.typeLabels[0]}</span><p className="study-type-en">Hello, I'm Young.</p></div>
      <div className="study-type-row"><span className="study-label">{copy.typeLabels[1]}</span><p className="study-type-zh"><HandDisplayText text="对世界，保持好奇。" /></p></div>
      <div className="study-type-row study-type-body"><span className="study-label">{copy.typeLabels[2]}</span><p>{copy.lead}</p><p>{copy.body}</p></div>
      <div className="study-measure"><span>{design.heading.desktop} / {design.heading.mobile} px</span><span>{language === 'zh' ? '标题 / 桌面与手机' : 'Headings / desktop & mobile'}</span><span>{design.heading.lineHeight} {language === 'zh' ? '行高' : 'line height'}</span></div>
    </div>}
    {panel === 'palette' && <div className="study-palette-sheet">
      <div className="study-color-band">{Object.entries(design.colors).map(([name, value]) => <div key={name} style={{ background: value }} title={`${copy.paletteLabels[name]} ${value}`} />)}</div>
      <div className="study-color-key">{Object.entries(design.colors).map(([name, value]) => <div key={name}><span className="study-color-dot" style={{ background: value }} /><span>{copy.paletteLabels[name]}</span><code>{value.toUpperCase()}</code></div>)}</div>
      <p className="study-note">{copy.paletteNote}</p>
    </div>}
    {panel === 'icons' && <div className="study-icon-sheet">
      <div className="study-icon-grid">{STUDY_ICONS.map(icon => <div className="study-icon-cell" key={icon.name}><HandIcon name={icon.name} /><span>{icon.labels[language]}</span></div>)}</div>
      <IconGuidelines language={language} />
      <h2 className="study-projects-heading">{ICON_UI_STUDY.copy[language].projectsTitle}</h2>
      <div className="study-projects">{PROJECTS[language].filter(project => PROJECT_DOODLE_IDS.includes(project.id)).map(project => {
        return <figure className="study-project" key={project.id}><WorkDoodle project={project} showCover={false} interactive={false} /><figcaption>{project.title}</figcaption></figure>;
      })}</div>
      <p className="study-note">{design.icons.viewBox} × {design.icons.viewBox} · {design.icons.stroke} {language === 'zh' ? '单位线宽' : 'unit stroke'}<br />{copy.stroke}</p>
    </div>}
    {panel === 'illustrations' && <div className="study-scenes">{STUDY_SCENES.map(scene => <div className="study-scene-row" key={scene.page}><span className="study-label">{scene[language]}</span><HandDrawnPanorama page={scene.page} language={language} /></div>)}<p className="study-note">{copy.sceneNote}</p></div>}
    {panel === 'characters' && <CharacterSheet language={language} />}
    {panel === 'widgets' && <WidgetSheet language={language} />}
    {panel === 'motion' && <MotionStudy language={language} reduced={reduced} />}
  </div>;
}

createRoot(document.getElementById('study-root')!).render(<Study />);
