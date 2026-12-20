# Young 25 · Experiments & extensions

下表中的页面都是 `young-visual-refresh` 案例的组成部分。入口集中在该案例头部的“实验与延展”，不另建网站顶级分类。

| 目录 | 内容 | 资源 ID |
| --- | --- | --- |
| [typefaces](typefaces/README.md) | 历史字体候选、来源与首页试样 | `young-typefaces` |
| `typefaces/weight.html` | 逐字粗细校准，保留滑块和参数导出 | `young-type-calibration` |
| `visual-language/` | 字体、色彩、图标、场景、人物、拼贴与动效样张 | `young-visual-language` |
| [vibe-design](vibe-design/README.md) | Day 01 的八张 3:4 动态图版及本机 Live Photo 导出工具 | `young-vibe-design` |

`src/data/projectResources.ts` 负责页面归属、双语入口名称、正式地址和旧地址；`src/data/projects/young25.ts` 的 `common.resourceIds` 决定案例头部的展示顺序。Vite 根据资源表和嵌入表自动收集生产 HTML 入口，无需再单独登记构建路径。

案例正文继续使用 `PROJECT_EMBEDS`，复用同一批 HTML 页面。视觉样张在 iframe 中只显示当前面板，并按 `embedId` 报告高度；独立打开时显示分类导航并允许整页滚动，即使链接带有 `embedId` 也能浏览全部研究。独立实验页面都能返回 Young 25。

原 `font-study/`、`project-embeds/young-visual-language/`、`social-studies/vibe-design/` 由统一跳转插件兼容，原查询参数保留。源文件、候选字体、授权和历史素材随目录整体迁移；新实验继续放在这里，避免产生新的零散顶级页面。

案例正文精简为七章，字体样张共用正式字体与逐字校准参数；场景动效只出现一次。完整五幅横幅与校准工具继续在上表页面内保留，避免正文与实验工具重复铺陈。案例静态封面、字体样张与应用截图可用 `scripts/capture/capture-young25.mjs` 从当前站点重采集，方式见 `public/project-assets/young-visual-refresh/README.md`。

字体生成和 Live Photo 采集分别见子目录 README。生成媒体仍保存在仓库外，字体工具和导出工具不参与 CI 执行。

## 仅开发环境

[早期设计试样](design-experiments/README.md)收录作品详情、标题字体、图标与插画四个历史预览。它们不在案例入口或生产构建中。
