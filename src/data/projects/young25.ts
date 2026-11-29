import { type ContentSection, type Language, type ProjectRecord } from '../../../types';

/** The case is ordinary project data; the HTML studies remain reusable content blocks. */
const copy = {
  zh: {
    title: 'Young 25 · A personal visual refresh',
    subtitle: '字体、插画与动效组成的一次拙趣实验。',
    description: '从规整的国际主义排版，走向更轻松、有好奇心的个人表达。以字体建立性格，用线形图标、人物插画和一点循环动作，让这个网站更像我。',
    role: '视觉方向、交互与动效设计 · 与 Codex 协作实现',
    opening: '保留秩序，也允许一点不规整',
    openingText: '25 岁这年，这次更新从视觉开始。我希望网站干净、容易阅读，也能留下个人的性格。参考喜茶对字体与人物的处理，逐步探索适合自己的线条、比例和节奏。原来的国际主义版本继续保留，新版本与它共用作品数据。',
    typeTitle: '01 / 字体先建立性格',
    typeText: 'Young 字标、页面标题和导航使用手写字体，正文使用安静、清晰的无衬线。英文标题采用 JaaamForHeytea，中文标题采用福芦灵感喝茶体。让手写字承担画面的表情，把长段阅读交给正文。',
    calibrationTitle: '从整套字形，到逐字的视觉校准',
    calibrationText: '选择中文字体后，先在不改变字号与字宽的前提下，整体减轻笔画的墨块感；再将「你好」作为固定参照，把常用字并排放进同一张试样，用滑块对照标题与导航的实际阅读尺度。最终将「页、是、效、走、点、没、有、欢、镜、新、方」的视觉笔画参数设为 −0.006 em，其余字保持 −0.016 em。这样保留手写字本身的差异，也让偏轻的字与整行更协调。这是单字重字体的视觉微调，不是重新绘制字形。下面保留可操作的校准页面，继续记录后续迭代。',
    colorTitle: '02 / 让颜色有自己的工作',
    colorText: '页面以白色和墨色为主，淡黄色标记当前导航，绿色点到为止。插画允许加入灰蓝、赭红和纸黄色，但不把这些颜色铺满界面。留白也是视觉的一部分。',
    iconTitle: '03 / 从一组线形图标开始',
    iconText: '基础图标采用 64 × 64 画布、圆头圆角和 2.4 单位线宽。统一线条之外，还需要在小尺寸下检查轮廓与孔隙，通过视觉重心校准不同形状的重量。界面规范进一步区分图形尺寸与触控范围，并用文字、当前位置标记和键盘焦点构成清晰的导航状态。下面将已落地参数与触控设计建议分别展示，再集中陈列按项目题材绘制的小图形。',
    sceneTitle: '04 / 风景里的小动作',
    sceneText: '出发、制作、阅读、生长、交谈，构成这一轮绘制的五幅场景。导航调整为主页、作品、探索、联系后，生长场景用于探索页，阅读场景作为研究稿继续保留。保留各场景的环境与克制配色，统一重画其中的人物，让横幅与首页的单人插画使用同一套轮廓语言。横幅随容器宽高重新组合，手机上压低到 68–80px，保留两侧的小细节。地图边缘、折痕和山峰使用带起伏的曲线，避免尺规直线与规整的几何山峰，让环境与人物有相同的手绘质感。',
    characterTitle: '05 / 小人，靠姿态被记住',
    characterText: '人物的识别性来自轮廓，而不是表情。小而不规则的头、宽松的衣身、简短的脚，共同形成柔软但有分量的比例。去掉五官、手指和细碎衣褶，让缩小后的动作仍然清楚。\n\n画面里的道具需要与内容发生关系：在图片边缘倒立，从画面里垂钓，用针线缝起边框，或牵着画角把自己放成风筝。推圆球这类普通动作在这一轮被舍弃。比起给小人增加装饰，更希望改变它与画面的相处方式。下面保留观察植物、工作台与来信三幅独立插画，并收录目前使用的 16 种 widget 姿态。独立插画可以从首页撤下，但仍作为这次风格探索的一部分保留。',
    motionTitle: '06 / 微循环与三秒演绎',
    motionText: '常态与点击承担不同的任务。常态只保留人物和道具的小动作，用三幅略有差异的轮廓交替出现，让线条带一点停顿与毛边。图标的轮廓周期为 480ms，场景为 600ms；正文、导航和页面占位保持安静。\n\n点击后，场景在约三秒内展开一件事。先沿路径抽帧描线，再让颜色慢慢填入：Home 沿路线画出山峰，Work 的三块图形在填色后沿不同弧线飞出、短暂停留再收回，Explore 从茎叶长出一片小花园，Contact 沿电话线传出一句话并收到回应。人物保留自己的微循环，新的线稿在收尾时淡出，与原画面平顺交接。\n\n触屏、鼠标和键盘共用同一个播放入口，连续点击不叠加。播放状态改变时保留原有 SVG 节点，避免重写画布导致动作中断；图形位移发生在独立外层，描线、填色与毛边留在内层，始终不改变画布和正文的位置。离屏或切到其他标签页时结束演绎并暂停循环；系统要求减少动态效果时，只短暂显现线稿。\n\nwidget 在鼠标悬停或键盘聚焦时回应：倒立时踢腿找平衡，垂钓时提起小形状，缝边时转动针，漂浮时围绕画角摆动。图片、边框与人物作为整体轻微抬起和倾斜，宽幅截图的变化更克制。外层链接占位保持稳定，移开后归位。以下样张复用网站正在使用的组件，可直接体验四个场景，也可单独暂停下方的微循环研究。',
    widgetTitle: '07 / 文字往前走，图片在旁边发生',
    widgetText: '首页通过现在的工作、大学时的动效、第一份工作、持续探索、开发工具与生活串联项目。图片从文案提到的作品中自然出现，直接展示封面或功能界面，不再重复套上卡片标题和解释小字。横竖比例与错位排列形成拼贴，薄薄的手绘边框让不同来源的图片融入同一张纸面。\n\n人物依附图片的角与边，脚掌、手或绳线成为支点；先为每个位置限定适合的姿态，再在每次进入首页时重新组合。同页尽量不重复，也避开上一次各位置的姿势。切换中英文保持当前组合，阅读过程中不重新抽取。\n\n桌面与手机共用相同的项目引用、图片选择和人物锚点。窄屏按比例缩小拼贴，为人物留出活动空间，触屏下静态姿态也能讲清动作。以下固定呈现两组真实应用，方便比较人物和图片的关系。',
    applicationTitle: '08 / 同一套语言，落在不同屏幕上',
    applicationText: '桌面使用左侧导航，页面标题与 Home 统一对齐；手机采用页面名称与工具组成的轻量顶栏、底部导航和更扁的插画横幅。Work 默认展示六个精选，完整作品按设计方向浏览；Explore 用已有的动效、图像和代码实验延续好奇心，开发日志回到各自项目。两页共用作品封面组件，项目标题采用清晰的正文无衬线，让手写字集中在页面标题与导航。\n\n手机端省去横幅下方重复的大标题和图标；Work 与 Explore 的筛选共用同一个组件，保持单行并允许横向滑动，保留 44px 的触控高度。左上角当前页面名称连续轻触两次即可来回切换风格，单次轻触不打断浏览；键盘和辅助技术也可以激活。首页开场的两段文字统一字号、颜色和行距，让阅读层级更稳定。\n\n长案例的目录随滚动固定，只显示当前章节，展开后可以跳转。联系入口和 Ask AI 沿用同一套字体、线条与留白。',
    structureTitle: '设计可以继续生长，内容仍然有序',
    structureText: '这个案例本身也使用网站原有的项目结构：文字、图库、视频与 HTML 演示按顺序组合。切换网站风格时，作品内容不变，外层界面统一适配；案例中的字体和插画样张保留其设计原貌。后续截图与设计规范可以继续作为内容块补充。',
    sourceTitle: '参考与素材',
    sourceText: '视觉研究参考：喜茶品牌网站、tanqinghua.asia。JaaamForHeytea 与正文喜茶字体用于本地设计实验；中文标题为福芦灵感喝茶体。SVG 图标与插画在本项目中绘制，样张直接引用现役源文件。当前结果仍在迭代，已落地参数与探索中的造型原则分别记录。',
    captions: { calibration: '保留逐字滑块、语境对照与参数导出；横向滑动可以看到全部用字。', typography: '字体样张与页面共用标题参数。', palette: '页面基础色来自共用设计参数。', icons: '现役图标原稿，支持不同显示尺度。', illustrations: '直接复用现役与归档的五幅场景。', motion: '点击四个场景体验三秒演绎；下方微循环可单独暂停。', characters: '三幅独立插画与 16 种 widget 姿态，保留完整的造型探索。', widgets: '复用首页拼贴与项目素材，固定构图、静态呈现。' },
  },
  en: {
    title: 'Young 25 · A personal visual refresh',
    subtitle: 'A playful study in type, drawing, and motion.',
    description: 'Moving from a precise international style toward a quieter, more personal expression of curiosity. Handwritten type sets the character; line icons, small figures, and looping gestures bring it to life.',
    role: 'Visual direction, interaction & motion · Built with Codex',
    opening: 'Keep the order. Make room for the imperfect.',
    openingText: 'At 25, the refresh started with a visual question: how could a clean, readable portfolio feel more personal? HEYTEA’s type and figures informed the research, followed by experiments in line, proportion, and rhythm. The original international edition remains available, sharing the same project data.',
    typeTitle: '01 / Let type set the character',
    typeText: 'The Young wordmark, headings, and navigation use handwritten display type, paired with quiet sans-serif body text. JaaamForHeytea carries English headings; FuluHecha carries Chinese headings. Expressive type gives the page a voice while the body remains comfortable to read.',
    calibrationTitle: 'From the typeface to individual optical corrections',
    calibrationText: 'After choosing the Chinese face, a light optical trim reduced its overall ink density without changing type size or character advances. The fixed reference 你好 sits beside eleven frequent glyphs, with individual sliders and previews at heading and navigation sizes. The selected correction is −0.006 em for 页、是、效、走、点、没、有、欢、镜、新、方, while the remaining glyphs keep −0.016 em. This balances lighter characters within a line while preserving the irregular handwriting. It is an optical adjustment of a single-weight face, rather than a redraw. The interactive calibration page remains below as a record and a tool for further iterations.',
    colorTitle: '02 / Give each color a purpose',
    colorText: 'White and ink carry the page. Pale yellow marks the current navigation item, and green appears sparingly. Illustrations introduce dusty blue, terracotta, and paper yellow without spreading them across the whole interface. Open space is part of the composition.',
    iconTitle: '03 / Start with a family of line icons',
    iconText: 'The core icons share a 64 × 64 canvas, round caps and joins, and a 2.4-unit stroke. At small sizes, open gaps and readable silhouettes matter as much as consistent lines; optical balance keeps different shapes at a similar visual weight. The UI guidance distinguishes glyph size from touch area and uses labels, current-page marks, and keyboard focus to clarify navigation. Implemented values and proposed touch guidance are identified below, followed by the complete collection of project drawings.',
    sceneTitle: '04 / Small gestures in the scenery',
    sceneText: 'Exploring, making, reading, growing, and talking became five scene studies. With navigation simplified to Home, Work, Explore, and Contact, the growing scene now introduces Explore; the reading scene remains in the study archive. The environments and restrained colors remain, while their figures have been redrawn to share the same silhouette language as the standalone homepage illustrations. Each banner recomposes with its container; a shallow 68–80px mobile version reveals details at the edges. Paper edges, folds, and mountains use gently uneven curves rather than ruler-straight lines or geometric peaks, giving the scenery the same drawn quality as the figures.',
    characterTitle: '05 / A character remembered by its pose',
    characterText: 'Recognition starts with a silhouette: a small irregular head, loose clothing with a broad body, and short feet. Faces, fingers, and small clothing details are left out so a gesture remains readable at a small size.\n\nObjects connect the figure to the content. Stand upside down on an image, fish something out of it, stitch its frame, or hold a corner and become a kite. The ordinary ball-pushing poses were dropped in this round. The aim is to change how a figure inhabits the picture. The standalone observation, workbench, and letter illustrations stay in the study alongside all 16 widget poses. A drawing can leave the homepage while remaining part of this visual exploration.',
    motionTitle: '06 / Quiet loops. Three-second stories.',
    motionText: 'Idle and activation have different jobs. At rest, only small gestures in the figures and their objects repeat. Three slightly redrawn contours alternate with held frames and uneven ink: a 480ms contour cycle for icons and 600ms for scenes. Reading, navigation, and layout stay quiet.\n\nA tap unfolds a scene over roughly three seconds. Lines draw themselves in held frames before colour washes in. Home follows a route into a mountain landscape. In Work, three coloured shapes drift out of the canvas along separate arcs, pause, and return. Explore grows stems into leaves and flowers. Contact sends a message along the telephone line and receives an answer. Character idle continues throughout; the new marks fade back into the original scene at the end.\n\nTouch, mouse, and keyboard share one playback control; repeated activation does not stack. The SVG nodes remain in place when playback state changes, keeping the drawing alive. Separate outer groups carry flight paths while the inner drawing keeps its contour, colour, and ink texture. Neither the canvas nor the reading layout moves. Leaving the viewport or hiding the tab ends the scene and pauses loops; reduced motion uses a brief reveal without movement.\n\nWidget figures respond to hover and keyboard focus: feet kick to balance a handstand, a line lifts a small shape, a needle turns, and a floating figure swings around the picture corner. Each image, frame, and figure lifts and tilts together, with a quieter response for wide screenshots. Link footprints stay fixed and each collage returns on leave. The live study below reuses the four current scene components, followed by a separate, pausable collection of small loops.',
    widgetTitle: '07 / Pictures that belong in the story',
    widgetText: 'The homepage connects current work, early motion studies, a first job, ongoing experiments, tools, and life. A project image appears where the writing mentions it, using a cover or a working interface. There is no second card title or explanatory caption. Mixed aspect ratios and offset arrangements form a collage, held together by thin drawn outlines.\n\nA hand, a foot, or a tether attaches each figure to an image edge. Suitable poses are chosen for each position before the cast is shuffled on entry. Matching favors unique figures across the page and a different pose at each position on the next visit. Language changes preserve the cast, which stays still while reading.\n\nDesktop and mobile share project references, image selections, and character anchors. The collage scales down with room around the figures; touch screens retain expressive static poses. The two compositions below use real project assets and a fixed cast for comparison.',
    applicationTitle: '08 / One language across different screens',
    applicationText: 'Desktop uses a left navigation column and a shared heading alignment. Mobile uses a light page-label header, bottom navigation, and a shallow illustrated banner. Work opens with six selected projects; discipline filters reach the complete collection. Explore brings together motion, image, and code experiments, while development journals stay with their projects. Both pages share one project-cover component and readable sans-serif project titles, reserving handwritten type for page headings and navigation.\n\nOn mobile, redundant large headings and icons below the banner are removed. Work and Explore share single-row, horizontally scrollable filters with 44px touch heights. Double-tapping the current page name switches editions in either direction; a single tap leaves browsing undisturbed, and keyboard and assistive activation remain available. The two opening homepage paragraphs share type size, colour, and leading.\n\nLong cases have a sticky contents control that shows the current chapter and expands for navigation. Contact and Ask AI share the same type, lines, and open space.',
    structureTitle: 'A growing design, an organized collection',
    structureText: 'This case uses the existing project structure: text, galleries, video, and HTML studies arranged as content blocks. Switching the website edition adapts the surrounding interface while the case remains the same. The design specimens retain their own visual identity. Screenshots and further guidelines can be added as more blocks.',
    sourceTitle: 'References and materials',
    sourceText: 'Visual research: the HEYTEA brand website and tanqinghua.asia. JaaamForHeytea and HEYTEA body type are local design-study materials; Chinese headings use FuluHecha. SVG icons and illustrations were drawn in this project and the studies reuse their current source files. The work is still evolving; implemented parameters are kept separate from ongoing drawing experiments.',
    captions: { calibration: 'Individual controls, contextual previews, and parameter export. Scroll horizontally to compare all glyphs.', typography: 'Type specimens share the implemented heading parameters.', palette: 'Base colors come from the shared design foundations.', icons: 'The current icon sources, at different reading sizes.', illustrations: 'Five scene studies, including current and archived illustrations.', motion: 'Tap a scene for its three-second story; pause the small loops separately below.', characters: 'Three standalone illustrations and sixteen widget poses from the same drawing practice.', widgets: 'Live collage components and project assets, shown with a fixed, still cast.' },
  },
};

