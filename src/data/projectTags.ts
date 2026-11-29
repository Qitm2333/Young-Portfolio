import { Category, type Language } from '../../types';

/** Stable IDs drive filtering; labels are translated once, independently of projects. */
export const PROJECT_TAGS = {
  motion: { group: 'direction', zh: '动态影像', en: 'Motion', filter: Category.VIDEO, slug: 'motion' },
  uiux: { group: 'direction', zh: '交互设计', en: 'UI/UX', filter: Category.UI, slug: 'uiux' },
  graphic: { group: 'direction', zh: '平面设计', en: 'Graphic', filter: Category.GRAPHIC, slug: 'graphic' },
  dev: { group: 'direction', zh: '应用开发', en: 'Dev', filter: Category.DEV, slug: 'dev' },
  photo: { group: 'direction', zh: '静态摄影', en: 'Photo', filter: Category.PHOTO, slug: 'photo' },
  brand: { group: 'topic', zh: '品牌', en: 'Brand' },
  kandinsky: { group: 'topic', zh: '康定斯基', en: 'Kandinsky' },
  'video-packaging': { group: 'topic', zh: '视频包装', en: 'Video Packaging' },
  hkust: { group: 'topic', zh: '港科大', en: 'HKUST' },
  '3d-modeling': { group: 'topic', zh: '三维建模', en: '3D Modeling' },
  stylized: { group: 'topic', zh: '风格化', en: 'Stylized' },
  'game-design': { group: 'topic', zh: '游戏设计', en: 'Game Design' },
  'visual-language': { group: 'topic', zh: '视觉语言', en: 'Visual language' },
  typography: { group: 'topic', zh: '字体与版式', en: 'Typography' },
  svg: { group: 'topic', zh: 'SVG 插画', en: 'SVG illustration' },
  ai: { group: 'topic', zh: 'AI', en: 'AI' },
  'disco-diffusion': { group: 'topic', zh: 'discodiffusion', en: 'discodiffusion' },
  nanobanana: { group: 'topic', zh: 'nanobanana', en: 'nanobanana' },
  'pentatonic-scale': { group: 'topic', zh: '五声音阶', en: 'Pentatonic Scale' },
  'stylized-rendering': { group: 'topic', zh: '风格化渲染', en: 'Stylized Rendering' },
  typescript: { group: 'topic', zh: 'TS', en: 'TS' },
  'claude-code': { group: 'topic', zh: 'ClaudeCode', en: 'ClaudeCode' },
  web: { group: 'topic', zh: 'Web', en: 'Web' },
  tool: { group: 'topic', zh: '工具', en: 'Tool' },
  grid: { group: 'topic', zh: '网格系统', en: 'Grid systems' },
  responsive: { group: 'topic', zh: '响应式设计', en: 'Responsive design' },
  'information-architecture': { group: 'topic', zh: '信息架构', en: 'Information architecture' },
  'design-system': { group: 'topic', zh: '设计系统', en: 'Design systems' },
  workflow: { group: 'topic', zh: '工作流', en: 'Workflows' },
  prototyping: { group: 'topic', zh: '原型验证', en: 'Prototyping' },
  'creative-tools': { group: 'topic', zh: '创作工具', en: 'Creative tools' },
  'computer-vision': { group: 'topic', zh: '计算机视觉', en: 'Computer vision' },
  embedded: { group: 'topic', zh: '嵌入式屏显', en: 'Embedded displays' },
} as const;

export type ProjectTagId = keyof typeof PROJECT_TAGS;
export const PROJECT_TAG_IDS = Object.keys(PROJECT_TAGS) as ProjectTagId[];
export const PROJECT_DIRECTION_TAGS = PROJECT_TAG_IDS.filter(id => PROJECT_TAGS[id].group === 'direction');

export function isProjectTagId(value: string): value is ProjectTagId {
  return Object.hasOwn(PROJECT_TAGS, value);
}

export function projectTagLabels(project: { tagIds: readonly ProjectTagId[] }, language: Language, group?: 'direction' | 'topic') {
  return project.tagIds.filter(id => !group || PROJECT_TAGS[id].group === group).map(id => PROJECT_TAGS[id][language]);
}

export function projectHasTag(project: { tagIds: readonly ProjectTagId[] }, id: ProjectTagId) {
  return project.tagIds.includes(id);
}

/** Legacy Category values remain filter aliases for Home and saved list URLs. */
export function matchesProjectFilter(project: { tagIds: readonly ProjectTagId[] }, filter: string) {
  return filter === Category.ALL || project.tagIds.some(id => {
    const tag = PROJECT_TAGS[id];
    return tag.group === 'direction' && tag.filter === filter;
  });
}
