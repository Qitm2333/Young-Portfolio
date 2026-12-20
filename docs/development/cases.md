# 案例与归档

[工作手册](../README.md) · [网站架构](architecture.md) · [作品维护](project-management.md) · [案例与归档](cases.md) · [案例资料来源](project-case-sources.md)

## 社交发布图版

Explore → Generative 的「连接 / Connection」是独立实验（`#/explore/connection`），展示六组 3:4 动态图版。网页视频和静帧位于 `public/experiments/connection/`；每幅图直达对应的 Motion Edition 参数，页尾保留最初的 Playground。原项目地址自动跳转至实验页。

`projects/young-25/vibe-design/` 是“VibeDesign 的第一天”的独立动态画册，包含 8 张 1080 × 1440（3:4）图版。开发时访问 `/projects/young-25/vibe-design/`；构建后使用同一相对路径，叠加部署的基础路径。`?page=1&capture=1` 打开隐藏工具栏的单张录制画面。

本期顺序和元信息在 `src/data/vibeDesign.ts`，构图和动效位于本期目录，复用共享字体、光学校正与 SVG 人物。未来新一期按所属项目独立组织，通过资源表进入构建；Mac 可逐帧导出并验证 JPG / MOV 配对的 Live Photo，再导入照片相册；生成媒体保存在仓库外。详细维护与导出方式见 [图版说明](../../projects/young-25/vibe-design/README.md)。

## Young 25 视觉更新

“Young 25 · A personal visual refresh”的稳定 ID 为 `young-visual-refresh`，路径为 `/portfolio/project/young-visual-refresh`；旧的 `/portfolio/graphic/young-visual-refresh` 继续兼容。双语文案、章节顺序与素材引用位于 `src/data/projects/young25.ts`，由 `projects/index.ts` 登记，通过方向标签出现在多个作品列表中。

案例正文按七个章节组织：字体、色彩、图标、人物、场景动效、首页拼贴、桌面与手机应用，开篇与参考各一段。六个 HTML 内容块各承担一种展示任务；场景集中在动效章，不再在正文重复陈列静态横幅，人物动效不再重复展示独立插画。完整五幅场景和逐字校准工具仍通过项目资源入口保留，`young-overview` 用于独立封面查看和采集。

HTML 入口为 `projects/young-25/visual-language/index.html`，`main.tsx` 按 `panel` 渲染样张，`study.css` 负责内部排版。`TypographyStudy.tsx` 使用正式 `--hand-display` 字体栈与 `HandDisplayText` 绘制中文，不能在样张中另写旧字体；字号、全局减薄与逐字校准表均读取 `handwrittenDesign.ts`，正文只展示最终参数，完整校准工具从项目资源入口打开。动态图标、人物、场景以及项目小图形，分别复用 `HandDrawnMotion`、`HandDrawnPanorama`、`HandProjectDoodle` 与现役 SVG。项目图形由 `HandProjectDoodle.tsx` 的 `PROJECT_DOODLE_IDS` 登记表与共享项目数据关联，自动展示全部已绘制且有项目记录的图形，不另写抽样清单。样张使用 `interactive={false}`，静态呈现，不生成跳转链接。基础参数与网站同源，插画中各自绘制的局部色彩仍由对应 SVG 管理。

图标样张中的 `IconGuidelines.tsx` 展示尺寸及等比缩放的实际线宽、64 × 64 绘制网格、视觉校准原则、触控范围建议与静态导航状态。尺寸/线宽从 `handwrittenDesign.ts` 计算；用途文案及 24px 图形配 44px 触控范围的建议放在 `youngVisualStudy.ts` 的 `ICON_UI_STUDY`，不冒充全站已统一的控件标准。状态图示沿用现有导航的文字、黄色标记和焦点框，不注册交互。项目小图形桌面每行四个，460px 及以下每行两个。

