# Young's Portfolio

我的个人作品集网站。  
My personal portfolio website.

## 学习与复用 / Learning & reuse

欢迎阅读、Fork、在本地拆解和改写。学会原理后独立创作，无需署名。若在自己的非商业原创项目中复用少量代码，请在作品的页脚、关于页或致谢页清楚署名并链接回本仓库；发布源码时也请在 README 中注明来源。

**即使署名，也请先取得书面许可再发布整站、单件作品或其换皮版本，或将代码用于商业项目。** 原创视觉素材、客户作品和第三方内容不在代码复用许可内。

You’re welcome to read, fork and experiment locally. No credit is required for an independent implementation of an idea. If you reuse small code excerpts in an original noncommercial project, credit Young and link back in the footer, About page or credits, and in the README if you share the source.

**Credit alone does not permit publishing a copy or reskin of the site or any individual study, or using the code commercially.** Ask first for written permission. The code grant excludes artwork, client work and third-party materials.

> 署名示例 / Example credit: Based on work by [Young (Qitm2333)](https://github.com/Qitm2333/Young-Portfolio).

[完整授权条款 / License](LICENSE.md) · [第三方资料 / Third-party notices](THIRD_PARTY_NOTICES.md) · [授权联系 / Permissions](mailto:1445531071@qq.com)

## 技术栈 / Tech Stack

- React + TypeScript
- Tailwind CSS
- Vite

## 开发 / Development

```bash
npm install
npm run dev
```

## Ask AI 资料与服务

- `src/data/publicProfile.ts` 维护公开身份、经历、兴趣和精选作品 ID；不复制受保护的简历内容。
- `src/data/aiPrompt.ts` 在服务端组合公开资料、`CONTACT_DATA / CONTACT_LINKS` 和共享 `PROJECTS` 的说明与文字章节。项目的实现范围以项目记录为准，不另写一套技术成果。个人名片与联系卡片读取相同公开资料和邮箱。
- 浏览器只向 `api/chat` 发送最近 10 条对话与语言，不携带模型密钥，也不直接访问模型厂商。
- 本地在已忽略的 `.env.local` 中配置 `DEEPSEEK_API_KEY`，重启开发服务后生效。不要使用 `VITE_` 前缀保存密钥，也不要通过 Vite 的 `define` 注入密钥。
- `server/aiChat.ts` 提供服务端处理函数，Vite 插件只为 `dev` 与 `preview` 挂载接口；包含同源检查、请求大小与历史长度限制、每 IP 每分钟 10 次的本地限流，以及上游超时和错误脱敏。
- **静态构建不会包含该接口。** GitHub Pages 等静态托管需要另行部署服务端接口。生产端应复用处理逻辑并配置来源、持久限流和额度；可通过公开配置 `VITE_AI_CHAT_ENDPOINT` 指向接口地址，跨域时需在受控服务端处理允许来源。这个变量只放接口地址。未部署接口时显示联系邮箱，不退回前端直连。
- 旧版本曾将密钥写入受版本管理的浏览器代码，因此应在提供商后台更换旧密钥；从当前文件移除不会清除 Git 历史或已发布文件。
- `npm run test:ai` 使用模拟上游验证接口和资料组合，不消耗模型 API 额度。

## 构建 / Build

```bash
npm run build
```

## 社交发布图版

Explore → Generative 的「连接 / Connection」是独立实验（`#/explore/connection`），展示六组 3:4 动态图版。网页视频和静帧位于 `public/experiments/connection/`；每幅图直达对应的 Motion Edition 参数，页尾保留最初的 Playground。原项目地址自动跳转至实验页。

`projects/young-25/vibe-design/` 是“VibeDesign 的第一天”的独立动态画册，包含 8 张 1080 × 1440（3:4）图版。开发时访问 `/projects/young-25/vibe-design/`；构建后使用同一相对路径，叠加部署的基础路径。`?page=1&capture=1` 打开隐藏工具栏的单张录制画面。

本期顺序和元信息在 `src/data/vibeDesign.ts`，构图和动效位于本期目录，复用共享字体、光学校正与 SVG 人物。未来新一期按所属项目独立组织，通过资源表进入构建；Mac 可逐帧导出并验证 JPG / MOV 配对的 Live Photo，再导入照片相册；生成媒体保存在仓库外。详细维护与导出方式见 [图版说明](projects/young-25/vibe-design/README.md)。

## 信息架构与作品维护

继续采用“先把项目放上来，再逐步整理内容”的工作方式。一个作品是一条项目记录，详情由有序的 `sections` 内容块组成；介绍、图片、视频和交互演示都挂在这条记录下面。资料还没整理完整时，可以先发布已有内容，之后补充或调整内容块，不要求每个作品都有完整的案例分析，也不要求所有作品采用相同章节。

### 项目独立存放，标签组织展示

```text
src/data/projects/<project>.ts   每个作品的一份完整源记录
src/data/projects/index.ts       显式登记与归档顺序
src/data/projectCuration.ts      默认 Work 的精选顺序
src/data/explorations.ts         探索编排，引用已有项目或独立实验
src/data/projectTags.ts          标签 ID、方向/内容分组、中英文名称
src/data/projectResources.ts     项目实验、独立入口与兼容旧地址
projects/<project>/             归属于案例的独立研究和视觉延展源文件
             ↓
constants.ts                    合并 common 与 zh / en，派生显示标签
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
- `components/ProjectEditor.tsx` 在通用信息中选择方向和内容标签，双语共用；保留至少一个方向。导出 JSON 使用 `ProjectRecord`，包含完整双语与内容块；当前不会直接写回源文件。
- 内容块定义在 `types.ts` 的 `ContentSection`，支持 `text / gallery / video / embed`。顺序就是阅读顺序，两套详情页共用 `ProjectSection` 与 `ProjectEmbed`。
- `src/data/practice.ts` 保留日常练习素材及旧地址的排版参数，不是第二个作品库；Explore 的独立“片段 / Fragments”筛选 Tab 复用这些素材，不作为项目方向标签提供。
- 两套首页分别维护叙述，新增案例不会反向覆盖首页文案。

### 新项目的最小结构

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
| `src/data/projects/` | 独立项目源记录；`index.ts` 登记与排序；归属来自共享 `tagIds` |
| `src/data/projectTags.ts` | 方向/内容标签的稳定 ID、双语名称与筛选入口参数 |
| `src/data/projectEmbeds.ts` | 模块登记：稳定 ID、HTML 入口、面板参数、双语名称、初始高度、预览路径 |
| `project-embeds/<module-id>/` | 模块自己的 `index.html`、入口源码与样式；作为 Vite 的多页面入口参与构建；`shared/useEmbedSize.ts` 统一自然高度通信 |
| `components/project-content/` | `ProjectSection` 统一章节框架；`ProjectEmbed` 统一 HTML 容器；`project-content.css` 管理两套外壳的章节、字体与行距参数 |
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
- 引用现役素材时保持同源；需要保留迭代时保存有版本说明的归档。静态封面与截图是采集时的快照，动态样张跟随当前源码。来源信息随案例和模块保留。

### 项目实验与延展的归属

独立研究页通过 `src/data/projectResources.ts` 登记 `projectId`、双语名称、HTML 入口和旧地址；项目在 `common.resourceIds` 中声明入口顺序。两套作品详情共用 `ProjectResources`，在项目资料后展示“实验与延展”。正文演示继续通过 `PROJECT_EMBEDS` 登记；同一个页面的独立入口与嵌入入口共享资源路径，不复制内容或实现。

Young 25 的字体试样、字重校准、视觉与动效样张、VibeDesign 动态画册统一存放并发布在 `projects/young-25/`。独立页面提供返回 Young 25 的入口；视觉实验独立查看时可切换全部面板，嵌入案例时只显示目标面板。字体试样与候选字体也进入生产构建，预览 iframe 和素材 URL 使用部署基础路径。

小冰块的交互动效研究统一放在 `projects/torras-little-ice/`，由小冰块项目的 `common.resourceIds` 引用。首个 `little-ice-hex-flow` 位于 `hex-flow/`，提供六边形轮廓环绕、点击展开与逆时针收回的可调样张；它是独立概念实验，不代表量产产品效果。入口通过同一资源表参与多页面构建，两套作品风格均可访问。实现与后续迭代说明见该目录 README。

旧地址 `font-study/`、`font-study/weight.html`、`project-embeds/young-visual-language/`、`social-studies/vibe-design/` 由 `server/projectStudyRedirects.ts` 根据同一资源表保留跳转，开发和静态部署均兼容。查询参数（例如 `panel`、`page`、`capture`、`embedId`）保留。新增实验时登记资源、在所属项目引用即可；构建入口与旧地址跳转自动生成。后续其他项目的研究也按 `projects/<project>/` 组织。

### 本次视觉更新案例

“Young 25 · A personal visual refresh”的稳定 ID 为 `young-visual-refresh`，路径为 `/portfolio/project/young-visual-refresh`；旧的 `/portfolio/graphic/young-visual-refresh` 继续兼容。双语文案、章节顺序与素材引用位于 `src/data/projects/young25.ts`，由 `projects/index.ts` 登记，通过方向标签出现在多个作品列表中。

案例正文按七个章节组织：字体、色彩、图标、人物、场景动效、首页拼贴、桌面与手机应用，开篇与参考各一段。六个 HTML 内容块各承担一种展示任务；场景集中在动效章，不再在正文重复陈列静态横幅，人物动效不再重复展示独立插画。完整五幅场景和逐字校准工具仍通过项目资源入口保留，`young-overview` 用于独立封面查看和采集。

HTML 入口为 `projects/young-25/visual-language/index.html`，`main.tsx` 按 `panel` 渲染样张，`study.css` 负责内部排版。`TypographyStudy.tsx` 使用正式 `--hand-display` 字体栈与 `HandDisplayText` 绘制中文，不能在样张中另写旧字体；字号、全局减薄与逐字校准表均读取 `handwrittenDesign.ts`，正文只展示最终参数，完整校准工具从项目资源入口打开。动态图标、人物、场景以及项目小图形，分别复用 `HandDrawnMotion`、`HandDrawnPanorama`、`HandProjectDoodle` 与现役 SVG。项目图形由 `HandProjectDoodle.tsx` 的 `PROJECT_DOODLE_IDS` 登记表与共享项目数据关联，自动展示全部已绘制且有项目记录的图形，不另写抽样清单。样张使用 `interactive={false}`，静态呈现，不生成跳转链接。基础参数与网站同源，插画中各自绘制的局部色彩仍由对应 SVG 管理。

图标样张中的 `IconGuidelines.tsx` 展示尺寸及等比缩放的实际线宽、64 × 64 绘制网格、视觉校准原则、触控范围建议与静态导航状态。尺寸/线宽从 `handwrittenDesign.ts` 计算；用途文案及 24px 图形配 44px 触控范围的建议放在 `youngVisualStudy.ts` 的 `ICON_UI_STUDY`，不冒充全站已统一的控件标准。状态图示沿用现有导航的文字、黄色标记和焦点框，不注册交互。项目小图形桌面每行四个，460px 及以下每行两个。

`young-characters` 与 `young-widgets` 两个样张由 `CharacterStudies.tsx` 渲染，内部排版放在 `character-studies.css`。人物图版先通过 `STUDY_STANDALONE_ILLUSTRATIONS` 展示三幅独立插画，随后从 `HAND_CHARACTER_POSES` 派生 widget 姿态完整清单，双语名称与四个优先展示的姿态在 `youngVisualStudy.ts` 中维护；直接引用现役 `widget-*.svg`，桌面每行四个，手机每行两个。拼贴样张通过 `chapterId` 引用手拙首页的 widget 编排，再从共享项目记录读取图片，固定展示倒立、垂钓、缝边与漂浮等姿态。复用 `HomeStoryWidgets` 的 `interactive={false}` 模式，不复制拼贴实现，不读取或改写首页的随机组合，不生成链接、悬停动作或可聚焦入口。首页继续使用默认交互模式。作品文案单独说明造型原则、动作含义、锚点关系、每次进入时的组合规则和移动端适配。

静态封面、字体样张与应用截图存放在 `public/project-assets/young-visual-refresh/`，采集时间与方式见该目录的 README。手动运行 `node scripts/capture-young25.mjs --url=http://127.0.0.1:4173/Young-Portfolio/` 从当前页面重新采集，等待字体和可见图片加载完成后再截图；不参与构建或 CI。字体或视觉方案更新时同步更新本案例快照，归档 Young 24 的截图保持原样。

封面只保留 Young 25、开场文字与右侧人物插画，不再放版本小字和底部分类小字。桌面封面左右排布，窄屏上下排布；封面采集后更新 `cover.webp`，保证页面用到的静态图与样张一致。

章节外壳统一使用 `ProjectSection`，`hideTitle` 只隐藏标题，保留与上一段之间的间距。两套排版的字号、行高、段间距集中在 `project-content.css` 的 edition 变量中：国际主义版正文 15px / 1.9，阅读宽度上限 780px；手机正文 14px。手拙版项目详情由 `.hand-project-detail` 独立管理阅读排版：项目标题使用正文无衬线 27–34px / 1.4，Video、Gallery、设计理念及结构化章节标题统一为正文无衬线 24px / 1.5（手机 22px）。详情开头不渲染方向小标签及 `project.image` 列表封面，标题与简介、项目资料和内容块直接衔接；列表封面数据、正文图库与国际主义版保留各自用途。样张内部维持自己的视觉身份，字号跟随样张容器并设上限，避免随宽 iframe 无限制放大。

规范从实际实现中提炼，区分已经落地的参数和仍在试验的造型方向。重复使用的参数与实现共用来源；未抽取的数值不另抄一份并当作已统一规范。

### Young 24 国际主义版本归档

“Young 24 · A place for the work”记录 24 岁时开始搭建的个人网站，仓库初始提交为 `f4921a8`（2025-12-15）。稳定 ID 为 `young-24`，路径为 `/portfolio/project/young-24`；源记录在 `src/data/projects/young24.ts`。它是独立作品，不复制整个旧版应用，也不改变两套首页。

案例依次组织信息架构、网格与响应式、字体色彩与状态、桌面应用、手机应用、持续维护与反思。三份英文 HTML 样张由 `project-embeds/young24/` 提供，登记 ID 为 `young24-structure / young24-grid / young24-foundations`；`young24-overview` 用于独立封面查看和采集。

`src/data/young24Study.ts` 保存归档版本的样张参数与英文编排，参考提交 `08195d9`，不随全站主题参数自动改变。截图从该提交的临时只读归档启动后采集，保留当前国际主义版本及后续修复的状态，不声称所有功能都在最初版本完成。素材存放在 `public/project-assets/young-24/`，来源与采集方式见其 README。案例不补写未开展的用户研究或效果数据。

### 产品案例的资料补全

Quality（`ux1`）和 Ruralit（`ux2`）保留原 ID 与既有图片、视频，按任务链补入双语说明；新增 MotionWorkbench（`motion-workbench`）与 OP-Embedded-Studio（`op-embedded-studio`）两条独立记录，这两个工具项目的展示方向只归入应用开发（`dev`），保留各自的内容标签。项目支持多个方向，具体归属由各自的 `common.tagIds` 决定，不复制数据。现有两个首页继续各自组织内容，手拙版中两处原有工具名称接入项目详情链接。

本轮六份英文说明图使用 `project-embeds/project-studies/` 同一个入口，通过 `src/data/projectStudyPanels.ts` 编排并登记到 `projectEmbeds.ts`。它们是静态流程与机制图，沿用共享的尺寸通信，不引入另一套内容块。项目正文、图像、视频仍保留在项目的 `sections` 中，不把整份案例塞进 iframe。

这六份说明图统一使用纯白底、黑色字与少量强调色，只保留标题、步骤插图及一句必要说明；实现状态、来源和边界写在案例正文及资料记录中，不重复塞进图内的小字。新增产品封面采用项目名、线条与实际产品画面，源稿为各素材目录的 `cover.svg`。运行 `node scripts/render-project-covers.mjs` 可从仓库内素材重建 MotionWorkbench 与 OP-Embedded-Studio 的 SVG / WebP 封面；OP 的作者原封面保存在其素材目录中，便于追溯裁图来源。

`docs/project-case-sources.md` 记录四个仓库的参考提交、已核对文件、实现边界与后续补调研的位置；各素材目录的 README 记录图片来源。Quality 的 AI 整理、对话与报告按已实现呈现，会议功能单独作为原型；Ruralit 的服务概念与技术储备、MotionWorkbench 尚未接入的 Agent、OP 的实验 Wi-Fi 都与实际能力分开。暂不补写未提供的调研和成效数字。

### 新增作品或模块的步骤

1. 在 `src/data/projects/` 新建独立 `ProjectRecord`，加入 `index.ts`。使用稳定 ID 与 `common.tagIds`；新标签先登记到 `projectTags.ts`，不要复制另一份项目来增加分类入口。
2. 按阅读顺序组合 `sections`。先放已有内容，再逐步补齐，不复制页面组件来维护文案。
3. 需要独立演示时，在 `project-embeds/` 建 HTML 入口并登记到 `projectEmbeds.ts`；已有模块的新面板可以共用入口。
4. 用 `embedId` 引用模块，在两套风格、中英文、手机及桌面上检查尺寸、素材、标签筛选与计数、旧链接兼容、详情返回上下文。类型、渲染器、编辑器和 JSON 导出使用同一套定义。
5. 运行 `npm run build`、`npx tsc --noEmit`、`npm run test:content`、`git diff --check`，并验证生产子路径能加载 HTML、脚本、字体及图片。同步更新本 README 中的结构说明。

编辑器基于 `ProjectRecord` 衍生字段，可添加、选择、排序和导出 HTML 块，保留双语内容、说明及 `hideTitle`。编辑既有项目从原始记录复制，避免语言合并后遗漏字段。图库在两套界面中遵循相同的列数配置，窄屏按各自排版收敛到一列或两列。

## 双风格视觉实验

桌面点击左上角 Young，在原风格和手写新风格之间切换；手机在左上角当前页面名称上连续点击两次切换，两套界面都提供入口，单次触摸不触发。`MobilePageTitle` 统一处理 380 ms 内的双击及键盘/辅助技术的单次激活，由 App 的 `MobileStyleContext` 提供切换行为。首次访问默认显示手拙风格，选择保存在本地；切换保留当前路由、作品或项目日志、分类及语言。Option / Alt + 点击 Young 切换原有编辑模式。

两套界面共用 `PROJECTS`、探索内容、项目日志 Markdown 加载器、`CONTACT_DATA` 和四项主导航配置。教育页、验证逻辑和专用加密数据已移除，旧 `/about` 链接重定向到 `/home`。首页内容按版本独立维护：国际主义首页读取 `src/data/home.ts` 的 `HOME_DATA`，手拙版首页读取 `src/data/handwrittenHome.ts` 的 `HANDWRITTEN_HOME_DATA`，两者分别提供中英文内容。

手拙版首页按“现在的屏显工作 → 大学时的动效 → 比亚迪与 Quality → 持续的动效实验 → 开发工具 → 生活”组织，开场加五段叙述，不展示章节编号。开场两段说明共用字号、颜色、行距及宽度，只以段间距区分，不把第二段降为小字。文案、段落中的项目链接和 widget 的排列都维护在 `src/data/handwrittenHome.ts`，只影响手拙版首页。

正文项目链接按 `projectId` 复用 `HandProjectDoodle.tsx` 导出的 `ProjectDoodle`，在名称前显示对应小图形，不复制图标或额外维护映射。行内模式略加线宽以适应正文尺寸，不带 Work 列表的外框、封面和星芒；图形与首个词保持同行，其余文字正常换行。默认静止，悬停或键盘聚焦时轻微抬起倾斜，不改变行高；减少动态效果时保持静止。装饰 SVG 对辅助技术隐藏，链接仍使用可读项目名称与共享详情地址。

章节的 `widgets` 使用结构化的项目引用：`type: 'projects'`、`layout` 和 `items`。布局可选 `pair / feature / reel / tools / photos`；每个 item 通过 `projectId` 从共享 `PROJECTS` 解析封面、名称和稳定详情地址，`imageIndex` 可指定项目全部 gallery 图片展开后的索引，未设置则使用封面。不创建第二份项目记录。`HomeStoryWidgets.tsx` 负责图片拼贴，样式独立放在 `src/styles/home-story-widgets.css`；细 SVG 手绘边框包住图片，不加胶带、卡片底座或重复标题。图片仍可点击、键盘聚焦，名称保留在替代文本及无障碍标签中；加载失败时显示有名称的入口。手机按各组图片的比例缩放，工具截图保留一竖一横的错位组合，不依赖悬停。选图优先展示实际功能：Quality 使用车型检索界面，OP 使用部署确认面板，MotionWorkbench 使用曲线工作区。

widget 的装饰人物由 item 的 `figures` 配置：`anchor` 表示依附图片的哪个角，`pose` 和 `alternates` 限定适合该位置的姿势。姿势类型与组合逻辑在 `src/data/handwrittenCharacters.ts`，16 个原创 SVG 在 `public/illustration-studies/widget-*.svg`，由 `HandDrawnMotion.tsx` 登记渲染。人物把边框当作支点，包含倒立、缝边、垂钓、放风筝式漂浮等动作；不再使用推圆球、扶推画框的姿势。不要把人物放进项目记录或图片素材中，也不要在组件里按项目名称分支。新增姿势时同时登记类型、SVG 与渲染入口，再在内容配置中选择适合的锚点。

每次进入手拙版首页，人物在候选范围内重新组合；匹配算法优先保证同页姿势不重复，并避开上一次各位置的姿势，候选不足时回退到可用组合。`homeCharacterTargets` 把开场产品和下文项目映射为通用 `id` 与 `figures`，产品使用 `product-` 前缀，项目保留原 ID；目前共十一个位置，通过连续 100 次组合测试。上次组合保存在 `sessionStorage` 的 `young-home-character-cast`；存储受限时仍能随机生成。当前组合保存在 Home 状态中，切换语言不会重新抽取。hover 与键盘焦点同时驱动人物局部 SVG，以及 `.hand-home-collage-art` 内图片、边框与人物的整体轻微抬起和倾斜；外层链接的占位及正文布局保持稳定。不同位置交替使用小幅倾角，宽幅截图的角度更小；移出或失焦后归位。案例样张的 `interactive={false}` 模式保持静态；触屏保留完整静态姿态，离屏暂停，系统减少动态效果时仅展示第一帧。现役人物统一为小头、宽衣身、短脚的轮廓；`*-v1.svg` 是早期归档，仅用于插画预览页的改稿比较。

开场的 `products` 维护稳定 `id`（`HomeProductId`）、`media: { src, outlineSrc, alt }` 与可选人物 `figures`，不显示产品名称。`HomeProductCollage` 把真实产品抠图直接放在页面上，细墨线稍微偏出实物轮廓，保留窄小留白；人物贴合外壳、手柄等支点。轮廓资产由抠图路径等距采样生成，计算朝外法线并仅保留轻微的起伏与笔压变化，使用 `HandDrawnMotion` 的预制帧模式播放；默认整组静止在第一帧；鼠标悬停时墨线以 960 ms 一轮重画，产品与人物作为同一组轻微抬起、倾斜，移出后归位。外层占位和正文保持稳定，离屏暂停并尊重减少动态效果设置。开场使用固定宽高比的拼贴画布，以百分比维护产品位置和大小：左侧大眼仔略向左倾，中间小冰块放低并向右倾，右侧牙刷放大、向上伸展；手机同比例缩放。产品的初始倾角放在 `rotate`，悬停位移放在 `transform`，人物与实物一起运动。小冰块上方由 `ProductSparkles` 绘制三颗疏落星芒，其中一颗淡黄填色；默认静止，悬停小冰块时按 120 ms 间隔各闪动一次，移出后恢复。星芒跟随同一场景缩放和运动，不接收鼠标事件。触屏及减少动态效果时保持静态，产品展示没有假点击入口。`HandCollageArt` 负责项目截图边框，`HandCollageFigures` 是两类拼贴共用的人物渲染。开场已撤下放大镜观察植物的独立人物插画，保留顶部地图场景；原稿继续用于 Young 25 的人物研究、封面和动效样张。音乐入口通过 `HomeStoryPart` 的 `contact` 引用共享 `CONTACT_LINKS`。新界面的展示组件位于 `components/handwritten/`，首页基础排版位于 `src/styles/handwritten.css`；国际主义版继续读取原有 `HOME_DATA`。

手拙版各页顶部统一使用 `HandDrawnPanorama` 横向插画，五幅独立的场景源文件（其中阅读场景作为研究稿保留）位于 `public/illustration-studies/panorama-*.svg`，分别绘制人物、环境和动作。Home 地图的纸张边缘、折痕、山峰及人物手持地图都使用略带弯曲和不规则起伏的路径；新添轮廓沿用这一笔触，不使用尺规直线或规则三角形山峰。场景随容器宽高重新组合，手机端使用 68–80px 高的横幅，在保持人物比例的同时展示两侧细节；离屏或标签页隐藏时暂停动画，并遵循系统减少动态效果的设置。横幅是可聚焦的原生按钮，点击、轻触或键盘激活后播放一次约 3 秒的分段演绎：Home 路线延伸后逐笔画出山峰，Work 先逐笔画出图形并填色，再让蓝、红、黄三块图形沿错开的弧线飞出画框、停顿并回到原位；飞行使用独立外层的位移，内层保留描线、填色和毛边，不旋转或缩放图形，Explore 从茎、叶到花逐笔生长，Contact 声波、暖色去程线与蓝色回程线按通话顺序逐笔出现，纸飞机只保留默认飘动；线条按实际路径长度以抽帧停顿逐笔绘制，配合原有三幅轮廓的毛边抖动，先描轮廓再淡入色块，最后约 600 ms 消隐新线稿并恢复原画面；人物的微循环和轮廓抽帧全程持续，不拉长 idle、不整体缩放或甩动人物，播放期间不叠加。演绎时长统一读取 `HANDWRITTEN_DESIGN.motion.performanceDuration`。Young 25 的 `young-motion` 模块由 `MotionStudy.tsx` 直接复用这四个场景，`STUDY_INTERACTIONS` 只维护样张顺序与中英文说明；微循环研究的暂停按钮仅控制该区域，不影响上方点击演绎。SVG 元素通过 `useMemo` 保持稳定，切换播放状态不会重写原始 SVG、卸载动作节点或打断演绎。动作集中在 `components/handwritten/panoramaActions.ts`，新增的叙事线稿保留在各 SVG 的 `pan-action-detail` 图层，默认隐藏；离屏及页面隐藏时结束演绎，减少动态效果时仅短暂显现线稿，不产生位移。Work、Explore 和 Contact 使用同一个 `PageHeading`，标题与首页共用字号和行高，联系信息放在页头下方。桌面侧栏随滚动固定在左侧，长页面右下角提供回到顶部按钮；手机端按钮避开底部导航。手机左上角显示当前页面名称，并支持连续点击两次切换风格，底部保留导航。Work、Explore、Contact 的重复页面标题和小图标在手机端视觉隐藏，保留无障碍一级标题；Home 的自我介绍及详情、日志标题正常显示。

字体声明统一放在 `src/styles/handwritten-fonts.css`，构建不再依赖 Git 排除的 `.local-font-lab/`。当前设计实验实际使用的 JaaamForHeytea、HeyteaSans、FZFWZhuZiHei-L 和用户提供的福芦灵感喝茶体统一放在 `src/assets/fonts/`，由 Vite 打包并处理 GitHub Pages 部署路径，保留分片字符范围和系统字体回退。来源、作者说明及逐文件 SHA-256 见该目录的 `README.md` 和 `sources.json`；来源标注不代表这些字体都采用开源许可。本机实验目录可以存在，但不能再作为必需构建输入。 中文标题、导航和 Ask AI 标题统一使用 `FuluHecha`，英文和正文保留原字体。`scripts/subset-display-font.py` 从已跟踪的 `FuluHecha.ttf` 生成按需 WOFF2 分片；常用标题与导航优先小包，其余保留全字集。原寒蝉字体保留为历史研究素材，不再由正式页面加载。


## 浏览层级与探索内容

一级导航统一为 Home / Work / Explore / Contact，由 `src/data/navigation.ts` 同时提供中英文。旧项目日志地址 `/articles/:category/:id` 保留，主要通过对应作品的“开发日志”入口访问；浏览日志时主导航高亮 Explore。教育页不再作为独立内容维护，既有 Young 24 案例中的历史结构图保留。

Work 的默认视图由 `components/WorkCollection.tsx` 渲染：Selected / 精选只展示六个项目，不再追加 More Work 列表。精选顺序只在 `src/data/projectCuration.ts` 的 `FEATURED_PROJECT_IDS` 中编辑，不改变项目身份、源文件顺序与标签。选择具体方向后显示该方向完整作品。筛选内部仍保留 `Category.ALL` 与旧路由，Selected 是显示名称。原“日常练习”入口移到 Explore；旧 `/portfolio/practice` 地址继续兼容。

Work 与 Explore 的筛选共用 `components/CollectionFilters.tsx` 和 `collection-filters.css`：同样的间距、点击区域和选中下划线，手机端固定单行并横向滚动，不换行。Work 的筛选通过路由链接组织，Explore 保留按钮筛选。

Explore 的双语编排放在 `src/data/explorations.ts`，每条由稳定 `id`、方向 `kind`、中英文标题/一句说明和 `source` 组成。项目使用 `{ type: 'project', projectId }` 引用作品封面，独立实验使用 `{ type: 'experiment', path, image }` 指定路由和封面，浏览列表不从图库抽图，也不插入案例内的规范演示。Work 与 Explore 共用 `components/ProjectCover.tsx`，统一读取 `project.image`、解析部署路径、懒加载与 4:3 裁切。项目标题用正文无衬线，手写字体保留在页面标题与导航；Work 图标位于类型信息一行，长标题独占整行。`components/ExplorationSection.tsx` 为两套视觉共享展示与筛选，国际主义版另加自己的页面外壳。“片段 / Fragments”是筛选栏中的独立媒体视图，继续读取 `practice.ts`，不添加为空的项目方向；全部和动效列表底部不再追加练习集。`components/PracticeMasonry.tsx` 延续旧版 Practice 的随机编排和原始素材比例，两套视觉共用：桌面三列、手机两列，不再使用单播放器或数字选择器。素材顺序在本次页面加载内保持稳定；视频进入视口才加载并静音循环播放，离屏、页面隐藏或离开 Tab 时暂停；系统开启减少动态效果时提供手动播放控件。样式独立放在 `components/practice-masonry.css`。

长作品详情共用 `ProjectContents`，从 `sections` 自动生成目录，少于三个章节不展示。`hideTitle` 的延续内容和空标题不进入目录；标题前的章节序号从目录短标题中移除。锚点由 `projectChapters.ts` 根据项目 ID 与块序号生成，两套视觉和中英文使用相同目标；通过按钮滚动，不修改 HashRouter 路由。目录滚动时固定，桌面和手机都以当前章节与可展开列表呈现；选择章节后关闭列表，考虑固定栏偏移并把键盘焦点移到内容。样张异步变高时重新计算当前章节，遵循减少动态效果设置。

新增探索时优先引用已有作品或练习；交互规范与视觉研究留在所属案例内，沿用现有 HTML 登记机制。增改章节无需在页面组件里再手写一份目录。`test:content` 同时检查精选引用、所有项目的分类可达性、探索封面引用、首页产品素材、双语章节锚点和四项导航。

首页不再后台预加载全部作品封面；精选与探索图片沿用浏览器懒加载。图标、人物和历史场景原稿继续保留在 Young 25 研究中。

手拙版 Home 的 TORRAS 产品照片在 `src/data/handwrittenHome.ts` 中按产品 ID 编排，中英文共用素材路径与人物配置，仅替代文本本地化。原图在 `design-sources/torras-products/`；`scripts/prepare-home-products.mjs` 导出 `public/project-assets/torras-products/` 下的透明抠图与 SVG 轮廓，处理方式见该目录 README。牙刷图使用单支去背景构图，原图缺失处只作拼贴末端修整，非商品底部结构复原。原国际主义 Home 的数据与组件继续独立。


### Young 25 字体实验

`projects/young-25/typefaces/` 保留历史中文展示字体对照：开发服务下访问 `/projects/young-25/typefaces/`，比较寒蝉手拙体、851 手写杂书、寒蝉拙楷、站酷快乐体及上一轮候选，可在真实首页的临时 iframe 中切换字体与预览宽度。候选字体仅用于试样，不改变生产组件；实验页由项目资源登记表纳入构建，原始来源、授权、试样字集和生成方式见 `projects/young-25/typefaces/README.md`。正式字体继续由 `src/styles/handwritten-fonts.css` 统一管理。

逐字粗细校准位于 `/projects/young-25/typefaces/weight.html`：以「你好」为固定参照，对 11 个目标字独立设置视觉粗细，提供滑块、数值输入、标题/导航语境、本机保存及 JSON 导出。基准值读取 `HANDWRITTEN_DESIGN.displayStrokeTrim`，试验参数不自动应用到正式网站；用户确认的 11 个字 `-0.006 em` 维护在 `HANDWRITTEN_DESIGN.displayGlyphStrokeEm`，由 `HandDisplayText` 统一用于标题、导航和手机页名。此校准页以 `young-type-calibration` 注册并进入 Young 25 字体章节，随多页面构建发布，保留研究过程与后续实验入口，详见 `projects/young-25/typefaces/README.md`。

### 智能硬件产品案例

大眼仔、小冰块 Vision、锐舞泡泡仔分别由 `src/data/projects/torrasBigEye.ts`、`torrasLittleIce.ts`、`ranvooBubble.ts` 独立组织，稳定 ID 为 `torras-big-eye`、`torras-little-ice`、`ranvoo-bubble`。三者进入 Work 精选前排，也可由交互/动态影像方向进入；原有作品继续保留在各自方向。手拙版 Home 产品数据通过 `projectId` 链接同一记录，图片位置与人物互动不变；国际主义 Home 不新增叙事内容。

案例继续使用现有 text / gallery / embed 内容块。新增 `project-embeds/hardware-products/` 作为共享 HTML 模块，仅渲染 `src/data/hardwareProducts.ts` 中的结构化资料：market 展示产品/市场数据与竞品分析，interaction 展示公开行为与设计关注点，sources 展示来源链接和适用范围。九个面板统一登记在 `projectEmbeds.ts`，自然高度沿用 `useEmbedSize`，随两套视觉与中英文自适应。后续补充方案、调研与视频应继续插入各项目 sections，不复制整页组件或新建分类项目数组。

公开来源核对日期为 2026-11-29。产品图、价格、行业数据与设计分析分别标明来源和口径；未核验的单款销量保持未披露，不用其他 SKU 或品牌数据代填。用户调研、设计过程与成果指标在取得真实材料后补充；当前验证方向不代表已完成研究。媒体素材清单见 `public/project-assets/torras-products/CASE-STUDIES.md` 与 `case-image-sources.json`。`node scripts/prepare-hardware-projects.mjs` 从已提交的本地素材重建封面，不引入构建时下载依赖。
