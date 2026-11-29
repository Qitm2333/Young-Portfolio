import React, { useRef, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { PROJECT_STUDY_PANELS, type ProjectStudyPanelId, type StudyIcon } from '../../src/data/projectStudyPanels';
import { useEmbedSize } from '../shared/useEmbedSize';
import './study.css';

const requested = new URLSearchParams(location.search).get('panel') || 'quality-flow';
const panelId: ProjectStudyPanelId = Object.hasOwn(PROJECT_STUDY_PANELS, requested) ? requested as ProjectStudyPanelId : 'quality-flow';
const panel = PROJECT_STUDY_PANELS[panelId];

/** Static mechanism sketches; labels and claims belong to projectStudyPanels. */
function Sketch({ icon }: { icon: StudyIcon }) {
  const drawings: Record<StudyIcon, React.ReactNode> = {
    images: <><rect x="27" y="17" width="95" height="70" rx="4" /><path d="M38 92h91V28" /><circle className="study-accent" cx="96" cy="37" r="8" /><path d="m35 75 24-27 19 18 12-11 24 23" /></>,
    collection: <><path d="M23 35V22a4 4 0 0 1 4-4h39l12 13h49a4 4 0 0 1 4 4v53a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4V35Z" /><path d="M23 40h108" /><path className="study-accent" d="M43 59h67M43 73h43" /></>,
    conversation: <><path d="M28 18h91a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H62L39 91V72H28a5 5 0 0 1-5-5V23a5 5 0 0 1 5-5Z" /><path d="M91 83h27l16 13V46" /><path className="study-accent" d="M46 40h55M46 54h35" /></>,
    report: <><path d="M39 13h56l22 22v61H39Z M95 13v22h22" /><path d="M53 78h48" /><path className="study-accent" d="M56 65V55m18 10V43m18 22V50" strokeWidth="7" /></>,
    play: <><rect x="23" y="17" width="110" height="77" rx="5" /><path d="M23 32h110" /><path className="study-accent" d="m65 46 25 17-25 17Z" /><path d="M32 25h2m7 0h2" /></>,
    cards: <><rect x="35" y="15" width="62" height="77" rx="5" transform="rotate(-13 66 54)" /><rect x="62" y="22" width="62" height="77" rx="5" fill="white" transform="rotate(13 93 60)" /><path className="study-accent" d="m93 42 5 12 13 4-12 6-4 13-6-12-13-4 12-6Z" /></>,
    crop: <><path d="M26 35V18h19m63 0h19v17m0 42v17h-19m-63 0H26V77" /><rect x="46" y="35" width="62" height="43" rx="1" /><path className="study-accent" d="M77 46v21M66 57h22" /></>,
    histogram: <><path d="M27 17v75h105" /><path d="M43 80V61m18 19V40m18 40V29m18 51V48m18 32V64" strokeWidth="8" /><path className="study-accent" d="M36 45c22-1 28-28 49-25 16 2 24 17 41 19" /></>,
    compare: <><path d="M27 26h101M27 55h101M27 84h101" stroke="#ddd" /><path d="M27 26h66M27 84h47" strokeWidth="8" /><path className="study-accent" d="M27 55h91" strokeWidth="8" /><circle cx="134" cy="55" r="3" className="study-accent study-dot" /></>,
    check: <><circle cx="77" cy="54" r="36" /><path className="study-accent" d="m58 54 13 14 27-30" strokeWidth="4" /><path d="M29 27 22 17m105 11 8-10M30 84l-9 8m106-8 9 8" /></>,
    code: <><path d="m54 29-26 26 26 26m49-52 26 26-26 26" /><path className="study-accent" d="M87 17 68 93" /></>,
    curve: <><path d="M24 14v80h111" stroke="#ccc" /><path className="study-accent" d="M27 91c55 0 21-72 106-72" strokeWidth="3" /><path d="m27 91 37-2m69-70H96" stroke="#999" /><circle cx="64" cy="89" r="4" fill="white" /><circle cx="96" cy="19" r="4" fill="white" /><circle cx="27" cy="91" r="4" className="study-accent study-dot" /><circle cx="133" cy="19" r="4" className="study-accent study-dot" /></>,
    save: <><path d="M31 16h78l18 19v61H31Z" /><path d="M49 16v29h51V16M49 96V64h60v32" /><path className="study-accent" d="M88 25v11M62 76h34" /></>,
    pixels: <>{Array.from({ length: 20 }, (_, i) => <rect key={i} x={30 + i % 5 * 20} y={18 + Math.floor(i / 5) * 20} width="14" height="14" className={i % 3 === 0 ? 'study-accent study-dot' : ''} />)}</>,
    device: <><circle cx="77" cy="55" r="40" /><circle cx="77" cy="55" r="32" /><path className="study-accent" d="m61 54 11 12 22-23" strokeWidth="3" /><path d="M77 3V0m0 110v-4M25 55h-9m122 0h-9" /></>,
  };
  return <svg className="study-sketch" viewBox="0 0 156 110" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{drawings[icon]}</svg>;
}

function Study() {
  const root = useRef<HTMLDivElement>(null);
  useEmbedSize(root);
  return <main ref={root} className="project-study" style={{ '--study-accent': panel.accent } as CSSProperties}>
    <h1>{panel.title}</h1>
    <ol className="study-flow" style={{ '--study-stages': panel.stages.length } as CSSProperties}>
      {panel.stages.map((stage) => <li key={stage.title}>
        <Sketch icon={stage.icon} />
        <div className="study-stage-copy"><h2>{stage.title}</h2><p>{stage.detail}</p></div>
      </li>)}
    </ol>
  </main>;
}

createRoot(document.getElementById('study-root')!).render(<Study />);
