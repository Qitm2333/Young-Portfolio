import type { Project } from '../../types';

/** Editorial presentation only: identities, tags and content stay in PROJECT_DATA. */
export const FEATURED_PROJECT_IDS = ['torras-big-eye', 'torras-little-ice', 'ranvoo-bubble', 'ux1', 'op-embedded-studio', 'motion-workbench'] as const;

export function selectFeaturedProjects(projects: Project[]) {
  return FEATURED_PROJECT_IDS.flatMap(id => projects.filter(project => project.id === id));
}
