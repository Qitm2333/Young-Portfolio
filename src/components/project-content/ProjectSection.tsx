import React from 'react';
import type { ContentSection } from '../../types';
import './project-content.css';

/** Layout belongs to the edition; section order and content belong to the project. */
export function ProjectSection({ section, children, id }: { id?: string; section: ContentSection; children: React.ReactNode }) {
  return <section id={id} tabIndex={id ? -1 : undefined} className="project-content-section" data-type={section.type} data-continuation={Boolean(section.hideTitle)}>
    {!section.hideTitle && <h2 className="project-content-heading">{section.title}</h2>}
    {children}
  </section>;
}
