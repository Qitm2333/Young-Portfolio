import React from 'react';
import type { Language, Project } from '../../types';
import { getProjectResource, projectResourceUrl } from '../../src/data/projectResources';
import './project-resources.css';

export function ProjectResources({ project, language, theme }: {
  project: Project; language: Language; theme: 'handwritten' | 'original';
}) {
  const resources = (project.resourceIds ?? []).flatMap(id => {
    const resource = getProjectResource(id);
    const href = projectResourceUrl(id, language);
    return resource?.projectId === project.id && href ? [{ id, resource, href }] : [];
  });
  if (!resources.length) return null;
  return <nav className="project-resources" data-theme={theme} aria-label={language === 'zh' ? '项目实验与延展' : 'Project studies and extensions'}>
    <p>{language === 'zh' ? '实验与延展' : 'Studies & extensions'}</p>
    <ul>{resources.map(({ id, resource, href }) => <li key={id}>
      <a href={href} target="_blank" rel="noopener noreferrer" data-project-resource={id}>
        {resource.title[language]} <span aria-hidden="true">↗</span>
      </a>
    </li>)}</ul>
  </nav>;
}
