# 信息架构与作品维护

[工作手册](../README.md) · [网站架构](architecture.md) · [作品维护](project-management.md) · [案例与归档](cases.md)

继续采用“先把项目放上来，再逐步整理内容”的工作方式。一个作品是一条项目记录，详情由有序的 `sections` 内容块组成；介绍、图片、视频和交互演示都挂在这条记录下面。资料还没整理完整时，可以先发布已有内容，之后补充或调整内容块，不要求每个作品都有完整的案例分析，也不要求所有作品采用相同章节。

## 新增作品或模块的步骤

1. 在 `src/data/projects/` 新建独立 `ProjectRecord`，加入 `index.ts`。使用稳定 ID 与 `common.tagIds`；新标签先登记到 `projectTags.ts`，不要复制另一份项目来增加分类入口。
2. 按阅读顺序组合 `sections`。先放已有内容，再逐步补齐，不复制页面组件来维护文案。
3. 需要独立演示时，在 `src/embeds/<模块名>/` 建 HTML 入口，在 `projectEmbeds.ts` 登记公开路径 `project-embeds/<模块名>/index.html`；已有模块的新面板可以共用入口。
4. 用 `embedId` 引用模块，在两套风格、中英文、手机及桌面上检查尺寸、素材、标签筛选与计数、旧链接兼容、详情返回上下文。类型、渲染器、编辑器和 JSON 导出使用同一套定义。
5. 运行 `npm run build`、`npx tsc --noEmit`、`npm run test:content`、`git diff --check`，并验证生产子路径能加载 HTML、脚本、字体及图片。同步更新本文的结构说明。

编辑器基于 `ProjectRecord` 衍生字段，可添加、选择、排序和导出 HTML 块，保留双语内容、说明及 `hideTitle`。编辑既有项目从原始记录复制，避免语言合并后遗漏字段。图库在两套界面中遵循相同的列数配置，窄屏按各自排版收敛到一列或两列。

## 项目独立存放，标签组织展示

```text
src/data/projects/<project>.ts   每个作品的一份完整源记录
src/data/projects/index.ts       显式登记与归档顺序
src/data/projectCuration.ts      默认 Work 的精选顺序
src/data/explorations.ts         探索编排，引用已有项目或独立实验
src/data/projectTags.ts          标签 ID、方向/内容分组、中英文名称
src/data/projectResources.ts     项目实验、独立入口与兼容旧地址
projects/<project>/             归属于案例的独立研究和视觉延展源文件
             ↓
src/constants.ts                合并 common 与 zh / en，派生显示标签
             ↓
两套作品列表与详情页             共用记录、筛选逻辑、内容与稳定项目地址
```

源数据仍采用 `ProjectRecord`，语言合并后的页面数据是 `Project`：

```text
作品记录
├─ id                   稳定标识，不随标题、标签或页面风格改变
├─ common
│  ├─ tagIds            共享标签 ID 数组，可包含多个设计方向
│  ├─ resourceIds       项目实验与延展的登记 ID，决定入口顺序
│  └─ image / date…     封面、日期、媒体及链接
├─ zh                   中文标题、介绍、角色、内容块
└─ en                   英文标题、介绍、角色、内容块
```

- 不再按 `motion.ts`、`graph.ts`、`uiux.ts` 等分类文件存放作品，也不再保存项目的单一 `category`。所有既有项目已拆成独立文件，原 ID、媒体及双语正文保留。
- `projects/index.ts` 只负责登记和排序，不决定作品归属。较长案例仍可在同一项目目录内拆分辅助数据，不另建作品记录。
- `projectTags.ts` 将标签分成 `direction` 与 `topic`：方向用于 Work 的主要筛选，内容标签用于详情说明。筛选、计数、详情导航都使用 `matchesProjectFilter`，不能再写单一分类相等判断。
- 标签用稳定 ID 引用，例如 `uiux / graphic / motion / typography`，中英文名称只在登记表维护一次。`common.tagIds` 至少包含一个方向，不重复。源文案不再分别保存 `zh.tags / en.tags`；页面的 `Project.tags` 是派生的内容标签文本。
- 一个项目可出现在多个方向列表里，全部列表仍只有一条。Young 25 同时属于交互、平面、动态和开发；Young 24 同时属于交互、平面和开发。方向数量无需相加等于作品总数。
- `src/data/portfolioNavigation.ts` 从方向标签生成筛选入口。`Category` 枚举保留为旧筛选值及首页方向跳转的兼容接口，不再是项目归属字段。
- 项目唯一地址为 `/portfolio/project/<id>`（实际通过 hash 路由访问）。原 `/portfolio/<category>/<id>` 链接仍可使用，由共享入口替换为稳定地址；不复制案例，也不因改标签改变链接。
- 从列表进入详情时，`location.state.portfolioFilter` 保存浏览方向。返回按钮、前后项目及风格切换沿用这一上下文；直接打开详情默认从全部作品浏览。
- `src/components/ProjectEditor.tsx` 在通用信息中选择方向和内容标签，双语共用；保留至少一个方向。导出 JSON 使用 `ProjectRecord`，包含完整双语与内容块；当前不会直接写回源文件。
- 内容块定义在 `src/types.ts` 的 `ContentSection`，支持 `text / gallery / video / embed`。顺序就是阅读顺序，两套详情页共用 `ProjectSection` 与 `ProjectEmbed`。
- `src/data/practice.ts` 保留日常练习素材及旧地址的排版参数，不是第二个作品库；Explore 的独立“片段 / Fragments”筛选 Tab 复用这些素材，不作为项目方向标签提供。
- 两套首页分别维护叙述，新增案例不会反向覆盖首页文案。

