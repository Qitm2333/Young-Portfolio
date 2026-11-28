# Young 25 · 静态样张

2026-11-28 从本地开发站点采集页面截图。2026-11-29 更新封面：移除版本与分类小字，右侧改为观察新芽的人物插画。

- `cover.webp`：独立 HTML 演示 `panel=overview&lang=en`，900px 宽渲染，缩放到 1200px 导出。封面中的人物及字体来自实际组件与本地字体，左右编排由独立样张的容器宽度控制。
- `desktop-zh.webp`：手拙版中文首页，1440 × 1000，展示导航、横幅、开场和阅读层级。
- `mobile-zh.webp`：390 × 844 的中文 Home、Work 和 Contact 三屏组合，保留顶栏、底部导航及横幅比例。

采集时开启系统减少动态效果，冻结为清晰的静态帧。此目录不复制图标、插画、动画源码；交互样张始终使用现役组件。更新快照时从对应页面重新采集，并更新本说明的日期与内容。

案例编排：`src/data/cases/youngVisualRefresh.ts`。
HTML 演示：`project-embeds/young-visual-language/`。
字体及视觉参考出处见根 README 与案例“参考与素材”章节。
