import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROJECTS } from '../../constants';
import type { Language, Project } from '../../types';
import type { HomeProjectPreview, HomeStoryWidget } from '../../src/data/handwrittenHome';
import { projectPath } from '../../src/data/portfolioNavigation';
import { toJsDelivr } from '../../src/utils/cdn';
import { HandIcon } from './HandDrawnArt';
import { HandDrawnMotion } from './HandDrawnMotion';
import { characterSlot, type HandCharacterCast } from '../../src/data/handwrittenCharacters';
import '../../src/styles/home-story-widgets.css';

const outlines = [
  'M4 5 68 3 131 5 204 4 294 6 296 55 294 104 297 151 295 195 222 197 160 195 91 197 5 195 7 146 4 98 6 48Z',
  'M5 4 76 6 149 3 219 5 295 4 293 51 297 103 295 151 296 196 227 194 153 197 77 195 4 196 6 147 3 98 5 48Z',
  'M3 6 74 4 146 5 217 3 296 5 294 51 296 100 293 147 296 194 224 197 151 195 78 196 5 194 4 148 6 99 4 51Z',
];

function CollagePiece({ item, project, index, cast, interactive }: { item: HomeProjectPreview; project: Project; index: number; cast: HandCharacterCast; interactive: boolean }) {
  const [failed, setFailed] = useState(false);
  const images = project.sections?.flatMap(section => section.type === 'gallery' ? section.images : []) ?? [];
  const source = item.imageIndex === undefined ? project.image : images[item.imageIndex] || project.image;
  useEffect(() => setFailed(false), [source]);
  const content = <>
    <div className="hand-home-collage-image">
      {failed ? <span className="hand-home-collage-fallback">{project.title}<HandIcon name="arrow" /></span>
        : <img src={toJsDelivr(source)} alt={project.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
    </div>
    <svg className="hand-home-collage-outline" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path d={outlines[index % outlines.length]} /></svg>
    {item.figures?.map((figure, figureIndex) => {
      const pose = cast[characterSlot(project.id, figureIndex)] ?? figure.pose;
      return <span key={`${figureIndex}-${figure.anchor}`} className="hand-widget-person" data-pose={pose} data-anchor={figure.anchor} aria-hidden="true">
        <HandDrawnMotion name={`widget-${pose}`} />
      </span>;
    })}
  </>;
  return interactive
    ? <Link className="hand-home-collage-piece" to={projectPath(project)} data-home-project={project.id} aria-label={project.title}>{content}</Link>
    : <div className="hand-home-collage-piece" data-home-project={project.id} data-interactive="false">{content}</div>;
}

export function HomeStoryWidgets({ widget, language, title, cast, interactive = true }: { widget: HomeStoryWidget; language: Language; title: string; cast: HandCharacterCast; interactive?: boolean }) {
  const projects = widget.items.flatMap(item => {
    const project = PROJECTS[language].find(project => project.id === item.projectId);
    return project ? [{ item, project }] : [];
  });
  if (!projects.length) return null;
  return <div className={`hand-home-widget hand-home-collage hand-home-collage--${widget.layout}`} role="group" aria-label={title}>
    {projects.map(({ item, project }, index) => <CollagePiece key={project.id} item={item} project={project} index={index} cast={cast} interactive={interactive} />)}
  </div>;
}
