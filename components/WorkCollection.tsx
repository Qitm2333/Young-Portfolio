import React from 'react';
import { Link } from 'react-router-dom';
import type { Language, Project } from '../types';
import { selectFeaturedProjects } from '../src/data/projectCuration';
import { projectPath } from '../src/data/portfolioNavigation';
import { projectTagLabels } from '../src/data/projectTags';
import { ProjectCover } from './ProjectCover';
import { WorkDoodle } from './handwritten/HandProjectDoodle';
import './work-collection.css';

/** Both editions share the selection; discipline filters expose the full collection. */
export function WorkCollection({ projects, language }: { projects: Project[]; language: Language }) {
  const featured = selectFeaturedProjects(projects);
  return <div className="work-collection">
    <section aria-label={language === 'zh' ? '精选作品' : 'Selected work'}>
      <div className="work-featured">{featured.map(project => <Link key={project.id} data-project-id={project.id} className="work-featured-item" to={projectPath(project)} state={{ portfolioFilter: 'All' }}>
        <div className="work-featured-image"><ProjectCover project={project} /><span aria-hidden="true">↗</span></div>
        <div className="work-featured-caption"><h3>{project.title}</h3></div>
        <div className="work-featured-meta"><p>{projectTagLabels(project, language, 'direction').join(' / ')}</p><WorkDoodle project={project} showCover={false} /></div>
      </Link>)}</div>
    </section>
  </div>;
}
