import type { ContentSection, Language, ProjectRecord } from '../../../types';

const copy = {
  zh: {
    title: 'Young 24 · A place for the work',
    subtitle: '用网格、字体和清晰的路径，给作品一个位置。',
    description: '第一次将动态影像、交互、平面、摄影与开发整理进自己的个人网站。以国际主义排版为起点，用大字、细密的信息层级与克制的红色建立秩序，让不同领域的作品能够被找到、被展开，也能继续补充。',
    role: '个人项目 · 信息架构、界面设计与前端实现',
    opening: '先把做过的东西，放在一个地方',
    openingText: 'Young 24 记录的是我在 24 岁时开始搭建个人网站的尝试。项目的第一次提交发生在 2025 年 12 月。面对媒介与形式各不相同的作品，我先建立一个清楚、可以持续整理的容器。本案例基于目前保留的国际主义版本归档，页面中仍包含后续的维护与修复。',
    structure: '01 / 让浏览路径先变清楚',
    structureText: 'Home 提供方向与进入作品的入口，Work 承担浏览与详情，Blog、About 和 Contact 分别承接记录、经历与联系。作品页将筛选与内容分开：先缩小浏览范围，再进入单个项目。详情按照介绍、角色、链接和媒体内容逐步展开，避免让不同形式的作品争夺同一层级。',
    structureCaption: '从一级导航到作品详情，逐层展开。',
    layout: '02 / 网格负责组织，留白控制阅读速度',
    layoutText: '桌面首页采用十二列网格，大屏下以八列放置身份与方向，四列展示作品。56px 的窄导航让出主要画面，作品页再增加 176px 的浏览栏。结构线区分区域，大标题建立第一眼的重心，小字承担索引与补充信息。这个布局更适合先看作品，也成为下一次更新重新思考自我介绍的起点。',
    layoutCaption: '根据现有页面结构绘制的桌面与手机示意。',
    visual: '03 / 让字体、色彩与状态各有职责',
    visualText: '英文采用 Inter，中文采用阿里巴巴普惠体。高字重与紧凑的大标题形成入口，正文维持可读的行距，等宽小字组织编号、年份和辅助信息。底色使用米白，黑色承担结构与主要操作，红色用于少量强调和悬停反馈。导航的当前位置使用实心底块，避免只依靠颜色差异传达状态。',
    visualCaption: '字体层级、归档色值与静态状态样张。',
    desktop: '04 / 放进真实页面里看',
    desktopText: '首页的身份区与作品图区并置；作品页将筛选固定在侧边，让列表与详情拥有独立的阅读区域；联系页以更大的文字和明确的操作入口收束。这些截图保留了同一套版式如何适应不同信息密度。',
    desktopGallery: '桌面应用 / Home · Work · Contact',
    mobile: '05 / 手机端重新安排优先级',
    mobileText: '在 768px 以下，主要导航移动到底部，页面名称与工具留在顶部。首页收起桌面的作品大图，保留身份和进入作品的主操作；作品页将侧边分类转为顶部筛选，详情回到单列。响应式需要重新安排注意力，不能只把桌面页面缩小。',
    mobileGallery: '手机应用 / Home · Work',
    content: '06 / 界面可以更新，作品需要持续积累',
    contentText: '项目内容以中英文记录和有序内容块组织，文字、图片、视频与链接可以逐步补齐。归档案例继续使用同一套内容系统，HTML 仅承载独立的设计图示。此次整理也将作品存放与分类筛选分开：项目只维护一份，通过共享标签出现在不同方向的列表里。',
    reflection: '下一次，把我自己也放进画面里',
    reflectionText: '这个版本首先解决了“作品放在哪里、怎么被看到”。它的秩序清楚，但表达更多围绕作品，个人的性格与探索过程还不够鲜明。Young 25 从这里继续：保留内容组织的基础，重新处理字体、插画和叙述，让网站逐渐从作品目录走向自我介绍。',
    archive: '归档说明',
    archiveText: 'Young 24 是版本名称，不代表本次整理发生在 24 岁。页面截图采集于 2026 年 11 月 29 日，记录当前保留的国际主义版本；设计图示参考提交 08195d9，使用独立保存的参数。首页的轮播作品为采集时的画面。后续网站更新不会自动替换这些快照。本案例以已有实现为依据，未补写用户研究或效果数据。',
  },
  en: {
    title: 'Young 24 · A place for the work',
    subtitle: 'A personal portfolio organized through grid, type, and clear paths.',
    description: 'Bringing motion, interaction, graphic design, photography, and development into one personal website. An international approach to typography, structure, and restrained red creates a place to find the work, open it, and keep adding to it.',
    role: 'Personal project · Information architecture, interface design & frontend implementation',
    opening: 'Start by giving the work a place.',
    openingText: 'Young 24 records the website I began building at 24. The first repository commit was made in December 2025. With projects spanning different media, the priority was a clear container I could keep organizing over time. This case archives the international edition retained today, including subsequent maintenance and fixes.',
    structure: '01 / Make the browsing path clear',
    structureText: 'Home introduces directions and leads into Work. Work supports browsing and project detail; Blog, About, and Contact make room for writing, experience, and conversation. Filtering is separated from content: narrow the collection, then open a project. Introductions, roles, links, and media unfold in sequence so different forms of work can share a readable hierarchy.',
    structureCaption: 'From the main navigation to an individual project.',
    layout: '02 / Use the grid to organize, space to pace',
    layoutText: 'Home uses a twelve-column grid, with an eight / four split between identity and featured work at large widths. A 56px navigation rail leaves room for the content; Work adds a 176px browsing column. Rules separate regions, large type creates the first focal point, and small labels carry indexes and supporting information. This work-first arrangement also raised the question that informed the next edition: where do I appear in the story?',
    layoutCaption: 'Desktop and mobile diagrams based on the retained layout.',
    visual: '03 / Give type, color, and states different jobs',
    visualText: 'Inter handles English and Alibaba PuHuiTi handles Chinese. Heavy, tightly set display type creates an entry point; body copy provides a comfortable reading pace, while monospaced labels carry numbers and metadata. Paper, ink, and restrained red establish the palette. A solid block marks the current navigation item, so state is communicated through form as well as color.',
    visualCaption: 'Type hierarchy, archived colors, and static state specimens.',
    desktop: '04 / Put the system into real pages',
    desktopText: 'Home places identity alongside featured work. Work separates the fixed browsing column from the list and project content. Contact closes with larger type and a direct action. The captured pages show the same structure adapting to different densities of information.',
    desktopGallery: 'Desktop / Home · Work · Contact',
    mobile: '05 / Reorder the priorities on mobile',
    mobileText: 'Below 768px, the main navigation moves to the bottom while the page name and tools stay at the top. Home hides the large desktop project image and keeps identity and the main route into Work. Work replaces its side column with top filters and a single-column detail view. Responsive design reorders attention rather than simply shrinking the desktop.',
    mobileGallery: 'Mobile / Home · Work',
    content: '06 / A changing interface, an accumulating collection',
    contentText: 'Bilingual project records and ordered content blocks let text, images, video, and links be added gradually. This archive uses that same content system, with independent HTML studies for design diagrams. The current library migration also separates storage from filtering: each project is maintained once and can appear under multiple shared discipline tags.',
    reflection: 'Next, make room for the person behind it.',
    reflectionText: 'This edition gave the work a place and made it easier to browse. Its order was clear, but the portfolio said more about the projects than about my character or curiosity. Young 25 continues from that foundation, revisiting type, illustration, and narrative to turn the collection into a more personal introduction.',
    archive: 'Archive notes',
    archiveText: 'Young 24 names the edition, not my age when this case was assembled. Screenshots were captured on November 29, 2026 from the retained international edition. Diagrams reference commit 08195d9 and use frozen study values. The Home carousel shows the project visible at capture time. Later site updates do not automatically replace these snapshots. The case documents existing work without inventing research or outcome metrics.',
  },
} as const;

