import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  id: 'torras-little-ice',
  common: { tagIds: ['uiux', 'motion', 'embedded'], image: 'project-assets/torras-little-ice/cover.webp', resourceIds: ['little-ice-hex-flow', 'little-ice-playground', 'little-ice-design-lab', 'little-ice-inline-notes', 'little-ice-motion-edition', 'little-ice-christmas-edition'] },
  zh: {
    title: '小冰块 Vision · 隐藏屏充电器', subtitle: '让信息，从材质里浮现',
    description: '小冰块是我在 TORRAS 参与的屏显产品之一。我负责屏显交互、UI 与动效。与一个独立的黑色屏幕窗口不同，Vision 把显示藏进通透的机身里，让材质、光和信息共同构成体验。',
    role: '屏显交互、UI 与动效设计',
    sections: [
      { type: 'gallery', title: '小冰块 Vision 产品外观', hideTitle: true, layout: 'full', images: ['project-assets/torras-little-ice/hero.webp'] },
      { type: 'text', title: '01 / 屏幕藏起来之后', content: '隐藏屏让产品在熄屏时更完整，也把一个新的问题带进了设计：信息穿过外壳之后，还剩下多少清晰度？通透材质、表面高光、环境背景与屏幕亮度，都可能改变同一张 UI 的实际观感。\n\n我的工作围绕屏显交互、UI 与动效展开。这个产品适合从“实体表面也是界面的一部分”来理解：设计不只发生在像素里，还发生在光线经过材料、被用户看到的整条路径中。' },
      { type: 'embed', title: '02 / 隐藏屏，在同类产品中的位置', embedId: 'torras-little-ice-market' },
      { type: 'text', title: '03 / 先读懂，再感受细节', content: '充电中的信息不是越多越好。用户往往先关心是否连接、当前输出如何，再决定要不要看设备和模式信息。小冰块公开产品图里的识别信息与功率读数，也说明了屏幕承担的是确认与解释的工作。\n\n在这样的硬件条件下，主要数值需要足够明确，次级信息需要克制。字重太细可能被材质吃掉，细碎装饰可能变成光斑；颜色除了区分状态，也必须在不同外壳和背景中维持可读性。' },
      { type: 'gallery', title: '隐藏屏与透明外壳', hideTitle: true, layout: 'full', images: ['project-assets/torras-little-ice/display.webp'] },
      { type: 'embed', title: '04 / 识别、读数与状态解释', embedId: 'torras-little-ice-interaction' },
      { type: 'text', title: '公开显示画面', hideTitle: true, content: '品牌产品展示图的两处局部：设备识别与充电读数。这里保留原始屏显内容，用于观察信息层级；图片属于产品渲染图，真机对照将在后续补充。' },
      { type: 'gallery', title: '品牌展示图局部：设备识别与充电读数', hideTitle: true, layout: 'grid-2', images: ['project-assets/torras-little-ice/recognition.webp', 'project-assets/torras-little-ice/readout.webp'] },
      { type: 'text', title: '05 / 把硬件限制带进动效', content: '隐藏屏上的过渡需要照顾信息什么时候真正变得可读。淡入得太慢，会让识别过程显得拖沓；变化得太密，又会让屏幕一直闪动。参数更新也应与布局稳定性一起考虑，避免数字变化带动整行信息跳动。\n\n后续补充实际方案时，我会把画面层级、状态转场和真机对照放在一起展示：同一张界面在电脑上和穿过外壳后有什么差别，哪些细节为材料和显示效果作出了调整。' },
      { type: 'text', title: '06 / 下一步，验证真实的可读性', content: '验证应覆盖明亮桌面、偏暗环境、正面与斜视等条件，并使用实际机身，而不是只看屏幕截图。重点记录连接状态识别、主要功率读数和模式理解是否准确。\n\n动效则需要检查开始显示的等待感、参数变化的稳定性与循环舒适度。把任务结果、误读情况和主观感受放在一起，可以比较不同方案在真实使用中的差异。' },
      { type: 'embed', title: '07 / 产品资料与参考', embedId: 'torras-little-ice-sources' },
    ],
  },
  en: {
    title: 'Little Ice Vision · Concealed Display Charger', subtitle: 'Information emerging through the material',
    description: 'One of the display products I worked on at TORRAS, covering screen interaction, UI and motion. Instead of a separate black display window, Vision conceals information within a translucent body, bringing material, light and interface together.',
    role: 'Screen interaction, UI and motion design',
    sections: [
      { type: 'gallery', title: 'Little Ice Vision product', hideTitle: true, layout: 'full', images: ['project-assets/torras-little-ice/hero.webp'] },
      { type: 'text', title: '01 / When the screen is concealed', content: 'A hidden display keeps the object visually coherent when off, but introduces a practical question: how much clarity remains after the information passes through the shell? Material transmission, highlights, surroundings and screen brightness can all change how the same UI appears.\n\nMy role covered screen interaction, UI and motion. This product is a useful way to consider the physical surface as part of the interface. Design extends beyond pixels to the path light takes through the material before someone sees it.' },
      { type: 'embed', title: '02 / Where a concealed display fits', embedId: 'torras-little-ice-market' },
      { type: 'text', title: '03 / Understanding before detail', content: 'More charging information does not automatically help. People may first want to confirm a connection and see output, then decide whether to inspect the device or mode. Recognition and wattage in the public product images illustrate the screen’s role in confirmation and explanation.\n\nThe primary value needs clear emphasis and secondary information needs restraint. Thin type can disappear through the shell, fine decoration can become visual noise, and color must retain legibility across enclosure colors and surroundings.' },
      { type: 'gallery', title: 'The concealed screen and translucent shell', hideTitle: true, layout: 'full', images: ['project-assets/torras-little-ice/display.webp'] },
      { type: 'embed', title: '04 / Recognition, readings and interpretation', embedId: 'torras-little-ice-interaction' },
      { type: 'text', title: 'Published display imagery', hideTitle: true, content: 'Two details from the brand’s product renders: device recognition and charging readout. Original screen content is retained for examining information hierarchy. These are rendered product images; on-device comparisons will follow.' },
      { type: 'gallery', title: 'Product-render details: device recognition and charging readout', hideTitle: true, layout: 'grid-2', images: ['project-assets/torras-little-ice/recognition.webp', 'project-assets/torras-little-ice/readout.webp'] },
      { type: 'text', title: '05 / Bring hardware into motion decisions', content: 'A transition on a concealed display must account for when information actually becomes legible. A slow fade can make recognition feel delayed; frequent changes can make the product feel restless. Parameter updates also need to preserve layout stability.\n\nActual proposals will be presented alongside on-device comparisons: how an interface differs from its desktop preview and which adjustments respond to the shell and display. Hierarchy, transitions and material effects should be evaluated together.' },
      { type: 'text', title: '06 / Next: evaluate real legibility', content: 'Evaluation should include bright and dim settings, frontal and angled views, using the actual enclosure. Key tasks are recognizing the connection, reading the main wattage and understanding the charging mode.\n\nMotion review should examine perceived waiting time, stable parameter updates and comfortable loops. Task results, misreadings and subjective impressions would help compare alternatives in real use.' },
      { type: 'embed', title: '07 / Product references', embedId: 'torras-little-ice-sources' },
    ],
  },
};
export default project;
