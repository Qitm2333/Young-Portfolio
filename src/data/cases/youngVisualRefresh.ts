import { Category, type ContentSection, type Language, type ProjectRecord } from '../../../types';

/** The case is ordinary project data; the HTML studies remain reusable content blocks. */
const copy = {
  zh: {
    title: 'Young 25 · A personal visual refresh',
    subtitle: '字体、插画与动效组成的一次拙趣实验。',
    description: '从规整的国际主义排版，走向更轻松、有好奇心的个人表达。以字体建立性格，用线形图标、人物插画和一点循环动作，让这个网站更像我。',
    role: '视觉方向、交互与动效设计 · 与 Codex 协作实现',
    tags: ['视觉语言', '字体与版式', 'SVG 插画', '动态设计'],
    opening: '保留秩序，也允许一点不规整',
    openingText: '25 岁这年，这次更新从视觉开始。我希望网站干净、容易阅读，也能留下个人的性格。参考喜茶对字体与人物的处理，逐步探索适合自己的线条、比例和节奏。原来的国际主义版本继续保留，新版本与它共用作品数据。',
    typeTitle: '01 / 字体先建立性格',
    typeText: 'Young 字标、页面标题和导航使用手写字体，正文使用安静、清晰的无衬线。英文标题采用 JaaamForHeytea，中文标题采用寒蝉手拙体。让手写字承担画面的表情，把长段阅读交给正文。',
    colorTitle: '02 / 让颜色有自己的工作',
    colorText: '页面以白色和墨色为主，淡黄色标记当前导航，绿色点到为止。插画允许加入灰蓝、赭红和纸黄色，但不把这些颜色铺满界面。留白也是视觉的一部分。',
    iconTitle: '03 / 从一组线形图标开始',
    iconText: '基础图标采用 64 × 64 画布、圆头圆角和 2.4 单位线宽。统一线条之外，还需要在小尺寸下检查轮廓与孔隙，通过视觉重心校准不同形状的重量。界面规范进一步区分图形尺寸与触控范围，并用文字、当前位置标记和键盘焦点构成清晰的导航状态。下面将已落地参数与触控设计建议分别展示，再集中陈列按项目题材绘制的小图形。',
    sceneTitle: '04 / 五页，五个小场景',
    sceneText: '出发、制作、阅读、生长、交谈，分别对应五个页面。人物没有五官，用姿势与道具传达动作；脚掌保留一点夸张，但不拖成过长的轮廓。横幅随容器宽高重新组合，手机上压低高度，保留两侧的小细节。',
    motionTitle: '05 / 给画面一点呼吸',
    motionText: '每个动作先有清楚的含义：快门、热气、招手、来信。再用三幅轻微偏移的轮廓制造抽帧质感，让循环保留停顿。文字和主要导航图标保持安静；离屏暂停，系统要求减少动态效果时显示静态画面。',
    applicationTitle: '06 / 同一套语言，落在不同屏幕上',
    applicationText: '桌面使用左侧导航，页面标题与 Home 统一对齐；手机采用页面名称与工具组成的轻量顶栏、底部导航和更扁的插画横幅。作品列表、联系入口和 Ask AI 都沿用同一套字体、线条与留白。',
    structureTitle: '设计可以继续生长，内容仍然有序',
    structureText: '这个案例本身也使用网站原有的项目结构：文字、图库、视频与 HTML 演示按顺序组合。切换网站风格时，作品内容不变，外层界面统一适配；案例中的字体和插画样张保留其设计原貌。后续截图与设计规范可以继续作为内容块补充。',
    sourceTitle: '参考与素材',
    sourceText: '视觉研究参考：喜茶品牌网站、tanqinghua.asia。JaaamForHeytea 与正文喜茶字体用于本地设计实验；中文标题为寒蝉手拙体。SVG 图标与插画在本项目中绘制，样张直接引用现役源文件。当前结果仍在迭代，已落地参数与探索中的造型原则分别记录。',
    captions: ['一份仍在生长的个人视觉语言。', '字体样张与页面共用标题参数。', '页面基础色来自共用设计参数。', '现役图标原稿，支持不同显示尺度。', '直接复用五页的插画与动作。', '可以暂停，观察动作与轮廓。'],
  },
  en: {
    title: 'Young 25 · A personal visual refresh',
    subtitle: 'A playful study in type, drawing, and motion.',
    description: 'Moving from a precise international style toward a quieter, more personal expression of curiosity. Handwritten type sets the character; line icons, small figures, and looping gestures bring it to life.',
    role: 'Visual direction, interaction & motion · Built with Codex',
    tags: ['Visual language', 'Typography', 'SVG illustration', 'Motion'],
    opening: 'Keep the order. Make room for the imperfect.',
    openingText: 'At 25, the refresh started with a visual question: how could a clean, readable portfolio feel more personal? HEYTEA’s type and figures informed the research, followed by experiments in line, proportion, and rhythm. The original international edition remains available, sharing the same project data.',
    typeTitle: '01 / Let type set the character',
    typeText: 'The Young wordmark, headings, and navigation use handwritten display type, paired with quiet sans-serif body text. JaaamForHeytea carries English headings; ChillZhuo carries Chinese headings. Expressive type gives the page a voice while the body remains comfortable to read.',
    colorTitle: '02 / Give each color a purpose',
    colorText: 'White and ink carry the page. Pale yellow marks the current navigation item, and green appears sparingly. Illustrations introduce dusty blue, terracotta, and paper yellow without spreading them across the whole interface. Open space is part of the composition.',
    iconTitle: '03 / Start with a family of line icons',
    iconText: 'The core icons share a 64 × 64 canvas, round caps and joins, and a 2.4-unit stroke. At small sizes, open gaps and readable silhouettes matter as much as consistent lines; optical balance keeps different shapes at a similar visual weight. The UI guidance distinguishes glyph size from touch area and uses labels, current-page marks, and keyboard focus to clarify navigation. Implemented values and proposed touch guidance are identified below, followed by the complete collection of project drawings.',
    sceneTitle: '04 / Five pages, five small scenes',
    sceneText: 'Exploring, making, reading, growing, and talking each belong to a page. Faceless figures communicate through posture and objects. The feet keep a little exaggeration without becoming long, awkward shapes. The banner recomposes with its container; a shallower mobile version reveals details at the edges.',
    motionTitle: '05 / Let the drawing breathe',
    motionText: 'Start with a readable gesture: a shutter, steam, a wave, a letter. Three slightly redrawn contours give it a held-frame texture, with pauses inside the loops. Reading and primary navigation remain quiet. Animation pauses offscreen and becomes still when reduced motion is requested.',
    applicationTitle: '06 / One language across different screens',
    applicationText: 'Desktop uses a left navigation column and a shared heading alignment. Mobile uses a light page-label header, bottom navigation, and a shallow illustrated banner. Project lists, contact links, and Ask AI use the same type, line, and spacing language.',
    structureTitle: 'A growing design, an organized collection',
    structureText: 'This case uses the existing project structure: text, galleries, video, and HTML studies arranged as content blocks. Switching the website edition adapts the surrounding interface while the case remains the same. The design specimens retain their own visual identity. Screenshots and further guidelines can be added as more blocks.',
    sourceTitle: 'References and materials',
    sourceText: 'Visual research: the HEYTEA brand website and tanqinghua.asia. JaaamForHeytea and HEYTEA body type are local design-study materials; Chinese headings use ChillZhuo. SVG icons and illustrations were drawn in this project and the studies reuse their current source files. The work is still evolving; implemented parameters are kept separate from ongoing drawing experiments.',
    captions: ['A personal visual language, still growing.', 'Type specimens share the implemented heading parameters.', 'Base colors come from the shared design foundations.', 'The current icon sources, at different reading sizes.', 'The same illustrations and gestures used across five pages.', 'Pause the study to look at gestures and contours.'],
  },
};

