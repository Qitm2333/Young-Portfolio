# Young's Portfolio

我的个人作品集网站。  
My personal portfolio website.

## 技术栈 / Tech Stack

- React + TypeScript
- Tailwind CSS
- Vite

## 开发 / Development

```bash
npm install
npm run dev
```

## 构建 / Build

```bash
npm run build
```

## 信息架构与作品维护

继续采用“先把项目放上来，再逐步整理内容”的工作方式。一个作品是一条项目记录，详情由有序的 `sections` 内容块组成；介绍、图片、视频和交互演示都挂在这条记录下面。资料还没整理完整时，可以先发布已有内容，之后补充或调整内容块，不要求每个作品都有完整的案例分析，也不要求所有作品采用相同章节。

### 已实现的数据流

```text
src/data/motion.ts       动态影像
src/data/graph.ts        平面设计
src/data/uiux.ts         交互设计
src/data/photograph.ts   摄影
src/data/dev.ts          应用开发
src/data/practice.ts     日常练习
         ↓
src/data/projects.ts    汇总 PROJECT_DATA
         ↓
constants.ts            将 common 与 zh / en 合并为 PROJECTS[language]
         ↓
两套作品列表与详情页，共用项目 ID、分类、内容和路由
```

源数据按下面的结构组织；`Project` 是合并后供页面使用的结构，两者不要混用。

```text
作品记录
├─ id           稳定的作品标识，修改标题时不更换
├─ common       分类、封面、媒体与外部链接等共用信息
├─ zh           中文标题、介绍、角色、标签、内容块
└─ en           英文标题、介绍、角色、标签、内容块
```

- 内容块定义在 `types.ts` 的 `ContentSection`；支持 `text`、`gallery`、`video`、`embed`。`sections` 的数组顺序就是详情页顺序。
- 分类与作品路径由 `src/data/portfolioNavigation.ts` 统一生成。新增平面作品放入 `graph.ts`，不在页面中另写一份作品列表。
- 国际主义版详情位于 `components/PortfolioSection.tsx`，手拙版详情位于 `components/handwritten/HandwrittenSite.tsx`。视觉外壳可以不同，作品内容保持同源。
- `components/ProjectEditor.tsx` 支持编辑、排序和导出 JSON；当前不会直接保存到源文件，导出后仍需更新对应分类数据。
- 首页是例外：两套首页分别维护自己的叙述，不从新增的作品案例反向覆盖首页文案，具体位置见下文。

### 内容块与独立 HTML 演示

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
| `types.ts` | `ProjectRecord` 是 `common / zh / en` 源记录，`Project` 是语言合并后的展示数据；`ContentSection` 定义全部内容块 |
| `src/data/graph.ts` 等分类文件 | 作品归属、顺序及源记录；较长案例可拆分到 `src/data/cases/` 再由分类文件引入 |
| `src/data/projectEmbeds.ts` | 模块登记：稳定 ID、HTML 入口、面板参数、双语名称、初始高度、预览路径 |
| `project-embeds/<module-id>/` | 模块自己的 `index.html`、入口源码与样式；作为 Vite 的多页面入口参与构建 |
| `components/project-content/` | `ProjectSection` 统一章节框架；`ProjectEmbed` 统一 HTML 容器；`project-content.css` 管理两套外壳的章节、字体与行距参数 |
| `public/project-assets/<project-id>/` | 案例封面、页面截图等静态产物 |
| `src/styles/hand-drawn-base.css`、`hand-project-doodle.css` | 字体与绘图基础、作品小插画样式；样张只引用这些基础，不引入整站页面 CSS |
| `src/data/handwrittenDesign.ts` | 已落地的基础字体、页面色彩、标题尺度、图标与轮廓帧参数；网站和样张共同读取 |
| `src/data/youngVisualStudy.ts` | 本次样张的双语说明、图标与场景编排、UI 图标使用建议（与已落地参数分开） |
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
- `vite.config.ts` 从登记表收集所有独立 HTML 入口；只需登记模块，不再手工维护第二份构建入口清单。同一入口可以登记多个面板。
- 引用现役素材时保持同源；需要保留迭代时保存有版本说明的归档。静态封面与截图是采集时的快照，动态样张跟随当前源码。来源信息随案例和模块保留。

### 本次视觉更新案例

平面设计中已加入“Young 25 · A personal visual refresh”，ID 为 `young-visual-refresh`，路径为 `/portfolio/graphic/young-visual-refresh`。双语文案、章节顺序和素材引用位于 `src/data/cases/youngVisualRefresh.ts`，由 `graph.ts` 引入。

案例依次展示设计出发点、字体、色彩、线形图标与项目小插画、五页场景、循环动效、桌面与手机应用，以及参考来源。主要内容是文字与图库，五个交互样张使用 HTML 内容块。登记表另保留 `young-overview` 封面样张，供独立查看及封面采集使用。

HTML 入口为 `project-embeds/young-visual-language/index.html`，`main.tsx` 按 `panel` 渲染样张，`study.css` 负责内部排版。动态图标、人物、场景以及项目小图形，分别复用 `HandDrawnMotion`、`HandDrawnPanorama`、`HandProjectDoodle` 与现役 SVG。项目图形由 `HandProjectDoodle.tsx` 的 `PROJECT_DOODLE_IDS` 登记表与共享项目数据关联，自动展示全部已绘制且有项目记录的图形，不另写抽样清单。样张使用 `interactive={false}`，静态呈现，不生成跳转链接。基础参数与网站同源，插画中各自绘制的局部色彩仍由对应 SVG 管理。