## 新项目的最小结构

```ts
const project: ProjectRecord = {
  id: 'stable-project-id',
  common: {
    tagIds: ['uiux', 'graphic', 'typography'],
    image: 'project-assets/stable-project-id/cover.webp',
  },
  zh: { title: '作品名', subtitle: '', description: '', role: '', sections: [] },
  en: { title: 'Project', subtitle: '', description: '', role: '', sections: [] },
};
```

## 内容块与独立 HTML 演示

扩展展示能力仍然使用 `ContentSection`，不另建一套作品系统。已有块可以表达时继续复用；只有新能力会反复使用时，才增加新的内容块类型。数据中只保存可导出的值，不保存 JSX、组件函数或可执行脚本。

| 内容形式 | 组织方式 |
| --- | --- |
| 项目说明、过程、设计准则 | `text` |
| 设计稿、摄影、规范图版、截图 | `gallery`，支持 `full` 及 2–5 列网格 |
| 录屏、演示视频 | `video` |
| 独立 HTML 排版、动效或交互样张 | `embed`，通过登记的模块 ID 引用 |

独立 HTML 可以自由设计模块内部的画面，在作品里仍然只是一个内容块。一个作品可以使用多个模块，文字和图片继续使用原来的块；主要信息与章节顺序保留在作品数据中。两套详情页共用 `ProjectEmbed`，切换网站风格时案例数据保持不变，模块保留案例本身的视觉风格。新增全站风格仍需实现它自己的页面外壳，再复用这些内容块。

| 位置 | 职责 |
| --- | --- |
| `src/types.ts` | `ProjectRecord` 是 `common / zh / en` 源记录，`Project` 是语言合并后的展示数据；`ContentSection` 定义全部内容块 |
| `src/data/projects/` | 独立项目源记录；`index.ts` 登记与排序；归属来自共享 `tagIds` |
| `src/data/projectTags.ts` | 方向/内容标签的稳定 ID、双语名称与筛选入口参数 |
| `src/data/projectEmbeds.ts` | 模块登记：稳定 ID、HTML 入口、面板参数、双语名称、初始高度、预览路径 |
| `src/embeds/<module-id>/` | 模块自己的 `index.html`、入口源码与样式；作为 Vite 的多页面入口参与构建；`shared/useEmbedSize.ts` 统一自然高度通信 |
| `src/components/project-content/` | `ProjectSection` 统一章节框架；`ProjectEmbed` 统一 HTML 容器；`project-content.css` 管理两套外壳的章节、字体与行距参数 |
| `public/project-assets/<project-id>/` | 案例封面、页面截图等静态产物 |
| `src/styles/hand-drawn-base.css`、`hand-project-doodle.css` | 字体与绘图基础、作品小插画样式；样张只引用这些基础，不引入整站页面 CSS |
| `src/data/handwrittenDesign.ts` | 已落地的基础字体、页面色彩、标题尺度、图标与轮廓帧参数；网站和样张共同读取 |
| `src/data/youngVisualStudy.ts` | 本次样张的双语说明、三幅独立插画与 widget 姿态、图标与场景编排、UI 图标使用建议（与已落地参数分开） |
| `public/icon-studies/`、`public/illustration-studies/` | 现役 SVG 原稿，演示引用原稿，避免复制第二套实现 |

内容块示例：

```json
{
  "type": "embed",
  "title": "抽帧与循环动作",
  "embedId": "young-motion",
  "caption": "可以暂停，观察动作与轮廓。",
  "hideTitle": true
}
```

