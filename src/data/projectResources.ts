import type { Language } from '../types';
import { projectPath } from './portfolioNavigation';

export const YOUNG25_PROJECT_ID = 'young-visual-refresh';
export const YOUNG25_STUDY_ROOT = 'projects/young-25/';

export interface ProjectResourceDefinition {
  projectId: string;
  title: Record<Language, string>;
  entry: string;
  legacyEntries: string[];
}

/** Standalone studies belong to a case; embeds may reuse these same entries. */
export const PROJECT_RESOURCES: Record<string, ProjectResourceDefinition> = {
  'young-typefaces': {
    projectId: YOUNG25_PROJECT_ID,
    title: { zh: '字体试样', en: 'Typeface trials' },
    entry: `${YOUNG25_STUDY_ROOT}typefaces/index.html`,
    legacyEntries: ['font-study/index.html'],
  },
  'young-type-calibration': {
    projectId: YOUNG25_PROJECT_ID,
    title: { zh: '字重校准', en: 'Glyph calibration' },
    entry: `${YOUNG25_STUDY_ROOT}typefaces/weight.html`,
    legacyEntries: ['font-study/weight.html'],
  },
  'young-visual-language': {
    projectId: YOUNG25_PROJECT_ID,
    title: { zh: '视觉与动效实验', en: 'Visual & motion studies' },
    entry: `${YOUNG25_STUDY_ROOT}visual-language/index.html`,
    legacyEntries: ['project-embeds/young-visual-language/index.html'],
  },
  'young-vibe-design': {
    projectId: YOUNG25_PROJECT_ID,
    title: { zh: 'VibeDesign · Day 01', en: 'VibeDesign · Day 01' },
    entry: `${YOUNG25_STUDY_ROOT}vibe-design/index.html`,
    legacyEntries: ['social-studies/vibe-design/index.html'],
  },
  'sheep-line-test00': {
    projectId: 'sheep-line',
    title: { zh: 'Test00 · 初次试样', en: 'Test00 · First study' },
    entry: 'projects/sheep-line/Test00/index.html',
    legacyEntries: [],
  },
  'sheep-line-playground': {
    projectId: 'sheep-line',
    title: { zh: 'Playground · 动作实验', en: 'Playground · Motion experiments' },
    entry: 'projects/sheep-line/playground/index.html',
    legacyEntries: [],
  },
  'sheep-line-motion-lab': {
    projectId: 'sheep-line',
    title: { zh: 'Motion Lab · 动态设计研究', en: 'Motion Lab · Motion studies' },
    entry: 'projects/sheep-line/motion-lab/index.html',
    legacyEntries: [],
  },
  'little-ice-hex-flow': {
    projectId: 'torras-little-ice',
    title: { zh: '六边形 · 分合动效', en: 'Hexagon · Split & return' },
    entry: 'projects/torras-little-ice/hex-flow/index.html',
    legacyEntries: [],
  },
  'little-ice-playground': {
    projectId: 'torras-little-ice',
    title: { zh: '括号 · 互动实验', en: 'Brackets · Motion playground' },
    entry: 'projects/torras-little-ice/playground/index.html',
    legacyEntries: [],
  },
  'little-ice-design-lab': {
    projectId: 'torras-little-ice',
    title: { zh: 'In between · 动态视觉实验', en: 'In between · Graphic motion studies' },
    entry: 'projects/torras-little-ice/design-lab/index.html',
    legacyEntries: [],
  },
  'little-ice-inline-notes': {
    projectId: 'torras-little-ice',
    title: { zh: '字里行间 · Emoji 动效', en: 'Between the words · Inline emoji' },
    entry: 'projects/torras-little-ice/inline-notes/index.html',
    legacyEntries: [],
  },
  'little-ice-motion-edition': {
    projectId: 'torras-little-ice',
    title: { zh: '字里行间 · 动态图版', en: 'Between the words · Motion edition' },
    entry: 'projects/torras-little-ice/motion-edition/index.html',
    legacyEntries: [],
  },
  'little-ice-christmas-edition': {
    projectId: 'torras-little-ice',
    title: { zh: '字里行间 · 圣诞特别版', en: 'Between the words · Christmas edition' },
    entry: 'projects/torras-little-ice/christmas-edition/index.html',
    legacyEntries: [],
  },
};

export function getProjectResource(id: string) {
  return Object.hasOwn(PROJECT_RESOURCES, id) ? PROJECT_RESOURCES[id] : undefined;
}

export function projectResourceUrl(id: string, language: Language) {
  const resource = getProjectResource(id);
  return resource ? `${import.meta.env.BASE_URL}${resource.entry}?${new URLSearchParams({ lang: language })}` : null;
}

export function projectCaseUrl(projectId: string) {
  return `${import.meta.env.BASE_URL}#${projectPath({ id: projectId })}`;
}
