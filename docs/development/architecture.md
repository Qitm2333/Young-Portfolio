# 网站架构与界面

[工作手册](../README.md) · [网站架构](architecture.md) · [作品维护](project-management.md) · [案例与归档](cases.md)

## 网站源码

根目录的 `index.html` 只加载一次 `src/main.tsx`，由它引入 `src/styles/index.css` 并挂载 `src/App.tsx`。网站组件在 `src/components/`，数据与类型分别在 `src/data/`、`src/types.ts`，双语项目数据由 `src/constants.ts` 组装。独立作品仍在 `projects/`，不放在网站组件目录内。

## 浏览层级与探索内容

一级导航统一为 Home / Work / Explore / Contact，由 `src/data/navigation.ts` 同时提供中英文。旧项目日志地址 `/articles/:category/:id` 保留，主要通过对应作品的“开发日志”入口访问；浏览日志时主导航高亮 Explore。教育页不再作为独立内容维护，既有 Young 24 案例中的历史结构图保留。

Work 的默认视图由 `src/components/WorkCollection.tsx` 渲染：Selected / 精选只展示六个项目，不再追加 More Work 列表。精选顺序只在 `src/data/projectCuration.ts` 的 `FEATURED_PROJECT_IDS` 中编辑，不改变项目身份、源文件顺序与标签。选择具体方向后显示该方向完整作品。筛选内部仍保留 `Category.ALL` 与旧路由，Selected 是显示名称。原“日常练习”入口移到 Explore；旧 `/portfolio/practice` 地址继续兼容。

Work 与 Explore 的筛选共用 `src/components/CollectionFilters.tsx` 和 `collection-filters.css`：同样的间距、点击区域和选中下划线，手机端固定单行并横向滚动，不换行。Work 的筛选通过路由链接组织，Explore 保留按钮筛选。

Explore 的双语编排放在 `src/data/explorations.ts`，每条由稳定 `id`、方向 `kind`、中英文标题/一句说明和 `source` 组成。项目使用 `{ type: 'project', projectId }` 引用作品封面，独立实验使用 `{ type: 'experiment', path, image }` 指定路由和封面，浏览列表不从图库抽图，也不插入案例内的规范演示。Work 与 Explore 共用 `src/components/ProjectCover.tsx`，统一读取 `project.image`、解析部署路径、懒加载与 4:3 裁切。项目标题用正文无衬线，手写字体保留在页面标题与导航；Work 图标位于类型信息一行，长标题独占整行。`src/components/ExplorationSection.tsx` 为两套视觉共享展示与筛选，国际主义版另加自己的页面外壳。“片段 / Fragments”是筛选栏中的独立媒体视图，继续读取 `practice.ts`，不添加为空的项目方向；全部和动效列表底部不再追加练习集。`src/components/PracticeMasonry.tsx` 延续旧版 Practice 的随机编排和原始素材比例，两套视觉共用：桌面三列、手机两列，不再使用单播放器或数字选择器。素材顺序在本次页面加载内保持稳定；视频进入视口才加载并静音循环播放，离屏、页面隐藏或离开 Tab 时暂停；系统开启减少动态效果时提供手动播放控件。样式独立放在 `src/components/practice-masonry.css`。

长作品详情共用 `ProjectContents`，从 `sections` 自动生成目录，少于三个章节不展示。`hideTitle` 的延续内容和空标题不进入目录；标题前的章节序号从目录短标题中移除。锚点由 `projectChapters.ts` 根据项目 ID 与块序号生成，两套视觉和中英文使用相同目标；通过按钮滚动，不修改 HashRouter 路由。目录滚动时固定，桌面和手机都以当前章节与可展开列表呈现；选择章节后关闭列表，考虑固定栏偏移并把键盘焦点移到内容。样张异步变高时重新计算当前章节，遵循减少动态效果设置。

新增探索时优先引用已有作品或练习；交互规范与视觉研究留在所属案例内，沿用现有 HTML 登记机制。增改章节无需在页面组件里再手写一份目录。`test:content` 同时检查精选引用、所有项目的分类可达性、探索封面引用、首页产品素材、双语章节锚点和四项导航。

首页不再后台预加载全部作品封面；精选与探索图片沿用浏览器懒加载。图标、人物和历史场景原稿继续保留在 Young 25 研究中。