function sections(language: Language): ContentSection[] {
  const c = copy[language];
  const embed = (id: string, title: string, index: number): ContentSection => ({ type: 'embed', title, embedId: id, caption: c.captions[index], hideTitle: true });
  const text = (title: string, content: string): ContentSection => ({ type: 'text', title, content });
  return [
    text(c.opening, c.openingText),
    text(c.typeTitle, c.typeText), embed('young-typography', c.typeTitle, 1),
    text(c.colorTitle, c.colorText), embed('young-palette', c.colorTitle, 2),
    text(c.iconTitle, c.iconText), embed('young-icons', c.iconTitle, 3),
    text(c.sceneTitle, c.sceneText), embed('young-illustrations', c.sceneTitle, 4),
    text(c.motionTitle, c.motionText), embed('young-motion', c.motionTitle, 5),
    text(c.applicationTitle, c.applicationText),
    {
      type: 'gallery', title: language === 'zh' ? '页面应用' : 'In use', hideTitle: true, layout: 'full',
      images: ['project-assets/young-visual-refresh/desktop-zh.webp', 'project-assets/young-visual-refresh/mobile-zh.webp'],
    },
    text(c.structureTitle, c.structureText),
    text(c.sourceTitle, c.sourceText),
  ];
}

export const YOUNG_VISUAL_REFRESH: ProjectRecord = {
  id: 'young-visual-refresh',
  common: { category: Category.GRAPHIC, image: 'project-assets/young-visual-refresh/cover.webp', date: '2026-11', websiteUrl: '#/home' },
  zh: { title: copy.zh.title, subtitle: copy.zh.subtitle, description: copy.zh.description, role: copy.zh.role, tags: copy.zh.tags, sections: sections('zh') },
  en: { title: copy.en.title, subtitle: copy.en.subtitle, description: copy.en.description, role: copy.en.role, tags: copy.en.tags, sections: sections('en') },
};