function sections(language: Language): ContentSection[] {
  const c = copy[language];
  const text = (title: string, content: string): ContentSection => ({ type: 'text', title, content });
  const study = (embedId: string, title: string, caption: string): ContentSection => ({ type: 'embed', embedId, title, caption, hideTitle: true });
  return [
    text(c.opening, c.openingText),
    text(c.structure, c.structureText), study('young24-structure', c.structure, c.structureCaption),
    text(c.layout, c.layoutText), study('young24-grid', c.layout, c.layoutCaption),
    text(c.visual, c.visualText), study('young24-foundations', c.visual, c.visualCaption),
    text(c.desktop, c.desktopText),
    { type: 'gallery', title: c.desktopGallery, hideTitle: true, layout: 'full', images: ['desktop-home', 'desktop-work', 'desktop-contact'].map(name => `project-assets/young-24/${name}.webp`) },
    text(c.mobile, c.mobileText),
    { type: 'gallery', title: c.mobileGallery, hideTitle: true, layout: 'grid-2', images: ['mobile-home', 'mobile-work'].map(name => `project-assets/young-24/${name}.webp`) },
    text(c.content, c.contentText), text(c.reflection, c.reflectionText), text(c.archive, c.archiveText),
  ];
}

const project: ProjectRecord = {
  id: 'young-24',
  common: {
    tagIds: ['uiux', 'graphic', 'dev', 'grid', 'typography', 'responsive', 'information-architecture', 'design-system'],
    image: 'project-assets/young-24/cover.webp',
    date: '2025–2026',
  },
  zh: { title: copy.zh.title, subtitle: copy.zh.subtitle, description: copy.zh.description, role: copy.zh.role, sections: sections('zh') },
  en: { title: copy.en.title, subtitle: copy.en.subtitle, description: copy.en.description, role: copy.en.role, sections: sections('en') },
};
export default project;
