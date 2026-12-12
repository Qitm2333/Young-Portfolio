import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  id: 'loose-connections',
  common: {
    tagIds: ['graphic', 'motion', 'dev', 'visual-language', 'svg', 'creative-tools'],
    image: 'project-assets/loose-connections/cover.webp',
    date: '2026-12',
    resourceIds: ['loose-connections-playground', 'loose-connections-motion-edition'],
  },
  zh: {
    title: '松散的联结',
    subtitle: 'Loose Connections · 生成式平面动效实验',
    description: '从悬挂的抽象图形，到自由聚散的色块与字母拼贴。用同一套形状，在两种画幅里探索涌流、环游、越界与相切。',
    role: '视觉设计 / 创意编程',
    sections: [
      { type: 'embed', title: '一点联结，一点自由', embedId: 'loose-connections-playground', hideTitle: true, caption: '在悬挂练习与自由构成之间切换，尝试不同画幅、色彩和文字拼贴。' },
      { type: 'text', title: '让形状自己找到节奏', content: '把概念图里的曲线当作一根柔软的线，彩色图形串联在上面。线条起伏，每一节图形带着不同的延迟和惯性，既有联结，也留一点自由。\n\n随风、波浪、呼吸，三种运动对应不同的节奏。切换色彩、调节速度、挂点起伏与风力，或者重新组合整幅画面。两种画幅均保留五串图形，3:4 竖版整体缩小并下移，顶部留出排版空间。背景承载渐变、网点与颗粒，图形保持干净的纯色。在第二组实验里，形状脱离挂饰的排列，形成斜向涌流、环形留白、局部出框和色块相切的构图。「相切」用微小位移和轻转保留静态组合的张力。LOOSE、FREE、PLAY 的几何字母拆开、旋转、交叠，让文字也成为画面的一部分。' },
    ],
  },
  en: {
    title: 'Loose Connections',
    subtitle: 'A generative graphic motion playground',
    description: 'From hanging abstract forms to free compositions of color and cut-out lettering. One graphic language explores currents, open loops and oversized crops across two poster formats.',
    role: 'Visual design / Creative coding',
    sections: [
      { type: 'embed', title: 'A little structure. A little freedom.', embedId: 'loose-connections-playground', hideTitle: true, caption: 'Switch between Hanging Forms and Free Compositions; explore two formats, color palettes and cut-out lettering.' },
      { type: 'text', title: 'Let the shapes find their rhythm', content: 'The curve becomes a soft thread carrying strings of colorful shapes. As it moves, each link follows with its own delay and inertia. A little structure, with room to move.\n\nBreeze, Wave and Breathe offer three rhythms. Change the palette, adjust the tempo, hanging height variation and wind independently, or remix the composition. Both formats retain five strands; the 3:4 portrait uses smaller forms positioned lower to leave space above. Gradients, halftone and grain stay in the background; the shapes remain solid colors. The second study frees the forms into diagonal currents, open loops and oversized crops. LOOSE, FREE and PLAY become geometric letter collages, with each letter tilted, layered and gently moving.' },
    ],
  },
};
export default project;
