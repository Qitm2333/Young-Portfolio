import type { Language } from '../../types';
import type { HandIconName } from '../../components/handwritten/HandDrawnArt';
import { HAND_CHARACTER_POSES, type HandCharacterPose, type HandCharacterCast } from './handwrittenCharacters';

const featuredPoses: HandCharacterPose[] = ['handstand', 'fish', 'stitch', 'float'];
/** Standalone drawings stay in the study even after a page stops using them. */
export const STUDY_STANDALONE_ILLUSTRATIONS = [
  { id: 'closer-look', labels: { zh: '凑近看看', en: 'A closer look' } },
  { id: 'little-workbench', labels: { zh: '小小工作台', en: 'A little workbench' } },
  { id: 'a-little-letter', labels: { zh: '留个口信', en: 'A little letter' } },
];
export const STUDY_CHARACTER_POSES = [...featuredPoses, ...HAND_CHARACTER_POSES.filter(pose => !featuredPoses.includes(pose))];
export const STUDY_CHARACTER_LABELS: Record<HandCharacterPose, Record<Language, string>> = {
  handstand: { zh: '倒过来看', en: 'A different perspective' },
  fish: { zh: '钓一点灵感', en: 'Fishing for an idea' },
  stitch: { zh: '缝起边框', en: 'Mending the frame' },
  float: { zh: '把自己放成风筝', en: 'Be the kite' },
  peek: { zh: '探头看看', en: 'A quick peek' },
  perch: { zh: '晃晃腿', en: 'Feet over the edge' },
  inspect: { zh: '凑近一点', en: 'A closer look' },
  tinker: { zh: '再添一笔', en: 'One more stroke' },
  camera: { zh: '留住这一刻', en: 'Keep this moment' },
  hang: { zh: '倒挂看世界', en: 'Upside down' },
  hoist: { zh: '拉住画面', en: 'Hold that thought' },
  balance: { zh: '沿着边框走', en: 'Walking the line' },
  nap: { zh: '偷一会儿懒', en: 'A little daydream' },
  climb: { zh: '爬出画面', en: 'Out of the picture' },
  swing: { zh: '从画角荡出去', en: 'Swing into it' },
  dive: { zh: '一头钻进去', en: 'Dive right in' },
};

/** Stable case-study compositions reference live homepage widgets and project records. */
export const STUDY_WIDGET_EXAMPLES: { chapterId: string; title: Record<Language, string>; cast: HandCharacterCast }[] = [
  { chapterId: 'motion-from-the-start', title: { zh: '动效，从这里开始', en: 'Motion, from the start' }, cast: { 'v1:0': 'handstand', 'v1:1': 'hoist', 'g2:0': 'fish' } },
  { chapterId: 'tools-for-going-further', title: { zh: '让工具也有一点性格', en: 'Tools with a little character' }, cast: { 'op-embedded-studio:0': 'stitch', 'motion-workbench:0': 'float' } },
];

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

/** Current destinations only; the reading scene stays in the illustration archive. */
export const STUDY_INTERACTIONS = [
  { page: 'dashboard', label: 'Home', action: { zh: '沿路线，画出一片山景。', en: 'Follow a route. Draw a landscape.' } },
  { page: 'portfolio', label: 'Work', action: { zh: '描线、填色，图形飞出又归位。', en: 'Draw, colour, drift, return.' } },
  { page: 'explore', label: 'Explore', action: { zh: '从一根茎，长成一片小花园。', en: 'A stem becomes a small garden.' } },
  { page: 'contact', label: 'Contact', action: { zh: '传出一句话，等到一个回应。', en: 'A message travels. An answer returns.' } },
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
    typeLabels: ['英文标题 / JaaamForHeytea', '中文标题 / 福芦灵感喝茶体', '正文 / Heytea Sans · 竹子黑'],
    paletteLabels: { paper: '纸面', ink: '墨色', bodyText: '正文', line: '分隔', highlight: '标记', sprout: '新芽' },
    paletteNote: '白色负责留白，墨色负责阅读。黄色标记当前位置，绿色只留给一点生机。',
    stroke: '圆头、圆角、线形轮廓。',
    sceneNote: '同一套笔触，五种不同的姿势和场景。',
    play: '播放动作', pause: '暂停动作', static: '系统已开启减少动态效果。',
    motionNote: '先有一个清楚的动作，再加一点轮廓的抖动。',
    motionNames: ['快门', '热气', '招呼', '来信'],
    interactionTitle: '轻微循环，三秒演绎',
    interactionHint: '点击任意场景播放，结束后可以再次播放。',
    interactionStages: ['微循环', '点击演绎', '回到微循环'],
    idleTitle: '轮廓与局部循环',
  },
  en: {
    overview: 'Stay curious. Leave a little room for the imperfect.',
    hello: "Hello, I'm Young.", lead: 'Curious about the world. Making things as I go.',
    body: 'A playful heading, a quiet paragraph. Type, drawing, and open space each have a different part to play.',
    typeLabels: ['English display / JaaamForHeytea', 'Chinese display / FuluHecha', 'Body / Heytea Sans · ZhuZiHei'],
    paletteLabels: { paper: 'Paper', ink: 'Ink', bodyText: 'Body', line: 'Rule', highlight: 'Mark', sprout: 'Sprout' },
    paletteNote: 'White makes room. Ink carries the reading. Yellow marks the current page; green adds a little life.',
    stroke: 'Round caps, round joins, open outlines.',
    sceneNote: 'One drawing language. Five different gestures and scenes.',
    play: 'Play motion', pause: 'Pause motion', static: 'Reduced motion is enabled on this device.',
    motionNote: 'A clear gesture first. A little movement in the ink second.',
    motionNames: ['Shutter', 'Steam', 'A hello', 'A letter'],
    interactionTitle: 'Quiet loops. A three-second story.',
    interactionHint: 'Tap a scene to play. Tap again after it settles.',
    interactionStages: ['Idle', 'Tap to play', 'Back to idle'],
    idleTitle: 'Contours and small gestures',
  },
};