手拙版 Home 的 TORRAS 产品照片在 `src/data/handwrittenHome.ts` 中按产品 ID 编排，中英文共用素材路径与人物配置，仅替代文本本地化。原图在 `design-sources/torras-products/`；`scripts/assets/prepare-home-products.mjs` 导出 `public/project-assets/torras-products/` 下的透明抠图与 SVG 轮廓，处理方式见该目录 README。牙刷图使用单支去背景构图，原图缺失处只作拼贴末端修整，非商品底部结构复原。原国际主义 Home 的数据与组件继续独立。

## 双风格视觉实验

桌面点击左上角 Young，在原风格和手写新风格之间切换；手机在左上角当前页面名称上连续点击两次切换，两套界面都提供入口，单次触摸不触发。`MobilePageTitle` 统一处理 380 ms 内的双击及键盘/辅助技术的单次激活，由 App 的 `MobileStyleContext` 提供切换行为。首次访问默认显示手拙风格，选择保存在本地；切换保留当前路由、作品或项目日志、分类及语言。Option / Alt + 点击 Young 切换原有编辑模式。

两套界面共用 `PROJECTS`、探索内容、项目日志 Markdown 加载器、`CONTACT_DATA` 和四项主导航配置。教育页、验证逻辑和专用加密数据已移除，旧 `/about` 链接重定向到 `/home`。首页内容按版本独立维护：国际主义首页读取 `src/data/home.ts` 的 `HOME_DATA`，手拙版首页读取 `src/data/handwrittenHome.ts` 的 `HANDWRITTEN_HOME_DATA`，两者分别提供中英文内容。

手拙版首页按“现在的屏显工作 → 大学时的动效 → 比亚迪与 Quality → 持续的动效实验 → 开发工具 → 生活”组织，开场加五段叙述，不展示章节编号。开场两段说明共用字号、颜色、行距及宽度，只以段间距区分，不把第二段降为小字。文案、段落中的项目链接和 widget 的排列都维护在 `src/data/handwrittenHome.ts`，只影响手拙版首页。

正文项目链接按 `projectId` 复用 `HandProjectDoodle.tsx` 导出的 `ProjectDoodle`，在名称前显示对应小图形，不复制图标或额外维护映射。行内模式略加线宽以适应正文尺寸，不带 Work 列表的外框、封面和星芒；图形与首个词保持同行，其余文字正常换行。默认静止，悬停或键盘聚焦时轻微抬起倾斜，不改变行高；减少动态效果时保持静止。装饰 SVG 对辅助技术隐藏，链接仍使用可读项目名称与共享详情地址。

章节的 `widgets` 使用结构化的项目引用：`type: 'projects'`、`layout` 和 `items`。布局可选 `pair / feature / reel / tools / photos`；每个 item 通过 `projectId` 从共享 `PROJECTS` 解析封面、名称和稳定详情地址，`imageIndex` 可指定项目全部 gallery 图片展开后的索引，未设置则使用封面。不创建第二份项目记录。`HomeStoryWidgets.tsx` 负责图片拼贴，样式独立放在 `src/styles/home-story-widgets.css`；细 SVG 手绘边框包住图片，不加胶带、卡片底座或重复标题。图片仍可点击、键盘聚焦，名称保留在替代文本及无障碍标签中；加载失败时显示有名称的入口。手机按各组图片的比例缩放，工具截图保留一竖一横的错位组合，不依赖悬停。选图优先展示实际功能：Quality 使用车型检索界面，OP 使用部署确认面板，MotionWorkbench 使用曲线工作区。

widget 的装饰人物由 item 的 `figures` 配置：`anchor` 表示依附图片的哪个角，`pose` 和 `alternates` 限定适合该位置的姿势。姿势类型与组合逻辑在 `src/data/handwrittenCharacters.ts`，16 个原创 SVG 在 `public/illustration-studies/widget-*.svg`，由 `HandDrawnMotion.tsx` 登记渲染。人物把边框当作支点，包含倒立、缝边、垂钓、放风筝式漂浮等动作；不再使用推圆球、扶推画框的姿势。不要把人物放进项目记录或图片素材中，也不要在组件里按项目名称分支。新增姿势时同时登记类型、SVG 与渲染入口，再在内容配置中选择适合的锚点。

