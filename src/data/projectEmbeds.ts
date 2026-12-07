import type { Language } from '../../types';
import { PROJECT_STUDY_PANELS } from './projectStudyPanels';
import { HARDWARE_PRODUCTS } from './hardwareProducts';
import { PROJECT_RESOURCES } from './projectResources';

export interface ProjectEmbedDefinition {
  title: Record<Language, string>;
  entry: string;
  panel: string;
  language?: Language;
  height: { desktop: number; mobile: number };
  preview: string;
  allowDownloads?: boolean;
}

const entry = PROJECT_RESOURCES['young-visual-language'].entry;
const preview = 'project-assets/young-visual-refresh/cover.webp';
const archiveEntry = 'project-embeds/young24/index.html';
const archivePreview = 'project-assets/young-24/cover.webp';
const studyPreviews: Record<keyof typeof PROJECT_STUDY_PANELS, string> = {
  'quality-flow': 'project-assets/quality/workflow.webp',
  'ruralit-service': 'project-assets/ruralit/workflow.webp',
  'ruralit-recognition': 'project-assets/ruralit/recognition.webp',
  'motion-workflow': 'project-assets/motion-workbench/workflow.webp',
  'motion-boundaries': 'project-assets/motion-workbench/boundaries.webp',
  'embedded-workflow': 'project-assets/op-embedded-studio/workflow.webp',
};
export const PROJECT_EMBEDS: Record<string, ProjectEmbedDefinition> = {
  'loose-connections-playground': {
    title: { zh: '松散的联结 · 互动实验', en: 'Loose Connections · Playground' },
    entry: PROJECT_RESOURCES['loose-connections-playground'].entry, panel: 'playground',
    height: { desktop: 960, mobile: 1040 }, preview: 'project-assets/loose-connections/cover.webp', allowDownloads: true,
  },
  ...Object.fromEntries(Object.values(HARDWARE_PRODUCTS).flatMap(product =>
    ['market', 'interaction', 'sources'].map(panel => [`${product.projectId}-${panel}`, {
      title: { zh: `${product.name} · ${panel === 'market' ? '市场与竞品' : panel === 'interaction' ? '交互分析' : '资料来源'}`, en: `${product.name} · ${panel}` },
      entry: 'project-embeds/hardware-products/index.html', panel: `${product.projectId}-${panel}`,
      height: { desktop: 640, mobile: 1020 }, preview: `project-assets/${product.projectId}/cover.webp`,
    } satisfies ProjectEmbedDefinition]),
  )),
  ...Object.fromEntries(Object.entries(PROJECT_STUDY_PANELS).map(([id, study]) => [id, {
    title: { zh: `${study.project} · 流程与机制`, en: `${study.project} · ${study.title}` },
    entry: 'project-embeds/project-studies/index.html', language: 'en', panel: id,
    height: { desktop: 400, mobile: 650 }, preview: studyPreviews[id as keyof typeof PROJECT_STUDY_PANELS],
  } satisfies ProjectEmbedDefinition])),
  'young24-overview': { title: { zh: 'Young 24 视觉概览', en: 'Young 24 overview' }, entry: archiveEntry, language: 'en', panel: 'overview', height: { desktop: 460, mobile: 350 }, preview: archivePreview },
  'young24-structure': { title: { zh: 'Young 24 信息架构', en: 'Young 24 information architecture' }, entry: archiveEntry, language: 'en', panel: 'structure', height: { desktop: 630, mobile: 780 }, preview: archivePreview },
  'young24-grid': { title: { zh: 'Young 24 网格与响应式', en: 'Young 24 grid and responsive layout' }, entry: archiveEntry, language: 'en', panel: 'grid', height: { desktop: 520, mobile: 920 }, preview: archivePreview },
  'young24-foundations': { title: { zh: 'Young 24 字体、色彩与状态', en: 'Young 24 type, color and states' }, entry: archiveEntry, language: 'en', panel: 'foundations', height: { desktop: 840, mobile: 1100 }, preview: archivePreview },
  'young-overview': { title: { zh: 'Young 视觉概览', en: 'Young visual overview' }, entry, language: 'en', panel: 'overview', height: { desktop: 420, mobile: 340 }, preview },
  'young-typography': { title: { zh: '字体与阅读层级', en: 'Type and reading hierarchy' }, entry, language: 'en', panel: 'typography', height: { desktop: 740, mobile: 1000 }, preview: 'project-assets/young-visual-refresh/typography.webp' },
  'young-type-calibration': { title: { zh: '中文逐字粗细校准', en: 'Chinese glyph weight calibration' }, entry: PROJECT_RESOURCES['young-type-calibration'].entry, language: 'zh', panel: 'weights', height: { desktop: 1100, mobile: 1450 }, preview, allowDownloads: true },
  'young-palette': { title: { zh: '色彩与留白', en: 'Color and space' }, entry, language: 'en', panel: 'palette', height: { desktop: 290, mobile: 390 }, preview },
  'young-icons': { title: { zh: '线形图标样张', en: 'Line icon studies' }, entry, language: 'en', panel: 'icons', height: { desktop: 340, mobile: 480 }, preview },
  'young-illustrations': { title: { zh: '五个场景的横向插画', en: 'Five illustrated scenes' }, entry, language: 'en', panel: 'illustrations', height: { desktop: 560, mobile: 540 }, preview },
  'young-characters': { title: { zh: '人物造型与十六种姿态', en: 'Character drawing and sixteen poses' }, entry, language: 'en', panel: 'characters', height: { desktop: 1100, mobile: 1850 }, preview: 'project-assets/young-visual-refresh/characters.webp' },
  'young-widgets': { title: { zh: '人物与首页图片拼贴', en: 'Characters and homepage collages' }, entry, language: 'en', panel: 'widgets', height: { desktop: 1000, mobile: 850 }, preview: 'project-assets/young-visual-refresh/widgets.webp' },
  'young-motion': { title: { zh: '微循环与三秒点击演绎', en: 'Quiet loops and three-second interactions' }, entry, language: 'en', panel: 'motion', height: { desktop: 1100, mobile: 1300 }, preview },
};

export function getProjectEmbed(id: string) {
  return Object.hasOwn(PROJECT_EMBEDS, id) ? PROJECT_EMBEDS[id] : undefined;
}

export function projectEmbedUrl(id: string, language: Language, theme = 'handwritten') {
  const definition = getProjectEmbed(id);
  if (!definition) return null;
  const params = new URLSearchParams({ embedId: id, panel: definition.panel, lang: definition.language ?? language, theme });
  return `${import.meta.env.BASE_URL}${definition.entry}?${params}`;
}
