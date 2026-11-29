import { Project, Language } from './types';
import { PROJECT_DATA } from './src/data/projects';
import { projectTagLabels } from './src/data/projectTags';
import { FILTER_ITEMS, PRACTICE_FILTER } from './src/data/portfolioNavigation';

const filterLabels = (language: Language): Record<string, string> => Object.fromEntries(
  [...FILTER_ITEMS, PRACTICE_FILTER].map(item => [item.id, language === 'zh' ? item.labelZh : item.labelEn]),
);
export const CATEGORY_LABELS = { zh: filterLabels('zh'), en: filterLabels('en') };

export const PROJECTS: Record<Language, Project[]> = {
  zh: PROJECT_DATA.map(p => ({
    id: p.id,
    ...p.common,
    ...p.zh,
    tags: projectTagLabels(p.common, 'zh', 'topic'),
    bilingualTitle: {
      zh: p.zh.title,
      en: p.en.title
    }
  })),
  en: PROJECT_DATA.map(p => ({
    id: p.id,
    ...p.common,
    ...p.en,
    tags: projectTagLabels(p.common, 'en', 'topic'),
    bilingualTitle: {
      zh: p.zh.title,
      en: p.en.title
    }
  }))
};