每次进入手拙版首页，人物在候选范围内重新组合；匹配算法优先保证同页姿势不重复，并避开上一次各位置的姿势，候选不足时回退到可用组合。`homeCharacterTargets` 把开场产品和下文项目映射为通用 `id` 与 `figures`，产品使用 `product-` 前缀，项目保留原 ID；目前共十一个位置，通过连续 100 次组合测试。上次组合保存在 `sessionStorage` 的 `young-home-character-cast`；存储受限时仍能随机生成。当前组合保存在 Home 状态中，切换语言不会重新抽取。hover 与键盘焦点同时驱动人物局部 SVG，以及 `.hand-home-collage-art` 内图片、边框与人物的整体轻微抬起和倾斜；外层链接的占位及正文布局保持稳定。不同位置交替使用小幅倾角，宽幅截图的角度更小；移出或失焦后归位。案例样张的 `interactive={false}` 模式保持静态；触屏保留完整静态姿态，离屏暂停，系统减少动态效果时仅展示第一帧。现役人物统一为小头、宽衣身、短脚的轮廓；`*-v1.svg` 是早期归档，仅用于插画预览页的改稿比较。

开场的 `products` 维护稳定 `id`（`HomeProductId`）、`media: { src, outlineSrc, alt }` 与可选人物 `figures`，不显示产品名称。`HomeProductCollage` 把真实产品抠图直接放在页面上，细墨线稍微偏出实物轮廓，保留窄小留白；人物贴合外壳、手柄等支点。轮廓资产由抠图路径等距采样生成，计算朝外法线并仅保留轻微的起伏与笔压变化，使用 `HandDrawnMotion` 的预制帧模式播放；默认整组静止在第一帧；鼠标悬停时墨线以 960 ms 一轮重画，产品与人物作为同一组轻微抬起、倾斜，移出后归位。外层占位和正文保持稳定，离屏暂停并尊重减少动态效果设置。开场使用固定宽高比的拼贴画布，以百分比维护产品位置和大小：左侧大眼仔略向左倾，中间小冰块放低并向右倾，右侧牙刷放大、向上伸展；手机同比例缩放。产品的初始倾角放在 `rotate`，悬停位移放在 `transform`，人物与实物一起运动。小冰块上方由 `ProductSparkles` 绘制三颗疏落星芒，其中一颗淡黄填色；默认静止，悬停小冰块时按 120 ms 间隔各闪动一次，移出后恢复。星芒跟随同一场景缩放和运动，不接收鼠标事件。触屏及减少动态效果时保持静态，产品展示没有假点击入口。`HandCollageArt` 负责项目截图边框，`HandCollageFigures` 是两类拼贴共用的人物渲染。开场已撤下放大镜观察植物的独立人物插画，保留顶部地图场景；原稿继续用于 Young 25 的人物研究、封面和动效样张。音乐入口通过 `HomeStoryPart` 的 `contact` 引用共享 `CONTACT_LINKS`。新界面的展示组件位于 `src/components/handwritten/`，首页基础排版位于 `src/styles/handwritten.css`；国际主义版继续读取原有 `HOME_DATA`。

