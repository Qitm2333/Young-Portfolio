# Young 25 · 静态样张

2026-11-28 首次从本地开发站点采集页面截图。2026-11-29 随人物造型与首页拼贴更新，重新采集封面、桌面和手机应用，并补充两份独立样张预览。同日随信息架构调整更新桌面与手机应用截图，展示四项主导航、作品精选与简化后的联系页；最新采集包含首页 TORRAS 三款实物产品和改用无衬线标题的 Selected 视图。

- `cover.webp`：独立 HTML 演示 `panel=overview&lang=en`，900px 宽渲染，缩放到 1200px 导出。封面中的人物及字体来自实际组件与本地字体，左右编排由独立样张的容器宽度控制。
- `desktop-zh.webp`：手拙版中文首页，1440 × 1000，展示导航、横幅、开场和阅读层级。
- `mobile-zh.webp`：390 × 844 的中文 Home、Work 和 Contact 三屏组合，保留顶栏、底部导航及横幅比例。
- `characters.webp`：`panel=characters&lang=en`，900px 宽，收录三幅独立插画与全部 16 种现役 widget 人物姿态。用作人物样张的加载失败预览。
- `widgets.webp`：`panel=widgets&lang=en`，900px 宽，展示两组实际项目拼贴，包含倒立、垂钓、缝边与漂浮人物。构图固定，禁用链接和悬停，用作拼贴样张的加载失败预览。

采集时开启系统减少动态效果，冻结为清晰的静态帧。此目录不复制图标、插画、动画源码；交互样张始终使用现役组件。更新快照时从对应页面重新采集，并更新本说明的日期与内容。

案例编排：`src/data/projects/young25.ts`。
HTML 演示：`project-embeds/young-visual-language/`。
人物与拼贴样张的数据编排：`src/data/youngVisualStudy.ts`；实际 SVG、图片与布局引用网站共用来源。
字体及视觉参考出处见根 README 与案例“参考与素材”章节。

人物研究保留 `closer-look.svg`、`little-workbench.svg`、`a-little-letter.svg` 三幅独立插画及全部 16 种 widget 姿态；首页撤下独立插画时不删除这些原稿。编排统一在 `src/data/youngVisualStudy.ts`。
