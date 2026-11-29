import { type ContentSection, type Language, type ProjectRecord } from '../../../types';

/** A concise case; full trials and calibration tools remain project-owned resources. */
const copy = {
  zh: {
    title: 'Young 25 · A personal visual refresh',
    subtitle: '字体、插画与动效组成的一次拙趣实验。',
    description: '从规整的国际主义排版，走向更轻松、有好奇心的个人表达。以字体建立性格，用线形图标、人物插画和一点循环动作，让这个网站更像我。',
    role: '视觉方向、交互与动效设计 · 与 Codex 协作实现',
    opening: '保留秩序，也允许一点不规整',
    openingText: '25 岁这年，我想让网站更像自己：干净、容易阅读，也有一点不太规矩的好奇心。从喜茶的字体与人物获得启发，反复试验字的轻重、人物的比例和动作的节奏，再把这套视觉语言延展到网页。原来的国际主义版本继续保留，两种风格共用作品数据。',
    typeTitle: '01 / 字体先建立性格',
    typeText: '中文标题最终选定福芦灵感喝茶体，英文保留 JaaamForHeytea；正文使用 Heytea Sans 与竹子黑。手写字负责性格，长段阅读与项目标题交给清晰的无衬线。\n\n喝茶体原来的墨色略重，我先整体减轻笔画，再以「你好」为参照校准偏轻的常用字。下面展示正式使用的字形与参数，标题和导航也读取同一份设置。候选字体、逐字滑块与语境对照都保留在项目的「实验与延展」中。',
    colorTitle: '02 / 让颜色有自己的工作',
    colorText: '白色留出空间，墨色承担阅读，淡黄色标记当前位置，绿色只点一点。灰蓝、赭红和纸黄色留在插画里，让颜色参与叙事，也给页面留出呼吸的地方。',
    iconTitle: '03 / 小图形，也要有一套秩序',
    iconText: '基础图标从 64 × 64 画布和 2.4 单位线宽出发，统一圆头、圆角和开放的轮廓。小尺寸先看孔隙与轮廓，再通过重心与留白平衡不同形状的视觉重量。\n\n规范区分实际图形与触控范围，示范导航的常态、当前位置和键盘焦点。项目图形则各自回应作品的题材，在统一笔触里保留区别。以下分别标注已落地参数与触控设计建议。',
    characterTitle: '04 / 小人，靠姿态被记住',
    characterText: '小而不规则的头、宽松的衣身、简短的脚，构成人物的基本比例。去掉五官、手指和细碎衣褶，把识别性交给轮廓和姿态。\n\n从普通的推、拉，走到倒立看画、从图片里垂钓、缝起边框，甚至把自己放成风筝。动作要大胆，但支点要可信。三幅独立插画与十六种人物姿态在这里集中展示；从首页撤下的图稿也保留为研究记录。',
    motionTitle: '05 / 从一根线，到三秒钟的小故事',
    motionText: '同一套人物进入横向场景：出发、制作、生长、交谈。地图边缘、山峰和折痕都带一点起伏，环境与人物使用相同的手绘笔触。手机把横幅压低到 68–80px，保留两侧细节。早期的阅读场景仍留在独立研究页。\n\n常态只保留小动作，三幅略有差异的轮廓交替出现。点击后，先抽帧描线，再逐渐填色：Home 画出山景，Work 的几何图形飞出又归位，Explore 长出小花园，Contact 沿电话线传话并收到回应。约三秒后回到微循环。\n\n鼠标、触屏和键盘共用播放入口，连续点击不叠加。图形在自己的图层里活动，画布和正文保持稳定；离屏暂停，减少动态效果时简化为线稿显现。下方可直接点击体验，也可单独暂停图标的微循环。',
    widgetTitle: '06 / 让图片在文字旁边发生',
    widgetText: '首页从现在的工作讲起，经过动效、第一份工作、持续探索与开发工具，最后落到生活。图片在文字提到作品时出现，直接展示实物、封面或功能界面；横竖比例与错位排列形成拼贴，不再加一层重复标题。\n\n小人依附图片的角与边，用脚掌、手或绳线找到支点。每次进入首页重新组合，同页尽量不重复，阅读与切换语言时保持当前姿态。悬停或键盘聚焦时，图片、边框与人物一起轻微抬起，人物再做出自己的回应。\n\n以下固定呈现两组真实应用，专门观察人物与图片的关系；前一章负责动作演示。桌面与手机共用项目引用、图片选择和人物锚点。',
    applicationTitle: '07 / 同一套语言，落在不同屏幕上',
    applicationText: '桌面以左侧导航和统一的标题对齐建立秩序，手机留下轻量顶栏、底部导航和扁一些的插画。Work 与 Explore 的筛选都保持单行，窄屏横向滑动。\n\n页面标题与导航使用手写字，作品列表、项目内文和长案例目录使用无衬线。手机省去横幅下方重复的大标题，左上角页名连点两次即可切换风格。两套界面保留各自的排版，共用内容与项目结构。以下是当前版本的实际页面。',
    sourceTitle: '参考与延展',
    sourceText: '视觉研究参考喜茶品牌网站与 tanqinghua.asia。英文标题 JaaamForHeytea 与正文喜茶字体用于设计实验；中文标题为用户提供的福芦灵感喝茶体，保留字体原始版权信息，来源标注不代表开源授权。SVG 图标与插画在本项目中绘制。\n\n完整字体候选、逐字校准、五幅场景与 VibeDesign 动态图版，统一收录在本项目的「实验与延展」。正文展示当前方案，实验页保留过程与工具，方便继续迭代。',
    captions: { typography: '福芦灵感喝茶体与正式字重校准；字体、字号和参数跟随现役实现。', palette: '页面基础色来自共用设计参数。', icons: '基础图标、使用规范与各项目的小图形。', motion: '点击场景体验三秒演绎；下方图标微循环可单独暂停。', characters: '三幅独立插画与十六种人物姿态。', widgets: '实际项目素材与固定人物组合，静态呈现拼贴关系。' },
  },
  en: {
    title: 'Young 25 · A personal visual refresh',
    subtitle: 'A playful study in type, drawing, and motion.',
    description: 'Moving from a precise international style toward a quieter, more personal expression of curiosity. Handwritten type sets the character; line icons, small figures, and looping gestures bring it to life.',
    role: 'Visual direction, interaction & motion · Built with Codex',
    opening: 'Keep the order. Make room for the imperfect.',
    openingText: 'At 25, I wanted a portfolio that felt more like me: clean, readable, and a little curious. HEYTEA’s type and figures prompted experiments in ink weight, proportion, and movement, followed by applications across the website. The original international edition remains available; both editions share the same project data.',
    typeTitle: '01 / Let type set the character',
    typeText: 'FuluHecha is the final choice for Chinese headings, paired with JaaamForHeytea for English. Heytea Sans and ZhuZiHei carry body text. Handwriting sets the character; clear sans-serif type supports long reading and project titles.\n\nThe Chinese face initially felt too heavy. A light optical trim reduced its ink density, followed by individual corrections for lighter glyphs against the reference 你好. These specimens use the same font and settings as the live headings and navigation. Typeface candidates, individual sliders, and contextual previews remain in Studies & extensions.',
    colorTitle: '02 / Give each color a purpose',
    colorText: 'White makes room, ink carries the reading, pale yellow marks the current page, and green appears sparingly. Dusty blue, terracotta, and paper yellow stay within the illustrations, adding colour to a story while leaving the page open.',
    iconTitle: '03 / A little order in the small drawings',
    iconText: 'Core icons start with a 64 × 64 canvas and a 2.4-unit stroke, round caps, round joins, and open outlines. At small sizes, gaps and silhouettes come first; optical balance gives different shapes a similar visual weight.\n\nThe guidance distinguishes drawing size from touch area and shows default, current-page, and keyboard-focus states. Each project drawing responds to its subject while sharing the same line language. Implemented values and proposed touch guidance are identified separately.',
    characterTitle: '04 / A character remembered by its pose',
    characterText: 'A small irregular head, loose clothing, and short feet set the proportions. Faces, fingers, and tiny folds are left out so the silhouette and gesture can do the work.\n\nOrdinary pushing and pulling gave way to handstands on pictures, fishing from an image, mending a frame, and becoming a kite. The pose can be bold; its point of support should still make sense. Three standalone illustrations and all sixteen widget poses are collected here, including drawings that have since left the homepage.',
    motionTitle: '05 / From a line to a three-second story',
    motionText: 'The figures inhabit four panoramic scenes: exploring, making, growing, and talking. Paper edges, peaks, and folds use uneven curves to share the figures’ drawn quality. Mobile banners become a shallow 68–80px strip that keeps details at the edges. The earlier reading scene remains in the standalone study.\n\nAt rest, small gestures and three alternating contours keep the ink alive. A tap draws lines in held frames before colour washes in: Home reveals a landscape, Work sends geometric shapes out and back, Explore grows a garden, and Contact carries a message and an answer. Each returns to idle after roughly three seconds.\n\nMouse, touch, and keyboard share the playback control; repeated activation does not stack. Drawings move on their own layers while the canvas and reading layout stay fixed. Offscreen scenes pause; reduced motion uses a brief line reveal. Try the scenes below, then pause the small icon loops separately.',
    widgetTitle: '06 / Pictures that belong in the story',
    widgetText: 'The homepage moves from current work through motion, a first job, experiments, and tools to life outside work. Product images, project covers, and working interfaces appear where the writing mentions them. Mixed aspect ratios and offsets form a collage without another layer of card titles.\n\nA hand, a foot, or a tether attaches each figure to an image edge. Casts change on entry, favoring unique poses across the page, and remain fixed during reading and language changes. On hover or keyboard focus, the image, frame, and figure lift together while the figure responds with its own gesture.\n\nThe two fixed compositions below focus on the figure’s relationship to the picture; playback belongs to the previous chapter. Desktop and mobile share project references, image selections, and character anchors.',
    applicationTitle: '07 / One language across different screens',
    applicationText: 'Desktop establishes order with left navigation and aligned headings. Mobile uses a light page header, bottom navigation, and shallower illustrations. Work and Explore share single-row filters that scroll horizontally on narrow screens.\n\nHandwritten type stays in page headings and navigation. Project lists, case text, and the sticky contents control use sans-serif type. Mobile removes the repeated heading below the banner; double-tapping the page name switches editions. Each edition keeps its own layout while sharing content and project structure. These screenshots show the current implementation.',
    sourceTitle: 'References and further studies',
    sourceText: 'Visual references: the HEYTEA brand website and tanqinghua.asia. JaaamForHeytea and HEYTEA body type are design-study materials. The user-supplied FuluHecha face carries Chinese headings and retains its original copyright information; attribution does not imply an open-source license. SVG icons and illustrations were drawn in this project.\n\nTypeface trials, glyph calibration, all five scene studies, and the VibeDesign motion posters belong to this project’s Studies & extensions. The case presents the current direction; the studies preserve the process and tools for future iterations.',
    captions: { typography: 'FuluHecha with the live optical corrections, type sizes, and font settings.', palette: 'Base colors come from the shared design foundations.', icons: 'Core icons, usage guidance, and individual project drawings.', motion: 'Tap a scene for its three-second story; pause the small icon loops separately below.', characters: 'Three standalone illustrations and all sixteen character poses.', widgets: 'Real project assets and a fixed cast, showing the collage composition at rest.' },
  },
};

