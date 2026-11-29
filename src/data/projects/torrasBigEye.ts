import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  id: 'torras-big-eye',
  common: { tagIds: ['uiux', 'motion', 'embedded'], image: 'project-assets/torras-big-eye/cover.webp' },
  zh: {
    title: '大眼仔 · 智能屏显充电器', subtitle: '让一次充电，有状态，也有性格',
    description: '这是我加入 TORRAS 后参与的第一个产品。我的工作围绕小小的圆形屏幕展开：屏显交互、UI 与动效，让充电状态可以被理解，也让一件日常工具有一点自己的性格。',
    role: '屏显交互、UI 与动效设计',
    sections: [
      { type: 'gallery', title: '大眼仔产品外观', hideTitle: true, layout: 'full', images: ['project-assets/torras-big-eye/hero.webp'] },
      { type: 'text', title: '01 / 一块屏幕，两种期待', content: '充电器平时很少被主动关注。只有充得慢、怀疑没有连上，或者想确认状态时，人们才会看向它。加入屏幕后，产品既需要回答“现在充得怎么样”，也有机会建立不同于普通电源适配器的情绪感受。\n\n大眼仔把一双眼睛放进圆形屏幕里。对我来说，关键是让表情、参数与触控反馈形成同一套体验：需要信息时能读到，随手互动时有回应，日常摆着时也足够安静。我的工作聚焦于屏显交互、UI 与动效，把状态关系、视觉信息与播放节奏放在一起考虑。' },
      { type: 'embed', title: '02 / 从产品位置，看屏幕的价值', embedId: 'torras-big-eye-market' },
      { type: 'text', title: '03 / 为扫一眼而设计', content: '桌面插排、墙面插座，都会改变人看屏幕的距离和角度。圆屏可用空间有限，如果把功率、电压、电流和设备信息全部平铺，读数就会变成一项额外任务。\n\n这一类界面需要明确区分常驻信息与主动查看的信息。大数值、单位和次级说明建立稳定的层级；表情承担待机时的识别，参数承担有疑问时的解释。动效则负责连接这些状态，让人知道变化发生了，而不是把每一次变化都变成表演。' },
      { type: 'gallery', title: '圆屏与硬件的关系', hideTitle: true, layout: 'full', images: ['project-assets/torras-big-eye/construction.webp'] },
      { type: 'embed', title: '04 / 从状态变化，到一个有回应的角色', embedId: 'torras-big-eye-interaction' },
      { type: 'text', title: '实机状态', hideTitle: true, content: '下图来自充电头网的拽拽紫实机评测，依次展示识别、充电读数、参数与表情。作为公开可见的状态参考，图片保留原始屏幕内容；该配色独有的百宝袋玩法不在这里展开。' },
      { type: 'gallery', title: '识别、充电、参数与表情：拽拽紫实机', hideTitle: true, layout: 'grid-2', images: ['project-assets/torras-big-eye/recognition.webp', 'project-assets/torras-big-eye/charging.webp', 'project-assets/torras-big-eye/parameters.webp', 'project-assets/torras-big-eye/expression.webp'] },
      { type: 'text', title: '05 / 小屏动效的取舍', content: '表情需要在很少的视觉元素里传达差异。眼睛的开合、视线与停顿，比增加大量装饰更有效；短促的触控反馈，也应当与连接识别、参数展示保持不同的节奏。\n\n工程交付时，值得一起校对的是画面边界、循环接缝、触发条件与状态优先级。连接状态变化如果发生在表情播放中，哪个状态先出现、结束后回到哪里，都属于体验的一部分。这些也是后续展示实际方案与动效稿时，会重点展开的内容。' },
      { type: 'text', title: '06 / 下一步，把体验放回真实场景验证', content: '后续验证会优先看三件事：不额外解释时，用户能否确认正在充电；不同距离与摆放方向下，能否找到并读懂主要参数；趣味互动之后，是否仍清楚当前状态。\n\n可以用任务完成情况、读数耗时、误触与状态误解记录来比较方案，再结合真实设备检查动画衔接与像素表现。这些观察将为后续方案对比和细节迭代提供依据。' },
      { type: 'embed', title: '07 / 产品资料与参考', embedId: 'torras-big-eye-sources' },
    ],
  },
  en: {
    title: 'Big Eye · Smart Display Charger', subtitle: 'Charging with status, and a little character',
    description: 'My first product after joining TORRAS. I worked on screen interaction, UI and motion for its small circular display, making charging status understandable while giving an everyday tool a character of its own.',
    role: 'Screen interaction, UI and motion design',
    sections: [
      { type: 'gallery', title: 'Big Eye product', hideTitle: true, layout: 'full', images: ['project-assets/torras-big-eye/hero.webp'] },
      { type: 'text', title: '01 / One screen, two expectations', content: 'A charger usually stays outside our attention until charging seems slow, a connection looks uncertain, or we want to check its status. Adding a screen creates two opportunities: explain what is happening and give the object an emotional presence.\n\nBig Eye places a pair of eyes inside a circular display. My focus was screen interaction, UI and motion: information when it is needed, a response to a casual interaction, and a quiet presence the rest of the time. My work brought screen states, visual hierarchy and playback timing into the same interaction problem.' },
      { type: 'embed', title: '02 / The product position and the role of the screen', embedId: 'torras-big-eye-market' },
      { type: 'text', title: '03 / Design for a glance', content: 'A desk power strip and a wall socket create different viewing distances and angles. With limited circular space, presenting power, voltage, current and device information at equal weight would turn a glance into a reading task.\n\nThis kind of interface needs a distinction between ambient information and details requested intentionally. Values, units and secondary labels need a stable hierarchy. Expressions give standby a recognizable identity; parameters explain the charging process. Motion connects those states without making every change a performance.' },
      { type: 'gallery', title: 'The display within the hardware', hideTitle: true, layout: 'full', images: ['project-assets/torras-big-eye/construction.webp'] },
      { type: 'embed', title: '04 / From changing states to a responsive character', embedId: 'torras-big-eye-interaction' },
      { type: 'text', title: 'On-device states', hideTitle: true, content: 'The following photographs from ChargerLAB’s purple-variant review show recognition, charging readings, parameters and expression. They retain the original display content as public state references. Toolbox features exclusive to that color variant are outside this case.' },
      { type: 'gallery', title: 'Recognition, charging, parameters and expression: purple variant', hideTitle: true, layout: 'grid-2', images: ['project-assets/torras-big-eye/recognition.webp', 'project-assets/torras-big-eye/charging.webp', 'project-assets/torras-big-eye/parameters.webp', 'project-assets/torras-big-eye/expression.webp'] },
      { type: 'text', title: '05 / Motion decisions on a small display', content: 'Expressions need to differ with very few elements. Eye opening, gaze and pauses can say more than added decoration. Brief touch responses also need a rhythm distinct from connection recognition and parameter reading.\n\nFrame boundaries, loop seams, triggers and state priorities all deserve review with engineering. If the charging state changes during an expression, which state interrupts and where playback returns are interaction decisions. Actual design proposals and motion assets will allow a deeper account of those decisions later.' },
      { type: 'text', title: '06 / Next: validate in the real setting', content: 'The next evaluation should test whether people can confirm charging without explanation, locate and read the main parameters at different distances and orientations, and still understand the state after a playful interaction.\n\nTask completion, reading time, accidental inputs and state misunderstandings can help compare alternatives. Hardware review then checks animation continuity and pixel rendering. These observations would guide subsequent comparisons and refinements.' },
      { type: 'embed', title: '07 / Product references', embedId: 'torras-big-eye-sources' },
    ],
  },
};
export default project;
