import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PROJECTS } from '../../constants';
import { PROJECT_DOODLE_IDS, WorkDoodle } from '../../components/handwritten/HandProjectDoodle';
import { HandIcon } from '../../components/handwritten/HandDrawnArt';
import { HandDrawnMotion } from '../../components/handwritten/HandDrawnMotion';
import { HandDrawnPanorama } from '../../components/handwritten/HandDrawnPanorama';
import { HANDWRITTEN_DESIGN as design, HANDWRITTEN_VARIABLES } from '../../src/data/handwrittenDesign';
import { ICON_UI_STUDY, STUDY_ICONS, STUDY_SCENES, VISUAL_STUDY_COPY } from '../../src/data/youngVisualStudy';
import { IconGuidelines } from './IconGuidelines';
import '../../src/styles/hand-drawn-base.css';
import './study.css';

const params = new URLSearchParams(location.search);
const language = params.get('lang') === 'zh' ? 'zh' : 'en';
const panel = params.get('panel') || 'overview';
const copy = VISUAL_STUDY_COPY[language];
document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';

function Study() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let task = 0;
    const measure = () => {
      cancelAnimationFrame(task);
      task = requestAnimationFrame(() => {
        if (window.parent !== window) window.parent.postMessage({
          type: 'young:embed-size', embedId: params.get('embedId'), height: Math.ceil(element.getBoundingClientRect().height),
        }, window.location.origin);
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const request = (event: MessageEvent) => {
      if (event.source === window.parent && event.origin === location.origin && event.data?.type === 'young:embed-measure') measure();
    };
    window.addEventListener('message', request);
    void document.fonts.ready.then(measure);
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(task); window.removeEventListener('message', request); };
  }, []);

  return <div ref={root} className={`design-study study-${panel}`} style={HANDWRITTEN_VARIABLES} data-paused={paused} data-host-theme={params.get('theme')}>
    {panel === 'overview' && <div className="study-poster">
      <div className="study-poster-copy"><div className="study-wordmark">Young 25</div><p className="study-poster-line">{copy.overview}</p></div>
      <HandDrawnMotion name="closer-look" className="study-poster-illustration" />
    </div>}
    {panel === 'typography' && <div className="study-type-sheet">
      <div className="study-type-row"><span className="study-label">{copy.typeLabels[0]}</span><p className="study-type-en">Hello, I'm Young.</p></div>
      <div className="study-type-row"><span className="study-label">{copy.typeLabels[1]}</span><p className="study-type-zh">对世界，保持好奇。</p></div>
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
    {panel === 'illustrations' && <div className="study-scenes">{STUDY_SCENES.map(scene => <div className="study-scene-row" key={scene.page}><span className="study-label">{scene[language]}</span><HandDrawnPanorama page={scene.page} /></div>)}<p className="study-note">{copy.sceneNote}</p></div>}
    {panel === 'motion' && <div className="study-motion-sheet">
      <div className="study-motion-grid">{(['camera', 'tea', 'person', 'envelope'] as const).map((name, index) => <div key={name}><HandDrawnMotion name={name} /><span>{copy.motionNames[index]}</span></div>)}</div>
      <div className="study-motion-character"><HandDrawnMotion name="closer-look" /><span>{copy.motionNote}</span></div>
      <div className="study-motion-control"><button type="button" onClick={() => setPaused(value => !value)} aria-pressed={paused} disabled={reduced}>{paused ? copy.play : copy.pause}</button><span>{reduced ? copy.static : `${design.motion.frames} ${language === 'zh' ? '幅轮廓' : 'held drawings'} / ${design.motion.iconFrameDuration} ms`}</span></div>
    </div>}
  </div>;
}

createRoot(document.getElementById('study-root')!).render(<Study />);
