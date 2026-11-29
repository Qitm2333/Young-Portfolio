import type { ContentSection } from '../../types';

export interface ProjectChapter { id: string; title: string; index: number; }

/** Section order owns anchors in both editions; hidden continuation blocks stay out of the index. */
export function projectSectionId(projectId: string, index: number) {
  return `project-${projectId}-section-${index}`;
}

export function getProjectChapters(projectId: string, sections: ContentSection[] = []): ProjectChapter[] {
  return sections.flatMap((section, index) => section.hideTitle || !section.title.trim() ? [] : [{
    id: projectSectionId(projectId, index),
    title: section.title.replace(/^\d+\s*[/／·.]\s*/, ''),
    index,
  }]);
}