图标样张中的 `IconGuidelines.tsx` 展示尺寸及等比缩放的实际线宽、64 × 64 绘制网格、视觉校准原则、触控范围建议与静态导航状态。尺寸/线宽从 `handwrittenDesign.ts` 计算；用途文案及 24px 图形配 44px 触控范围的建议放在 `youngVisualStudy.ts` 的 `ICON_UI_STUDY`，不冒充全站已统一的控件标准。状态图示沿用现有导航的文字、黄色标记和焦点框，不注册交互。项目小图形桌面每行四个，460px 及以下每行两个。

静态封面与应用截图存放在 `public/project-assets/young-visual-refresh/`，采集时间与方式见该目录的 README。截图后续可更新，或继续在 `sections` 中补充更多图库。网站外层改变视觉风格时，截图作为设计记录保留原样。

封面只保留 Young 25、开场文字与右侧人物插画，不再放版本小字和底部分类小字。桌面封面左右排布，窄屏上下排布；封面采集后更新 `cover.webp`，保证页面用到的静态图与样张一致。

章节外壳统一使用 `ProjectSection`，`hideTitle` 只隐藏标题，保留与上一段之间的间距。两套排版的字号、行高、段间距集中在 `project-content.css` 的 edition 变量中：国际主义版正文 15px / 1.9，阅读宽度上限 780px；手机正文 14px。样张内部维持自己的视觉身份，字号跟随样张容器并设上限，避免随宽 iframe 无限制放大。

规范从实际实现中提炼，区分已经落地的参数和仍在试验的造型方向。重复使用的参数与实现共用来源；未抽取的数值不另抄一份并当作已统一规范。

### 新增作品或模块时

1. 在分类源文件添加 `ProjectRecord`，需要时将长案例拆分到 `src/data/cases/`。复用现有分类与 `projectPath`，保持 ID 稳定。
2. 按阅读顺序组合 `sections`。先放已有内容，再逐步补齐，不复制页面组件来维护文案。
3. 需要独立演示时，在 `project-embeds/` 建 HTML 入口并登记到 `projectEmbeds.ts`；已有模块的新面板可以共用入口。
4. 用 `embedId` 引用模块，在两套风格、中英文、手机及桌面上检查尺寸、素材与返回路径。类型、渲染器、编辑器和 JSON 导出使用同一套定义。
5. 运行 `npm run build`、`npx tsc --noEmit`、`npm run test:content`、`git diff --check`，并验证生产子路径能加载 HTML、脚本、字体及图片。同步更新本 README 中的结构说明。

编辑器基于 `ProjectRecord` 衍生字段，可添加、选择、排序和导出 HTML 块，保留双语内容、说明及 `hideTitle`。编辑既有项目从原始记录复制，避免语言合并后遗漏字段。图库在两套界面中遵循相同的列数配置，窄屏按各自排版收敛到一列或两列。

## 双风格视觉实验

点击左上角 Young，在原风格和手写新风格之间切换。首次访问默认显示手拙风格，选择保存在本地；切换保留当前路由、作品或文章、分类及语言。Option / Alt + 点击 Young 切换原有编辑模式。

两套界面共用 `PROJECTS`、文章 Markdown 加载器、`EDUCATION_DATA`、`CONTACT_DATA`、导航配置和教育数据验证逻辑。首页内容按版本独立维护：国际主义首页读取 `src/data/home.ts` 的 `HOME_DATA`，手拙版首页读取 `src/data/handwrittenHome.ts` 的 `HANDWRITTEN_HOME_DATA`，两者分别提供中英文内容。

手拙版首页按开场、章节和结尾组织。章节中的项目通过 `projectId` 引用共享作品数据；可选的 `media` 保存图片、替代文本和说明，`illustration` 指定装饰插画。修改手拙版的叙述、章节顺序或配图，只影响手拙版首页。新界面的展示组件位于 `components/handwritten/`，样式位于 `src/styles/handwritten.css`。

手拙版各页顶部统一使用 `HandDrawnPanorama` 横向插画，五幅独立的场景源文件位于 `public/illustration-studies/panorama-*.svg`，分别绘制人物、环境和动作。场景随容器宽高重新组合，手机端使用 68–80px 高的横幅，在保持人物比例的同时展示两侧细节；离屏或标签页隐藏时暂停动画，并遵循系统减少动态效果的设置。Work、Blog、About 和 Contact 使用同一个 `PageHeading`，标题与首页共用字号和行高，联系信息放在页头下方。桌面侧栏随滚动固定在左侧，长页面右下角提供回到顶部按钮；手机端按钮避开底部导航。手机左上角显示当前页面名称，底部保留导航，不提供风格切换。

当前字体为本地设计实验素材，位于 Git 排除的 `.local-font-lab/`：英文标题用 JaaamForHeytea，中文标题用寒蝉手拙体，正文沿用喜茶字体。CSS 构建需要本机已有的字体文件。字体来源：[喜茶官网](https://www.heytea.com/brand)、[寒蝉字型 · 寒蝉手拙体](https://github.com/Warren2060/ChillShouZhuo)。字体尚未作为项目素材分发。
