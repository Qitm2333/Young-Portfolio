import { connectionPath } from './connection';
import { sheepLinePath, sheepLineCover } from './sheepLine';
import type { Language } from '../types';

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
  source: { type: 'project'; projectId: string } | { type: 'experiment'; path: string; image: string };
}
export const EXPLORATIONS: Exploration[] = [
  { id: 'sheep-line', kind: 'generative', source: { type: 'experiment', path: sheepLinePath, image: sheepLineCover }, copy: {
    zh: { title: 'Test00 · 羊线', caption: '上一轮试样归档；新一轮设计尚未开始。' },
    en: { title: 'Test00 · Sheep Line', caption: 'Archived first study; the new direction has not started.' },
  } },
  { id: 'connection', kind: 'generative', source: { type: 'experiment', path: connectionPath, image: '/experiments/connection/cover.webp' }, copy: {
    zh: { title: '连接', caption: '把字母和图形串在一根绳上。六组关于风、惯性与生长的动态实验。' },
    en: { title: 'Connection', caption: 'Six motion studies in wind, inertia and growth, threaded with shapes and letters.' },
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