手拙版各页顶部统一使用 `HandDrawnPanorama` 横向插画，五幅独立的场景源文件（其中阅读场景作为研究稿保留）位于 `public/illustration-studies/panorama-*.svg`，分别绘制人物、环境和动作。Home 地图的纸张边缘、折痕、山峰及人物手持地图都使用略带弯曲和不规则起伏的路径；新添轮廓沿用这一笔触，不使用尺规直线或规则三角形山峰。场景随容器宽高重新组合，手机端使用 68–80px 高的横幅，在保持人物比例的同时展示两侧细节；离屏或标签页隐藏时暂停动画，并遵循系统减少动态效果的设置。横幅是可聚焦的原生按钮，点击、轻触或键盘激活后播放一次约 3 秒的分段演绎：Home 路线延伸后逐笔画出山峰，Work 先逐笔画出图形并填色，再让蓝、红、黄三块图形沿错开的弧线飞出画框、停顿并回到原位；飞行使用独立外层的位移，内层保留描线、填色和毛边，不旋转或缩放图形，Explore 从茎、叶到花逐笔生长，Contact 声波、暖色去程线与蓝色回程线按通话顺序逐笔出现，纸飞机只保留默认飘动；线条按实际路径长度以抽帧停顿逐笔绘制，配合原有三幅轮廓的毛边抖动，先描轮廓再淡入色块，最后约 600 ms 消隐新线稿并恢复原画面；人物的微循环和轮廓抽帧全程持续，不拉长 idle、不整体缩放或甩动人物，播放期间不叠加。演绎时长统一读取 `HANDWRITTEN_DESIGN.motion.performanceDuration`。Young 25 的 `young-motion` 模块由 `MotionStudy.tsx` 直接复用这四个场景，`STUDY_INTERACTIONS` 只维护样张顺序与中英文说明；微循环研究的暂停按钮仅控制该区域，不影响上方点击演绎。SVG 元素通过 `useMemo` 保持稳定，切换播放状态不会重写原始 SVG、卸载动作节点或打断演绎。动作集中在 `src/components/handwritten/panoramaActions.ts`，新增的叙事线稿保留在各 SVG 的 `pan-action-detail` 图层，默认隐藏；离屏及页面隐藏时结束演绎，减少动态效果时仅短暂显现线稿，不产生位移。Work、Explore 和 Contact 使用同一个 `PageHeading`，标题与首页共用字号和行高，联系信息放在页头下方。桌面侧栏随滚动固定在左侧，长页面右下角提供回到顶部按钮；手机端按钮避开底部导航。手机左上角显示当前页面名称，并支持连续点击两次切换风格，底部保留导航。Work、Explore、Contact 的重复页面标题和小图标在手机端视觉隐藏，保留无障碍一级标题；Home 的自我介绍及详情、日志标题正常显示。

字体声明统一放在 `src/styles/handwritten-fonts.css`，构建不再依赖 Git 排除的 `.local-font-lab/`。当前设计实验实际使用的 JaaamForHeytea、HeyteaSans、FZFWZhuZiHei-L 和用户提供的福芦灵感喝茶体统一放在 `src/assets/fonts/`，由 Vite 打包并处理 GitHub Pages 部署路径，保留分片字符范围和系统字体回退。来源、作者说明及逐文件 SHA-256 见该目录的 `README.md` 和 `sources.json`；来源标注不代表这些字体都采用开源许可。本机实验目录可以存在，但不能再作为必需构建输入。 中文标题、导航和 Ask AI 标题统一使用 `FuluHecha`，英文和正文保留原字体。`scripts/fonts/subset-display-font.py` 从已跟踪的 `FuluHecha.ttf` 生成按需 WOFF2 分片；常用标题与导航优先小包，其余保留全字集。原寒蝉字体保留为历史研究素材，不再由正式页面加载。

## Ask AI 资料与服务

- `src/data/publicProfile.ts` 维护公开身份、经历、兴趣和精选作品 ID；不复制受保护的简历内容。
- `src/data/aiPrompt.ts` 在服务端组合公开资料、`CONTACT_DATA / CONTACT_LINKS` 和共享 `PROJECTS` 的说明与文字章节。项目的实现范围以项目记录为准，不另写一套技术成果。个人名片与联系卡片读取相同公开资料和邮箱。
- 浏览器只向 `api/chat` 发送最近 10 条对话与语言，不携带模型密钥，也不直接访问模型厂商。
- 本地在已忽略的 `.env.local` 中配置 `DEEPSEEK_API_KEY`，重启开发服务后生效。不要使用 `VITE_` 前缀保存密钥，也不要通过 Vite 的 `define` 注入密钥。
- `server/aiChat.ts` 提供服务端处理函数，Vite 插件只为 `dev` 与 `preview` 挂载接口；包含同源检查、请求大小与历史长度限制、每 IP 每分钟 10 次的本地限流，以及上游超时和错误脱敏。
- **静态构建不会包含该接口。** GitHub Pages 等静态托管需要另行部署服务端接口。生产端应复用处理逻辑并配置来源、持久限流和额度；可通过公开配置 `VITE_AI_CHAT_ENDPOINT` 指向接口地址，跨域时需在受控服务端处理允许来源。这个变量只放接口地址。未部署接口时显示联系邮箱，不退回前端直连。
- 旧版本曾将密钥写入受版本管理的浏览器代码，因此应在提供商后台更换旧密钥；从当前文件移除不会清除 Git 历史或已发布文件。
- `npm run test:ai` 使用模拟上游验证接口和资料组合，不消耗模型 API 额度。
