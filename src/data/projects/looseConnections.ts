import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  id: 'loose-connections',
  common: {
    tagIds: ['graphic', 'motion', 'dev', 'visual-language', 'svg', 'creative-tools'],
    image: 'project-assets/loose-connections/cover.webp',
    date: '2026-12',
    resourceIds: ['loose-connections-playground'],
  },
  zh: {
    title: '松散的联结',
    subtitle: 'Loose Connections · 生成式平面动效实验',
    description: '一条柔软的线，几串悬浮的抽象图形。蓝红绿油墨、独立转面、柔和投影与前后层级，让平面图形多出一层空间。',
    role: '视觉设计 / 创意编程',
    sections: [
      { type: 'embed', title: '一点联结，一点自由', embedId: 'loose-connections-playground', hideTitle: true, caption: '拖动圆点拨动一阵风，调节空间层级；点击卡纸重新组合。' },
      { type: 'text', title: '让形状自己找到节奏', content: '把概念图里的曲线当作一根柔软的线，彩色图形串联在上面。线条起伏，每一节图形带着不同的延迟和惯性，既有联结，也留一点自由。\n\n随风、波浪、呼吸，三种运动对应不同的节奏。切换色彩、调节速度与起伏，或者重新组合整幅画面。手机上收成三串，让小画面也有留白。切换到平面印刷版比较，也可以把空间中的瞬间保存为 PNG，或导出 SVG 继续编辑。' },
    ],
  },
  en: {
    title: 'Loose Connections',
    subtitle: 'A generative graphic motion playground',
    description: 'A soft thread carries abstract graphic forms through depth. Blue, red and green ink, individual rotations and gentle shadows give graphic forms a little room.',
    role: 'Visual design / Creative coding',
    sections: [
      { type: 'embed', title: 'A little structure. A little freedom.', embedId: 'loose-connections-playground', hideTitle: true, caption: 'Drag a dot to stir the air. Click a shape to find another combination.' },
      { type: 'text', title: 'Let the shapes find their rhythm', content: 'The curve becomes a soft thread carrying strings of colorful shapes. As it moves, each link follows with its own delay and inertia. A little structure, with room to move.\n\nBreeze, Wave and Breathe offer three rhythms. Change the palette, adjust the tempo and amplitude, or remix the composition. On a phone, three strands give the shapes room to breathe. Save a moment as an editable SVG to keep exploring it as a graphic.' },
    ],
  },
};
export default project;
