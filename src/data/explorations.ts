import type { Language } from '../../types';

export const EXPLORATION_KINDS = {
  motion: { zh: '动效', en: 'Motion' },
  '3d': { zh: '三维', en: '3D' },
  generative: { zh: '生成式图像', en: 'Generative' },
  code: { zh: '代码', en: 'Code' },
} as const;
export type ExplorationKind = keyof typeof EXPLORATION_KINDS;
export interface Exploration {
  id: string;
  kind: ExplorationKind;
  copy: Record<Language, { title: string; caption: string }>;
  // References are resolved at render time; projects remain the only source of their media.
  source: { type: 'project'; projectId: string };
}
export const EXPLORATIONS: Exploration[] = [
  { id: 'loose-connections', kind: 'generative', source: { type: 'project', projectId: 'loose-connections' }, copy: {
    zh: { title: '松散的联结', caption: '一条线，几串图形。拨动一阵风，让形状找到自己的节奏。' },
    en: { title: 'Loose Connections', caption: 'A flowing line, loosely connected shapes, and a little room to play.' },
  } },
  { id: 'kandinsky-in-motion', kind: 'motion', source: { type: 'project', projectId: 'v2' }, copy: {
    zh: { title: '如果康定斯基的画动起来', caption: '让圆、线与色块有自己的节奏。' },
    en: { title: 'Kandinsky, in motion', caption: 'Finding a rhythm for circles, lines, and color.' },
  } },
  { id: 'blender-landscapes', kind: '3d', source: { type: 'project', projectId: 'v6' }, copy: {
    zh: { title: '把三维画得像画', caption: '在 Blender 里试验材质、光照和风格化的场景。' },
    en: { title: 'Making 3D feel drawn', caption: 'Materials, light, and stylized scenes in Blender.' },
  } },
  { id: 'flora-generations', kind: 'generative', source: { type: 'project', projectId: 'g1' }, copy: {
    zh: { title: '花神与生成式图像', caption: '从 Disco Diffusion 开始，持续试验海报里的形态与色彩。' },
    en: { title: 'Flowers, generated', caption: 'An ongoing poster study of form and color, begun with Disco Diffusion.' },
  } },
  { id: 'phoebe-transitions', kind: '3d', source: { type: 'project', projectId: 'v5' }, copy: {
    zh: { title: '两个镜头之间', caption: '用菲比动画试验无缝转场，跑通 Blender 动画流程。' },
    en: { title: 'Between two shots', caption: 'Seamless transitions and a complete Blender animation workflow with Phoebe.' },
  } },
  { id: 'motion-as-curves', kind: 'code', source: { type: 'project', projectId: 'motion-workbench' }, copy: {
    zh: { title: '把动效拆成可以编辑的曲线', caption: '让代码生成的画面，还能继续被理解和调整。' },
    en: { title: 'Motion you can take apart', caption: 'Exposing curves so generated motion stays understandable and editable.' },
  } },
];
