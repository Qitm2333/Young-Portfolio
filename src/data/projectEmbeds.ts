import type { Language } from '../../types';

export interface ProjectEmbedDefinition {
  title: Record<Language, string>;
  entry: string;
  panel: string;
  language?: Language;
  height: { desktop: number; mobile: number };
  preview: string;
}

const entry = 'project-embeds/young-visual-language/index.html';
const preview = 'project-assets/young-visual-refresh/cover.webp';
export const PROJECT_EMBEDS: Record<string, ProjectEmbedDefinition> = {
  'young-overview': { title: { zh: 'Young 视觉概览', en: 'Young visual overview' }, entry, language: 'en', panel: 'overview', height: { desktop: 420, mobile: 340 }, preview },
  'young-typography': { title: { zh: '字体与阅读层级', en: 'Type and reading hierarchy' }, entry, language: 'en', panel: 'typography', height: { desktop: 430, mobile: 500 }, preview },
  'young-palette': { title: { zh: '色彩与留白', en: 'Color and space' }, entry, language: 'en', panel: 'palette', height: { desktop: 290, mobile: 390 }, preview },
  'young-icons': { title: { zh: '线形图标样张', en: 'Line icon studies' }, entry, language: 'en', panel: 'icons', height: { desktop: 340, mobile: 480 }, preview },
  'young-illustrations': { title: { zh: '五个场景的横向插画', en: 'Five illustrated scenes' }, entry, language: 'en', panel: 'illustrations', height: { desktop: 560, mobile: 540 }, preview },
  'young-motion': { title: { zh: '抽帧与循环动作', en: 'Held frames and looping gestures' }, entry, language: 'en', panel: 'motion', height: { desktop: 390, mobile: 530 }, preview },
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