标题与说明按中英文分别维护，`embedId` 引用同一份模块。登记表的 `panel` 允许一个 HTML 入口展示不同样张。`lang` 和宿主 `theme` 参数由统一容器传入；登记项可用 `language` 固定样张语言（本次视觉案例统一使用英文，中文字体样张保留汉字），不维护两份相同 HTML。`hideTitle` 只隐藏内容块标题，不删除数据，适用于承接上一段说明的样张和图库。

HTML 模块的边界：

- 仅登记本项目维护、信任的 HTML 入口，项目数据不能提供任意 HTML 或外部 iframe 地址。模块在独立 iframe 文档中运行，不读写父页面、全站样式或存储。当前允许脚本和同源资源以复用字体与组件；这不是执行不可信 HTML 的容器。
- `ProjectEmbed` 按需加载 iframe，保留初始高度占位。子文档用 `ResizeObserver` 报告自身根元素高度；父容器只接受来源窗口、origin、`embedId` 都匹配且高度为有限数值的消息，高度限制在 80–4000px。
- iframe 自身不滚动，由宿主负责整页滚动；样张文档关闭水平溢出与横向回弹，绘图区隔离布局和绘制。项目图标样张是静态展示，不提供悬停动效、点击跳转或可聚焦控件；不移动样张根节点或改变模块宽高。验证时同时测量 iframe、样张根节点和文字的横坐标，不能只测高度。
- 高度消息为 `{ type: 'young:embed-size', embedId, height }`，父容器可发送 `{ type: 'young:embed-measure' }` 请求重新测量。根元素应按内容自然排版，不用 `100vh` 撑高，避免循环增高。页面不嵌套整个网站。
- 入口加载失败时提供静态预览；每个样张保留“单独查看”入口。动画适配触屏与系统减少动态效果设置，主要作品信息不能只存在于演示里。
- 容器用 `import.meta.env.BASE_URL` 解析入口及预览路径，模块经 Vite 处理源码、CSS 与资源导入；`toJsDelivr` 也支持本地公共资源路径。开发根路径和生产 `/Young-Portfolio/` 都需验证。
- `vite.config.ts` 从 `PROJECT_EMBEDS` 与 `PROJECT_RESOURCES` 收集所有独立 HTML 入口；只需登记模块，不再手工维护第二份构建入口清单。同一入口可以登记多个面板。
- `server/projectStudyPages.ts` 将已登记的 `project-embeds/` 地址映射到 `src/embeds/` 源码。开发时连同相对模块一起解析；构建时直接输出原地址的 HTML，不重定向。独立作品的 `projects/` 地址和源码路径一致。
- 引用现役素材时保持同源；需要保留迭代时保存有版本说明的归档。静态封面与截图是采集时的快照，动态样张跟随当前源码。来源信息随案例和模块保留。

## 项目实验与延展的归属

独立研究页通过 `src/data/projectResources.ts` 登记 `projectId`、双语名称、HTML 入口和旧地址；项目在 `common.resourceIds` 中声明入口顺序。两套作品详情共用 `ProjectResources`，在项目资料后展示“实验与延展”。正文演示继续通过 `PROJECT_EMBEDS` 登记；同一个页面的独立入口与嵌入入口共享资源路径，不复制内容或实现。

Young 25 的字体试样、字重校准、视觉与动效样张、VibeDesign 动态画册统一存放并发布在 `projects/young-25/`。独立页面提供返回 Young 25 的入口；视觉实验独立查看时可切换全部面板，嵌入案例时只显示目标面板。字体试样与候选字体也进入生产构建，预览 iframe 和素材 URL 使用部署基础路径。

小冰块的交互动效研究统一放在 `projects/torras-little-ice/`，由小冰块项目的 `common.resourceIds` 引用。首个 `little-ice-hex-flow` 位于 `hex-flow/`，提供六边形轮廓环绕、点击展开与逆时针收回的可调样张；它是独立概念实验，不代表量产产品效果。入口通过同一资源表参与多页面构建，两套作品风格均可访问。实现与后续迭代说明见该目录 README。

旧地址 `font-study/`、`font-study/weight.html`、`project-embeds/young-visual-language/`、`social-studies/vibe-design/` 由 `server/projectStudyRedirects.ts` 根据同一资源表保留跳转，开发和静态部署均兼容。查询参数（例如 `panel`、`page`、`capture`、`embedId`）保留。新增实验时登记资源、在所属项目引用即可；构建入口与旧地址跳转自动生成。后续其他项目的研究也按 `projects/<project>/` 组织。