`young-characters` 与 `young-widgets` 两个样张由 `CharacterStudies.tsx` 渲染，内部排版放在 `character-studies.css`。人物图版先通过 `STUDY_STANDALONE_ILLUSTRATIONS` 展示三幅独立插画，随后从 `HAND_CHARACTER_POSES` 派生 widget 姿态完整清单，双语名称与四个优先展示的姿态在 `youngVisualStudy.ts` 中维护；直接引用现役 `widget-*.svg`，桌面每行四个，手机每行两个。拼贴样张通过 `chapterId` 引用手拙首页的 widget 编排，再从共享项目记录读取图片，固定展示倒立、垂钓、缝边与漂浮等姿态。复用 `HomeStoryWidgets` 的 `interactive={false}` 模式，不复制拼贴实现，不读取或改写首页的随机组合，不生成链接、悬停动作或可聚焦入口。首页继续使用默认交互模式。作品文案单独说明造型原则、动作含义、锚点关系、每次进入时的组合规则和移动端适配。

静态封面、字体样张与应用截图存放在 `public/project-assets/young-visual-refresh/`，采集时间与方式见该目录的 README。手动运行 `node scripts/capture/capture-young25.mjs --url=http://127.0.0.1:4173/Young-Portfolio/` 从当前页面重新采集，等待字体和可见图片加载完成后再截图；不参与构建或 CI。字体或视觉方案更新时同步更新本案例快照，归档 Young 24 的截图保持原样。

封面只保留 Young 25、开场文字与右侧人物插画，不再放版本小字和底部分类小字。桌面封面左右排布，窄屏上下排布；封面采集后更新 `cover.webp`，保证页面用到的静态图与样张一致。

章节外壳统一使用 `ProjectSection`，`hideTitle` 只隐藏标题，保留与上一段之间的间距。两套排版的字号、行高、段间距集中在 `project-content.css` 的 edition 变量中：国际主义版正文 15px / 1.9，阅读宽度上限 780px；手机正文 14px。手拙版项目详情由 `.hand-project-detail` 独立管理阅读排版：项目标题使用正文无衬线 27–34px / 1.4，Video、Gallery、设计理念及结构化章节标题统一为正文无衬线 24px / 1.5（手机 22px）。详情开头不渲染方向小标签及 `project.image` 列表封面，标题与简介、项目资料和内容块直接衔接；列表封面数据、正文图库与国际主义版保留各自用途。样张内部维持自己的视觉身份，字号跟随样张容器并设上限，避免随宽 iframe 无限制放大。

规范从实际实现中提炼，区分已经落地的参数和仍在试验的造型方向。重复使用的参数与实现共用来源；未抽取的数值不另抄一份并当作已统一规范。

## Young 25 字体实验

`projects/young-25/typefaces/` 保留历史中文展示字体对照：开发服务下访问 `/projects/young-25/typefaces/`，比较寒蝉手拙体、851 手写杂书、寒蝉拙楷、站酷快乐体及上一轮候选，可在真实首页的临时 iframe 中切换字体与预览宽度。候选字体仅用于试样，不改变生产组件；实验页由项目资源登记表纳入构建，原始来源、授权、试样字集和生成方式见 `projects/young-25/typefaces/README.md`。正式字体继续由 `src/styles/handwritten-fonts.css` 统一管理。

逐字粗细校准位于 `/projects/young-25/typefaces/weight.html`：以「你好」为固定参照，对 11 个目标字独立设置视觉粗细，提供滑块、数值输入、标题/导航语境、本机保存及 JSON 导出。基准值读取 `HANDWRITTEN_DESIGN.displayStrokeTrim`，试验参数不自动应用到正式网站；用户确认的 11 个字 `-0.006 em` 维护在 `HANDWRITTEN_DESIGN.displayGlyphStrokeEm`，由 `HandDisplayText` 统一用于标题、导航和手机页名。此校准页以 `young-type-calibration` 注册并进入 Young 25 字体章节，随多页面构建发布，保留研究过程与后续实验入口，详见 `projects/young-25/typefaces/README.md`。

## Young 24 国际主义版本归档

“Young 24 · A place for the work”记录 24 岁时开始搭建的个人网站，仓库初始提交为 `f4921a8`（2025-12-15）。稳定 ID 为 `young-24`，路径为 `/portfolio/project/young-24`；源记录在 `src/data/projects/young24.ts`。它是独立作品，不复制整个旧版应用，也不改变两套首页。

案例依次组织信息架构、网格与响应式、字体色彩与状态、桌面应用、手机应用、持续维护与反思。三份英文 HTML 样张由 `project-embeds/young24/` 提供，登记 ID 为 `young24-structure / young24-grid / young24-foundations`；`young24-overview` 用于独立封面查看和采集。