function sections(language: Language): ContentSection[] {
  const c = copy[language];
  const embed = (id: string, title: string, caption: keyof typeof c.captions): ContentSection => ({ type: 'embed', title, embedId: id, caption: c.captions[caption], hideTitle: true });
  const text = (title: string, content: string): ContentSection => ({ type: 'text', title, content });
  return [
    text(c.opening, c.openingText),
    text(c.typeTitle, c.typeText), embed('young-typography', c.typeTitle, 'typography'),
    text(c.calibrationTitle, c.calibrationText), embed('young-type-calibration', c.calibrationTitle, 'calibration'),
    text(c.colorTitle, c.colorText), embed('young-palette', c.colorTitle, 'palette'),
    text(c.iconTitle, c.iconText), embed('young-icons', c.iconTitle, 'icons'),
    text(c.sceneTitle, c.sceneText), embed('young-illustrations', c.sceneTitle, 'illustrations'),
    text(c.characterTitle, c.characterText), embed('young-characters', c.characterTitle, 'characters'),
    text(c.motionTitle, c.motionText), embed('young-motion', c.motionTitle, 'motion'),
    text(c.widgetTitle, c.widgetText), embed('young-widgets', c.widgetTitle, 'widgets'),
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
  common: { tagIds: ['uiux', 'graphic', 'motion', 'dev', 'visual-language', 'typography', 'svg'], image: 'project-assets/young-visual-refresh/cover.webp', date: '2026-11', resourceIds: ['young-typefaces', 'young-type-calibration', 'young-visual-language', 'young-vibe-design'] },
  zh: { title: copy.zh.title, subtitle: copy.zh.subtitle, description: copy.zh.description, role: copy.zh.role, sections: sections('zh') },
  en: { title: copy.en.title, subtitle: copy.en.subtitle, description: copy.en.description, role: copy.en.role, sections: sections('en') },
};

export default YOUNG_VISUAL_REFRESH;
