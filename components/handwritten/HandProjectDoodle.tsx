import React from 'react';
import '../../src/styles/hand-project-doodle.css';
import type { Project } from '../../types';
import { projectHasTag } from '../../src/data/projectTags';
import { HandIcon, type HandIconName } from './HandDrawnArt';
import { toJsDelivr } from '../../src/utils/cdn';

const PROJECT_DOODLES: Record<string, React.ReactNode> = {
    'torras-big-eye': <><path d="M28 60 C25 49 25 36 29 23 C33 12 52 10 62 18 C70 25 71 43 69 60 C57 65 40 65 28 60Z"/><path d="M30 30 C28 14 65 12 67 29 C69 48 30 48 30 30Z"/><ellipse cx="42" cy="30" rx="5" ry="7"/><ellipse cx="55" cy="30" rx="5" ry="7"/><path d="M43 55 Q48 54 54 55" stroke="#89b541"/><path d="M18 24 Q14 20 16 16 M76 24 Q82 23 83 19"/></>,
    'torras-little-ice': <><path d="M24 23 Q23 17 30 16 L67 18 Q75 19 75 27 L72 58 Q71 64 64 64 L27 61 Q21 60 21 53Z M25 24 Q24 21 30 21 L64 23 Q69 23 69 29 L66 54 Q66 59 60 59 L30 56 Q26 56 26 51Z"/><path d="M40 30 Q47 29 54 31 M40 40 Q49 39 57 41 M42 46 Q48 45 54 47"/><path d="M78 13 Q79 9 82 10 M16 39 Q11 36 12 31" stroke="#89b541"/></>,
    'ranvoo-bubble': <><path d="M44 37 Q42 49 43 64 Q46 70 53 67 Q56 64 55 55 L52 37 M46 22 L47 29 M48 22 Q41 22 42 15 Q44 8 50 9 Q55 11 53 18 Q52 22 48 22Z M43 14 L52 16 M43 18 L51 20"/><circle cx="49" cy="34" r="10"/><path d="M44 32 Q45 30 47 32 M51 32 Q53 30 54 32 M46 37 Q49 39 52 36 M47 57 L51 57"/><circle cx="68" cy="25" r="4" stroke="#89b541"/><circle cx="28" cy="43" r="3"/><path d="M67 42 Q70 47 75 44"/></>,
    'motion-workbench': <><path d="M18 20 L78 20 L78 57 L18 57Z M18 29 L78 29 M26 24 L27 24 M33 24 L34 24 M29 48 C38 48 38 35 48 35 C58 35 58 48 68 39 M39 57 L39 66 M57 57 L57 66 M31 66 L65 66"/><circle cx="48" cy="35" r="3" fill="#89b541"/><path d="M25 37 L25 45 M72 32 L72 50"/></>,
    'op-embedded-studio': <><path d="M17 22 L42 22 L42 49 L17 49Z M23 29 L35 29 M23 35 L33 35 M29 49 L29 60 L57 60 L57 46"/><circle cx="65" cy="32" r="18"/><circle cx="65" cy="32" r="13"/><path d="M59 31 L64 36 L72 26 M65 14 L65 8 M65 50 L65 57"/><path d="M23 41 L32 41" stroke="#89b541"/></>,
    v1: <><path d="M17 27 L42 19 L53 25 L78 20 L79 50 L56 56 L43 50 L18 57Z"/><path d="M17 27 L43 34 L53 25 M43 34 L43 50 M53 25 L56 56 M25 23 L31 29 M34 21 L40 27"/><path d="M59 32 L59 43 L69 37Z" fill="#89b541" stroke="#89b541"/></>,
    v2: <><circle cx="48" cy="38" r="22"/><circle cx="48" cy="38" r="11"/><path d="M48 16 C58 20 68 30 70 40 M26 45 C30 56 39 61 48 60"/><circle cx="48" cy="38" r="3" fill="#89b541"/><path d="M18 16 L22 12 M76 58 L80 54"/></>,
    v3: <><circle cx="48" cy="37" r="23"/><path d="M30 39 C39 33 45 42 53 36 C59 31 64 33 68 30 M35 49 C42 43 49 52 61 45"/><path d="M48 14 C44 7 49 5 52 11 M75 27 L82 25 M18 48 L12 51"/><path d="M48 59 L48 68 M39 68 L57 68"/></>,
    v4: <><path d="M15 48 L20 39 L33 35 L41 24 L64 26 L72 37 L81 40 L83 49 L78 54 L20 54Z"/><circle cx="31" cy="53" r="7"/><circle cx="69" cy="53" r="7"/><path d="M38 36 L45 28 L61 29 L68 38Z"/><path d="M18 31 L22 27 M77 27 L81 31" stroke="#89b541"/></>,
    v5: <><path d="M27 30 L25 18 L37 24 C44 20 52 20 59 24 L71 18 L68 32 C75 42 67 56 51 57 C35 59 23 47 27 30Z"/><path d="M38 39 L39 40 M56 39 L57 40 M44 47 C48 50 52 50 56 47"/><path d="M20 63 C29 58 34 61 38 66 M62 65 C68 59 75 59 80 63"/><path d="M48 15 L48 9" stroke="#89b541"/></>,
    v6: <><path d="M15 58 L34 27 L46 45 L58 20 L82 58Z"/><path d="M27 58 C32 51 37 51 42 58 M52 58 C58 49 65 50 71 58"/><circle cx="70" cy="19" r="7"/><path d="M16 65 L81 65"/><path d="M33 30 L37 32 M57 25 L62 29" stroke="#89b541"/></>,
    v7: <><path d="M45 16 C39 23 42 30 48 37 C54 44 56 49 51 57 C47 64 37 63 34 57 C30 50 37 45 40 39 C44 32 34 26 38 19Z"/><path d="M54 18 C60 25 58 31 54 36 M29 31 L21 28 M61 49 L70 53"/><circle cx="48" cy="38" r="3" fill="#89b541"/></>,
    v8: <><path d="M48 17 L70 29 L48 41 L26 29Z M26 29 L26 53 L48 66 L48 41 M70 29 L70 53 L48 66"/><path d="M38 28 C39 23 49 23 51 28 C53 33 45 35 43 39 C41 42 45 45 49 44"/><circle cx="50" cy="50" r="2" fill="#89b541"/></>,
    ux1: <><rect x="19" y="18" width="54" height="43" rx="3"/><path d="M19 28 L73 28 M28 23 L29 23 M35 23 L36 23 M29 38 L42 38 L42 51 L29 51Z M49 39 L64 39 M49 46 L61 46 M49 53 L59 53"/><path d="M33 44 L37 48 L45 39" stroke="#89b541"/></>,
    ux2: <><circle cx="49" cy="23" r="6"/><path d="M48 30 C40 33 39 43 43 48 L35 57 M47 37 L59 43 L69 40 M43 48 L51 57 L47 68 M51 57 L63 61 L68 68"/><path d="M19 28 C22 18 28 15 35 18 M75 17 L77 12 M79 21 L84 21" stroke="#89b541"/><path d="M24 65 L70 65"/></>,
    dev1: <><rect x="24" y="14" width="48" height="51" rx="4"/><path d="M35 29 L40 34 L48 25 M53 30 L63 30 M35 46 L40 51 L48 42 M53 47 L63 47"/><path d="M42 14 L42 10 L55 10 L55 14"/><path d="M76 24 L81 20 M78 33 L84 33" stroke="#89b541"/></>,
    dev2: <><path d="M48 16 C38 16 36 25 38 38 C39 49 58 50 59 38 C60 26 57 16 48 16Z"/><path d="M31 33 L31 40 C31 62 64 62 65 40 L65 33 M48 57 L48 68 M37 68 L59 68"/><path d="M28 27 C25 31 25 40 28 44 M68 27 C71 31 71 40 68 44" stroke="#89b541"/></>,
    p5: <><path d="M17 63 L17 44 L27 44 L27 34 L40 34 L40 46 L50 46 L50 28 L62 28 L62 39 L77 39 L77 63Z"/><path d="M23 50 L23 54 M34 42 L34 47 M55 35 L55 39 M69 46 L69 51 M13 63 L82 63"/><path d="M30 21 C35 16 40 16 45 20 M62 15 L65 11" stroke="#89b541"/></>,
    p6: <><path d="M17 62 C27 55 31 51 29 45 C27 38 21 35 26 27 C30 20 42 19 44 12 M49 64 C48 55 55 51 59 45 C64 37 55 30 60 23 C64 17 72 16 78 12"/><path d="M33 62 C36 54 43 52 45 45 C47 39 42 35 45 30 C48 24 55 24 58 18"/><path d="M16 68 L82 68" stroke="#89b541"/></>,
    p7: <><path d="M17 60 L31 42 L39 45 L49 29 L58 34 L69 19 L79 23 L81 60Z"/><path d="M18 53 C32 50 39 55 49 51 C60 46 68 51 81 47 M21 60 L78 60"/><path d="M61 23 L61 13 L69 17 L69 23 M58 14 L72 14" stroke="#89b541"/></>,
    g1: <><path d="M48 17 C38 10 34 20 41 28 C30 17 22 25 34 34 C19 28 15 39 31 42 C18 47 24 57 39 50 C33 65 45 69 49 53 C54 67 65 61 57 49 C74 56 80 45 63 40 C79 34 70 23 57 31 C62 17 51 11 48 25Z"/><circle cx="48" cy="39" r="5"/><path d="M48 44 L48 68 M35 58 L28 65 M60 57 L68 65" stroke="#89b541"/></>,
    g2: <><path d="M18 56 C31 47 35 24 48 17 C56 27 61 46 79 56 M24 54 C38 58 58 58 74 53"/><circle cx="29" cy="37" r="5"/><circle cx="47" cy="27" r="4"/><circle cx="64" cy="39" r="6"/><path d="M47 32 L47 53 M43 49 C47 45 51 47 54 50" stroke="#89b541"/><path d="M20 63 L78 63"/></>,
    p1: <><circle cx="65" cy="25" r="10"/><path d="M15 57 C29 49 38 53 48 45 C58 38 68 42 81 34 M17 64 L80 64"/><path d="M18 48 L18 44 M27 42 L27 39 M76 54 L76 49" stroke="#89b541"/></>,
    p2: <><path d="M21 42 C18 36 23 30 30 31 C31 22 44 20 49 29 C60 24 70 31 68 40 C76 43 72 53 65 53 L29 53 C21 53 17 48 21 42Z"/><path d="M30 61 L30 66 M48 59 L48 67 M65 59 L65 65"/><path d="M17 26 L12 22 M78 27 L83 23" stroke="#89b541"/></>,
    p3: <><path d="M47 65 C48 51 47 37 48 20 M48 42 L32 29 M48 49 L66 34 M48 32 L61 21 M31 29 L26 23 M32 29 L29 36 M66 34 L73 30 M61 21 L61 14"/><path d="M16 66 L81 66"/><path d="M48 55 C41 50 35 53 34 60 C41 62 45 60 48 55Z" stroke="#89b541"/></>,
    p4: <><path d="M17 58 C19 44 28 34 39 32 C49 29 59 35 64 42 C68 48 71 53 79 58 M17 58 C35 63 59 63 79 58"/><path d="M24 52 C31 43 37 40 45 41 C54 42 59 49 66 55 M18 67 L81 67"/><path d="M28 30 L25 25 M71 34 L76 29" stroke="#89b541"/></>,
};