`src/data/young24Study.ts` 保存归档版本的样张参数与英文编排，参考提交 `08195d9`，不随全站主题参数自动改变。截图从该提交的临时只读归档启动后采集，保留当前国际主义版本及后续修复的状态，不声称所有功能都在最初版本完成。素材存放在 `public/project-assets/young-24/`，来源与采集方式见其 README。案例不补写未开展的用户研究或效果数据。

## 产品案例的资料补全

Quality（`ux1`）和 Ruralit（`ux2`）保留原 ID 与既有图片、视频，按任务链补入双语说明；新增 MotionWorkbench（`motion-workbench`）与 OP-Embedded-Studio（`op-embedded-studio`）两条独立记录，这两个工具项目的展示方向只归入应用开发（`dev`），保留各自的内容标签。项目支持多个方向，具体归属由各自的 `common.tagIds` 决定，不复制数据。现有两个首页继续各自组织内容，手拙版中两处原有工具名称接入项目详情链接。

本轮六份英文说明图使用 `project-embeds/project-studies/` 同一个入口，通过 `src/data/projectStudyPanels.ts` 编排并登记到 `projectEmbeds.ts`。它们是静态流程与机制图，沿用共享的尺寸通信，不引入另一套内容块。项目正文、图像、视频仍保留在项目的 `sections` 中，不把整份案例塞进 iframe。

这六份说明图统一使用纯白底、黑色字与少量强调色，只保留标题、步骤插图及一句必要说明；实现状态、来源和边界写在案例正文及资料记录中，不重复塞进图内的小字。新增产品封面采用项目名、线条与实际产品画面，源稿为各素材目录的 `cover.svg`。运行 `node scripts/assets/render-project-covers.mjs` 可从仓库内素材重建 MotionWorkbench 与 OP-Embedded-Studio 的 SVG / WebP 封面；OP 的作者原封面保存在其素材目录中，便于追溯裁图来源。

`docs/development/project-case-sources.md` 记录四个仓库的参考提交、已核对文件、实现边界与后续补调研的位置；各素材目录的 README 记录图片来源。Quality 的 AI 整理、对话与报告按已实现呈现，会议功能单独作为原型；Ruralit 的服务概念与技术储备、MotionWorkbench 尚未接入的 Agent、OP 的实验 Wi-Fi 都与实际能力分开。暂不补写未提供的调研和成效数字。

## 智能硬件产品案例

大眼仔、小冰块 Vision、锐舞泡泡仔分别由 `src/data/projects/torrasBigEye.ts`、`torrasLittleIce.ts`、`ranvooBubble.ts` 独立组织，稳定 ID 为 `torras-big-eye`、`torras-little-ice`、`ranvoo-bubble`。三者进入 Work 精选前排，也可由交互/动态影像方向进入；原有作品继续保留在各自方向。手拙版 Home 产品数据通过 `projectId` 链接同一记录，图片位置与人物互动不变；国际主义 Home 不新增叙事内容。

案例继续使用现有 text / gallery / embed 内容块。新增 `project-embeds/hardware-products/` 作为共享 HTML 模块，仅渲染 `src/data/hardwareProducts.ts` 中的结构化资料：market 展示产品/市场数据与竞品分析，interaction 展示公开行为与设计关注点，sources 展示来源链接和适用范围。九个面板统一登记在 `projectEmbeds.ts`，自然高度沿用 `useEmbedSize`，随两套视觉与中英文自适应。后续补充方案、调研与视频应继续插入各项目 sections，不复制整页组件或新建分类项目数组。

公开来源核对日期为 2026-11-29。产品图、价格、行业数据与设计分析分别标明来源和口径；未核验的单款销量保持未披露，不用其他 SKU 或品牌数据代填。用户调研、设计过程与成果指标在取得真实材料后补充；当前验证方向不代表已完成研究。媒体素材清单见 `public/project-assets/torras-products/CASE-STUDIES.md` 与 `case-image-sources.json`。`node scripts/assets/prepare-hardware-projects.mjs` 从已提交的本地素材重建封面，不引入构建时下载依赖。
