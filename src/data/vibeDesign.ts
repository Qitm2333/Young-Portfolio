/** Social editions reuse visual assets, while keeping their own art direction and sequence. */
export const VIBE_DESIGN_EPISODE = {
  id: 'day01', title: 'VibeDesign 的第一天', width: 1080, height: 1440, loopMs: 3000,
  slides: [
    { id: 'hello', label: 'VibeDesign 的第一天', section: '开场', kind: 'cover' },
    { id: 'imperfect', label: '一点不规整', section: '风格剖析', kind: 'language' },
    { id: 'type', label: '字，也有表情', section: '视觉迭代', kind: 'type' },
    { id: 'characters', label: '在叶子上发呆', section: '视觉迭代', kind: 'characters' },
    { id: 'iteration', label: '慢慢找到分寸', section: '视觉迭代', kind: 'iteration' },
    { id: 'growing', label: '让线条长出来', section: '动效设计', kind: 'motion' },
    { id: 'on-paper', label: '字里的游乐场', section: '多向延展', kind: 'print' },
    { id: 'on-screen', label: '跳进另一种日常', section: '多向延展', kind: 'digital' },
  ],
} as const;
export type VibeSlide = typeof VIBE_DESIGN_EPISODE.slides[number];
