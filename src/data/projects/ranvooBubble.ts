import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  id: 'ranvoo-bubble',
  common: { tagIds: ['uiux', 'motion', 'embedded'], image: 'project-assets/ranvoo-bubble/cover.webp', websiteUrl: 'https://cn.ranvoo.com/ppz/' },
  zh: {
    title: '泡泡仔 · 喷气电动牙刷 SPA3', subtitle: '每天两分钟，都有小回应',
    description: '从充电器到每天拿起的牙刷，我继续尝试让小屏幕成为产品有性格的一部分。在锐舞泡泡仔项目中，我参与屏显交互、UI 与动效设计，让拿起、刷牙和结束有不同的反馈节奏。',
    role: '屏显交互、UI 与动效设计',
    sections: [
      { type: 'gallery', title: '泡泡仔的日常使用场景', hideTitle: true, layout: 'full', images: ['project-assets/ranvoo-bubble/scene.webp'] },
      { type: 'text', title: '01 / 从一个功能，到每天的小习惯', content: '牙刷的核心工作很明确，屏幕却不必只承担菜单。泡泡仔尝试把角色放进日常护理：拿起时醒来，摇晃时回应，刷满两分钟后给一个小彩蛋。它的趣味发生在一件反复发生的小事里。\n\n我参与的是屏显交互、UI 与动效设计。我的关注点是屏幕如何与使用节奏配合：把角色的性格、状态提示与动作反馈连接起来。' },
      { type: 'embed', title: '02 / 市场在升级，体验如何被感知', embedId: 'ranvoo-bubble-market' },
      { type: 'text', title: '03 / 不让角色打断刷牙', content: '和坐在电脑前操作不同，刷牙时用户通常不会一直盯着屏幕。手在移动，环境里有水和泡沫，视线可能落在镜子里。界面需要减少主动阅读和复杂操作，把有限的注意力留给刷牙本身。\n\n因此，开始与结束适合承载更鲜明的情绪，过程中则需要简单稳定的时间与状态。角色的价值是让重复的动作有一点期待，不能靠增加观看负担来证明它的存在。' },
      { type: 'gallery', title: '计时与角色反馈', hideTitle: true, layout: 'grid-2', images: ['project-assets/ranvoo-bubble/timer.webp', 'project-assets/ranvoo-bubble/character.webp'] },
      { type: 'embed', title: '04 / 把一次使用，组织成有起落的节奏', embedId: 'ranvoo-bubble-interaction' },
      { type: 'text', title: '05 / 有性格，也需要一致的规则', content: '一个角色需要在不同状态里保持一致：表情可以夸张，识别特征不能丢；回应可以随机，任务反馈不能含糊。拿起、摇晃与计时完成是不同的触发，动画强度和停留时间也应服务于各自的目的。\n\n值得继续展开的是角色表情表、动效节奏、循环与一次性反馈的区别，以及异常与任务状态如何覆盖趣味表现。真实动效稿和设备录像补齐后，可以把这些决策与最终产品逐一对照。' },
      { type: 'text', title: '06 / 下一步，区分“喜欢”与“真的有帮助”', content: '后续验证可以分别观察：用户是否理解开始与完成；两分钟计时是否清楚；彩蛋是否带来期待；连续多天后，互动仍有趣还是已经打扰。喜欢角色和完成刷牙任务，需要分开记录。\n\n这可以通过短期任务观察和连续使用日记相互补充，再检查误触、看屏时机与完成反馈理解。后续会用实际观察与使用记录，继续检验角色体验与日常任务的关系。' },
      { type: 'gallery', title: '角色进入日常', hideTitle: true, layout: 'full', images: ['project-assets/ranvoo-bubble/collection.webp'] },
      { type: 'embed', title: '07 / 产品资料与参考', embedId: 'ranvoo-bubble-sources' },
    ],
  },
  en: {
    title: 'Bubble · SPA3 Air-Jet Toothbrush', subtitle: 'A little response, every two minutes',
    description: 'From chargers to a daily toothbrush, I continued exploring how a small screen can give a product character. On RANVOO Bubble, I worked on screen interaction, UI and motion, shaping distinct rhythms for picking up, brushing and finishing.',
    role: 'Screen interaction, UI and motion design',
    sections: [
      { type: 'gallery', title: 'Bubble in a daily setting', hideTitle: true, layout: 'full', images: ['project-assets/ranvoo-bubble/scene.webp'] },
      { type: 'text', title: '01 / From a function to a daily ritual', content: 'A toothbrush has a clear functional task, while its screen can do more than hold a menu. Bubble adds a character to the routine: wake when picked up, respond to a shake and offer a small surprise after two minutes. Playfulness becomes part of something people repeat each day.\n\nMy role covered screen interaction, UI and motion. My focus was the relationship between display and routine: connecting character, status information and motion feedback.' },
      { type: 'embed', title: '02 / A changing market, a perceptible experience', embedId: 'ranvoo-bubble-market' },
      { type: 'text', title: '03 / Keep the character from interrupting brushing', content: 'Brushing is different from sitting at a computer. Hands move, water and foam are present, and attention may be directed at a mirror. The interface needs to minimize deliberate reading and complex input, leaving attention for the brushing task.\n\nThe beginning and ending can carry stronger emotion; the routine itself benefits from simple, stable time and state information. A character should add anticipation to repetition without demanding more watching.' },
      { type: 'gallery', title: 'Timer and character feedback', hideTitle: true, layout: 'grid-2', images: ['project-assets/ranvoo-bubble/timer.webp', 'project-assets/ranvoo-bubble/character.webp'] },
      { type: 'embed', title: '04 / Give the routine a beginning, middle and end', embedId: 'ranvoo-bubble-interaction' },
      { type: 'text', title: '05 / Character needs consistent rules', content: 'Expressions can be exaggerated while keeping the character recognizable. Playful responses can vary, while task feedback remains unambiguous. Pick-up, shake and timer completion are different triggers; animation intensity and dwell should serve each purpose.\n\nThe next layer of the case will examine expression families, timing, loops versus one-shot responses, and how task or exception states take priority. Actual motion files and device footage will make those decisions possible to compare with the shipped product.' },
      { type: 'text', title: '06 / Next: distinguish enjoyment from usefulness', content: 'Evaluation can separate understanding of start and completion, timer clarity, anticipation of the surprise, and whether the interaction stays enjoyable over repeated days. Liking a character and completing a brushing task need separate observations.\n\nShort task sessions and a multi-day diary could reveal accidental inputs, viewing moments and interpretations of completion. Observed behavior and usage records would help evaluate the relationship between character experience and the daily task.' },
      { type: 'gallery', title: 'Character in an everyday object', hideTitle: true, layout: 'full', images: ['project-assets/ranvoo-bubble/collection.webp'] },
      { type: 'embed', title: '07 / Product references', embedId: 'ranvoo-bubble-sources' },
    ],
  },
};
export default project;