export const PROJECT_DOODLE_IDS = Object.keys(PROJECT_DOODLES);

/** Shared drawing without the Work thumbnail frame; also used inside Home prose. */
export function ProjectDoodle({ project, className, compact = false }: { project: Project; className?: string; compact?: boolean }) {
  const icon: HandIconName = projectHasTag(project, 'uiux') ? 'notebook'
    : projectHasTag(project, 'motion') ? 'camera'
    : projectHasTag(project, 'graphic') ? 'flower'
    : projectHasTag(project, 'photo') ? 'compass'
    : 'work';
  return PROJECT_DOODLES[project.id]
    ? <svg className={className ? `hand-project-drawing ${className}` : 'hand-project-drawing'} viewBox="0 0 96 76" fill="none" stroke="currentColor" strokeWidth={compact ? 2.8 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{PROJECT_DOODLES[project.id]}</svg>
    : <HandIcon name={icon} className={className} />;
}

export function WorkDoodle({ project, showCover = true, interactive = true }: { project: Project; showCover?: boolean; interactive?: boolean }) {
  return <span className="hand-work-doodle" data-static={!interactive || undefined} aria-hidden="true">
    <ProjectDoodle project={project} />
    {showCover && project.image && <img className="hand-work-cover" src={toJsDelivr(project.image)} alt="" loading="lazy" referrerPolicy="no-referrer" />}
    {interactive && <span className="hand-work-spark">✳</span>}
  </span>;
}

