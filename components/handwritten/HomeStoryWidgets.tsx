import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PROJECTS } from '../../constants';
import type { Language, Project } from '../../types';
import type { HomeProjectPreview, HomeStoryWidget } from '../../src/data/handwrittenHome';
import { projectPath } from '../../src/data/portfolioNavigation';
import { toJsDelivr } from '../../src/utils/cdn';
import { HandIcon } from './HandDrawnArt';
import type { HandCharacterCast } from '../../src/data/handwrittenCharacters';
import { HandCollageArt } from './HandCollageArt';
import '../../src/styles/home-story-widgets.css';

function CollagePiece({ item, project, index, cast, interactive }: { item: HomeProjectPreview; project: Project; index: number; cast: HandCharacterCast; interactive: boolean }) {
  const [failed, setFailed] = useState(false);
  const images = project.sections?.flatMap(section => section.type === 'gallery' ? section.images : []) ?? [];
  const source = item.imageIndex === undefined ? project.image : images[item.imageIndex] || project.image;
  useEffect(() => setFailed(false), [source]);
  const content = <HandCollageArt index={index} castId={project.id} figures={item.figures} cast={cast}>
      {failed ? <span className="hand-home-collage-fallback">{project.title}<HandIcon name="arrow" /></span>
        : <img src={toJsDelivr(source)} alt={project.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
  </HandCollageArt>;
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
