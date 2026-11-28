import type { Language } from '../../types';
import type { HandIconName } from '../../components/handwritten/HandDrawnArt';

export const STUDY_ICONS: { name: HandIconName; labels: Record<Language, string> }[] = [
  { name: 'home', labels: { zh: '主页', en: 'Home' } },
  { name: 'work', labels: { zh: '作品', en: 'Work' } },
  { name: 'notebook', labels: { zh: '文章', en: 'Notes' } },
  { name: 'sprout', labels: { zh: '成长', en: 'Growth' } },
  { name: 'letter', labels: { zh: '联系', en: 'Contact' } },
  { name: 'chat', labels: { zh: '对话', en: 'Chat' } },
  { name: 'tea', labels: { zh: '休息', en: 'A break' } },
  { name: 'camera', labels: { zh: '影像', en: 'Camera' } },
  { name: 'compass', labels: { zh: '探索', en: 'Explore' } },
  { name: 'person', labels: { zh: '关于', en: 'About' } },
  { name: 'arrow', labels: { zh: '前往', en: 'Go' } },
  { name: 'flower', labels: { zh: '一点趣味', en: 'A little joy' } },
];

export const STUDY_SCENES = [
  { page: 'dashboard', zh: '出发', en: 'Explore' },
  { page: 'portfolio', zh: '制作', en: 'Make' },
  { page: 'articles', zh: '阅读', en: 'Read' },
  { page: 'about', zh: '生长', en: 'Grow' },
  { page: 'contact', zh: '交谈', en: 'Connect' },
];

/** Case-study guidance, separate from the site's implemented design tokens. */
export const ICON_UI_STUDY = {
  target: { glyph: 24, touchArea: 44 },
  scale: {
    24: { zh: '紧凑界面', en: 'Compact UI' },
    28: { zh: '辅助入口', en: 'Supporting UI' },
    40: { zh: '装饰强调', en: 'Illustrative accent' },
  },
  states: ['default', 'current', 'focus'] as const,
  copy: {
    zh: {
      title: 'UI 图标 / 从造型到使用',
      scaleTitle: '01 / 尺度与视觉重量',
      scaleNote: '三个尺度用于比较阅读效果，具体入口根据密度调整。线宽随画布等比缩放；小尺寸优先检查孔隙与轮廓是否清楚。',
      strokeLabel: '显示线宽',
      geometryTitle: '02 / 同一画布，视觉校准',
      geometryText: '统一画布、圆头和圆角，保留手绘的不规则。按轮廓的重心与留白调整视觉重量，不把每个图形强行撑满边界。',
      targetTitle: '03 / 图形大小 ≠ 触控范围',
      targetText: '以 24px 图标置于 44 × 44px 触控范围为设计建议，四边各留 10px。标签与图形共同触发；屏幕变窄时优先保留触控空间。',
      targetLabel: '触控范围建议',
      statesTitle: '04 / 状态清楚，造型安静',
      stateLabels: { default: '常态', current: '当前位置', focus: '键盘焦点' },
      stateText: '沿用现有导航：文字明确目的地，黄色下划线标记当前位置，外框提示键盘焦点。实际导航以 aria-current 暴露当前页；装饰图形不重复朗读。以下为静态状态示意。',
      navLabel: '作品',
      projectsTitle: '项目小图形 / 让题材各有表情',
    },
    en: {
      title: 'UI icons / From drawing to interface',
      scaleTitle: '01 / Scale & visual weight',
      scaleNote: 'Three reading sizes to compare; placements adapt to density. Strokes scale with the canvas. At small sizes, check that gaps stay open and silhouettes remain clear.',
      strokeLabel: 'rendered stroke',
      geometryTitle: '02 / Shared frame, optical balance',
      geometryText: 'One canvas, round caps and joins, with irregular contours intact. Balance visual mass and surrounding space; avoid stretching every shape to the frame edges.',
      targetTitle: '03 / Drawing size ≠ touch area',
      targetText: 'Proposed: a 24px glyph inside a 44 × 44px touch area, leaving 10px on each side. Icon and label act together. Preserve the touch area as the screen narrows.',
      targetLabel: 'Proposed touch area',
      statesTitle: '04 / Clear states, quiet drawings',
      stateLabels: { default: 'Default', current: 'Current page', focus: 'Keyboard focus' },
      stateText: 'Following the live navigation: a text label names the destination, a yellow underline marks the current page, and an outline shows keyboard focus. Real links expose aria-current; decorative drawings stay silent. Static state specimens below.',
      navLabel: 'Work',
      projectsTitle: 'Project drawings / A character for each subject',
    },
  },
};

export const VISUAL_STUDY_COPY = {
  zh: {
    overview: '保留好奇，留一点不规整。',
    hello: '你好，我是 Young。', lead: '对世界保持好奇，也把想法慢慢做出来。',
    body: '标题可以轻松一点，正文要让人舒服地读下去。让字、画与空白各自承担一件事。',
    typeLabels: ['英文标题 / JaaamForHeytea', '中文标题 / 寒蝉手拙体', '正文 / Heytea Sans · 竹子黑'],
    paletteLabels: { paper: '纸面', ink: '墨色', bodyText: '正文', line: '分隔', highlight: '标记', sprout: '新芽' },
    paletteNote: '白色负责留白，墨色负责阅读。黄色标记当前位置，绿色只留给一点生机。',
    stroke: '圆头、圆角、线形轮廓。',
    sceneNote: '同一套笔触，五种不同的姿势和场景。',
    play: '播放动作', pause: '暂停动作', static: '系统已开启减少动态效果。',
    motionNote: '先有一个清楚的动作，再加一点轮廓的抖动。',
    motionNames: ['快门', '热气', '招呼', '来信'],
  },
  en: {
    overview: 'Stay curious. Leave a little room for the imperfect.',
    hello: "Hello, I'm Young.", lead: 'Curious about the world. Making things as I go.',
    body: 'A playful heading, a quiet paragraph. Type, drawing, and open space each have a different part to play.',
    typeLabels: ['English display / JaaamForHeytea', 'Chinese display / ChillZhuo', 'Body / Heytea Sans · ZhuZiHei'],
    paletteLabels: { paper: 'Paper', ink: 'Ink', bodyText: 'Body', line: 'Rule', highlight: 'Mark', sprout: 'Sprout' },
    paletteNote: 'White makes room. Ink carries the reading. Yellow marks the current page; green adds a little life.',
    stroke: 'Round caps, round joins, open outlines.',
    sceneNote: 'One drawing language. Five different gestures and scenes.',
    play: 'Play motion', pause: 'Pause motion', static: 'Reduced motion is enabled on this device.',
    motionNote: 'A clear gesture first. A little movement in the ink second.',
    motionNames: ['Shutter', 'Steam', 'A hello', 'A letter'],
  },
};
