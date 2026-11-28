import { Category } from '../../types';

export const FILTER_ITEMS = [
  { id: 'All', labelZh: '全部', labelEn: 'All', urlPath: 'all' },
  { id: Category.VIDEO, labelZh: '动态影像', labelEn: 'Media', urlPath: 'motion' },
  { id: Category.UI, labelZh: '交互设计', labelEn: 'UI/UX', urlPath: 'uiux' },
  { id: Category.GRAPHIC, labelZh: '平面设计', labelEn: 'Graphic', urlPath: 'graphic' },
  { id: Category.DEV, labelZh: '应用开发', labelEn: 'Dev', urlPath: 'dev' },
  { id: Category.PHOTO, labelZh: '静态摄影', labelEn: 'Photo', urlPath: 'photo' },
];

export const URL_TO_CATEGORY: Record<string, string> = {
  ...Object.fromEntries(FILTER_ITEMS.map(item => [item.urlPath, item.id])),
  practice: Category.PRACTICE,
};
export const CATEGORY_TO_URL: Record<string, string> = Object.fromEntries(
  Object.entries(URL_TO_CATEGORY).map(([url, category]) => [category, url])
);

export const projectPath = (project: { id: string; category: Category }) =>
  `/portfolio/${CATEGORY_TO_URL[project.category] || 'all'}/${project.id}`;
