import type { Project } from '../../types';

/** Editorial presentation only: identities, tags and content stay in PROJECT_DATA. */
export const FEATURED_PROJECT_IDS = ['ux1', 'ux2', 'v1', 'g2', 'op-embedded-studio', 'motion-workbench'] as const;

export function selectFeaturedProjects(projects: Project[]) {
  return FEATURED_PROJECT_IDS.flatMap(id => projects.filter(project => project.id === id));
}
