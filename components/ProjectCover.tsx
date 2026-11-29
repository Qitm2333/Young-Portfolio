import React from 'react';
import type { Project } from '../types';
import { toJsDelivr } from '../src/utils/cdn';
import './project-cover.css';

/** Browsing surfaces always use the project cover, never a gallery image. */
export function ProjectCover({ project }: { project: Pick<Project, 'image'> }) {
  return <div className="project-cover">{project.image && <img src={toJsDelivr(project.image)} alt="" loading="lazy" referrerPolicy="no-referrer" />}</div>;
}