function sections(language: Language): ContentSection[] {
  const c = copy[language];
  const embed = (id: string, title: string, caption: keyof typeof c.captions): ContentSection => ({ type: 'embed', title, embedId: id, caption: c.captions[caption], hideTitle: true });
  const text = (title: string, content: string): ContentSection => ({ type: 'text', title, content });
  return [
    text(c.opening, c.openingText),
    text(c.typeTitle, c.typeText), embed('young-typography', c.typeTitle, 'typography'),
    text(c.colorTitle, c.colorText), embed('young-palette', c.colorTitle, 'palette'),
    text(c.iconTitle, c.iconText), embed('young-icons', c.iconTitle, 'icons'),
    text(c.characterTitle, c.characterText), embed('young-characters', c.characterTitle, 'characters'),
    text(c.motionTitle, c.motionText), embed('young-motion', c.motionTitle, 'motion'),
    text(c.widgetTitle, c.widgetText), embed('young-widgets', c.widgetTitle, 'widgets'),
    text(c.applicationTitle, c.applicationText),
    {
      type: 'gallery', title: language === 'zh' ? '页面应用' : 'In use', hideTitle: true, layout: 'full',
      images: ['project-assets/young-visual-refresh/desktop-zh.webp', 'project-assets/young-visual-refresh/mobile-zh.webp'],
    },
    text(c.sourceTitle, c.sourceText),
  ];
}

export const YOUNG_VISUAL_REFRESH: ProjectRecord = {
  id: 'young-visual-refresh',
  common: { tagIds: ['uiux', 'graphic', 'motion', 'dev', 'visual-language', 'typography', 'svg'], image: 'project-assets/young-visual-refresh/cover.webp', date: '2026-11', resourceIds: ['young-typefaces', 'young-type-calibration', 'young-visual-language', 'young-vibe-design'] },
  zh: { title: copy.zh.title, subtitle: copy.zh.subtitle, description: copy.zh.description, role: copy.zh.role, sections: sections('zh') },
  en: { title: copy.en.title, subtitle: copy.en.subtitle, description: copy.en.description, role: copy.en.role, sections: sections('en') },
};

export default YOUNG_VISUAL_REFRESH;
