import { Category } from '../../types';
import { PROJECT_DIRECTION_TAGS, PROJECT_TAGS } from './projectTags';

const directions = PROJECT_DIRECTION_TAGS.flatMap(id => {
  const tag = PROJECT_TAGS[id];
  return tag.group === 'direction' ? [{ id: tag.filter, labelZh: tag.zh, labelEn: tag.en, urlPath: tag.slug }] : [];
});

export const FILTER_ITEMS = [
  { id: Category.ALL, labelZh: '精选', labelEn: 'Selected', urlPath: 'all' },
  ...directions,
];
/** Practice is a media collection, not a discipline assigned to project records. */
export const PRACTICE_FILTER = { id: Category.PRACTICE, labelZh: '日常练习', labelEn: 'Practice', urlPath: 'practice' };
export const URL_TO_CATEGORY: Record<string, string> = Object.fromEntries(
  [...FILTER_ITEMS, PRACTICE_FILTER].map(item => [item.urlPath, item.id]),
);
export const CATEGORY_TO_URL: Record<string, string> = Object.fromEntries(
  Object.entries(URL_TO_CATEGORY).map(([url, category]) => [category, url]),
);

/** A project's address is independent of every tag and of the active site edition. */
export const projectPath = (project: { id: string }) => `/portfolio/project/${encodeURIComponent(project.id)}`;
export const portfolioListPath = (filter: string) => filter === Category.ALL || !Object.hasOwn(CATEGORY_TO_URL, filter)
  ? '/portfolio' : `/portfolio/${CATEGORY_TO_URL[filter]}`;

export function parsePortfolioLocation(pathname: string, state?: unknown) {
  const [root, section, id] = pathname.split('/').filter(Boolean);
  const savedFilter = state && typeof state === 'object' && 'portfolioFilter' in state ? state.portfolioFilter : null;
  const context = typeof savedFilter === 'string' && Object.hasOwn(CATEGORY_TO_URL, savedFilter) ? savedFilter : Category.ALL;
  const listFilter = Object.hasOwn(URL_TO_CATEGORY, section) ? URL_TO_CATEGORY[section] : Category.ALL;
  let projectId = id || null;
  try { if (projectId) projectId = decodeURIComponent(projectId); } catch { /* Malformed bookmarks resolve to not-found. */ }
  return {
    projectId: root === 'portfolio' ? projectId : null,
    filter: root === 'portfolio' && section !== 'project' ? listFilter : context,
    legacy: root === 'portfolio' && !!id && section !== 'project',
  };
}
