# Young 25 · 当前方案快照

2026-11-29 随中文标题改用福芦灵感喝茶体与逐字粗细校准，重新采集本目录全部样张。截图展示当前四项主导航、首页三款产品拼贴、Work 精选与联系页，使用正式字体与现役组件。历史候选字体继续保留在本项目的字体研究页面，不作为当前方案展示。

2026-11-30 首页正文的项目链接引入对应小图标，同步重采集桌面与手机应用截图；图形与 Work 列表共用原稿。

- `cover.webp`：`panel=overview&lang=zh`，900px 宽样张放大到 1200px 导出；Young 25 字标、中文短句与人物插画，中文沿用正式笔画校准。
- `typography.webp`：`panel=typography&lang=en`，900px 宽；中英文展示字、正文与最终逐字校准结果，作为字体模块的加载失败预览。中文读取 `--hand-display` 与 `HandDisplayText`，不另定义字体。
- `desktop-zh.webp`：手拙版中文首页，1440 × 1000，包含左侧导航、地图场景、开场与产品拼贴。
- `mobile-zh.webp`：390 × 844 的中文 Home、Work 和 Contact 三屏组合，白底留出间隔；保留顶栏、底部导航与扁平横幅。
- `characters.webp`：`panel=characters&lang=en`，900px 宽，收录三幅独立插画与全部十六种 widget 姿态。
- `widgets.webp`：`panel=widgets&lang=en`，900px 宽，两组实际项目拼贴，包含倒立、垂钓、缝边与漂浮人物。

## 重新采集

先运行 `npm run build` 和 `npm run preview -- --host 127.0.0.1 --port 4173`，并启动启用远程调试的 Chromium（`--remote-debugging-port=9224`，使用独立的临时浏览器资料目录）。执行：

```sh
node scripts/capture/capture-young25.mjs --url=http://127.0.0.1:4173/Young-Portfolio/
```

也可用 `--url=http://localhost:3001/` 采集开发服务，用 `--cdp=http://127.0.0.1:9224` 指定调试地址。脚本只创建并关闭自己的采集标签页，不修改网站字体参数；不参与构建或 CI。

采集等待 `document.fonts.ready` 和可见图片解码完成，开启系统减少动态效果，固定首页人物随机种子。样张截图隐藏独立页面的导航，仅截取实际图版，不把工具栏带进案例。生成图片后再次构建，让 `dist/` 包含最新快照。

案例编排在 `src/data/projects/young25.ts`。正文精简为七章：字体、色彩、图标、人物、场景动效、拼贴、页面应用。静态场景不再与动作演示重复陈列；完整五幅场景与字重滑块仍通过项目的「实验与延展」保留。

HTML 演示在 `projects/young-25/visual-language/`；人物与拼贴数据在 `src/data/youngVisualStudy.ts`，继续引用共用 SVG、图片与组件。字体及视觉参考出处见根 README 与案例「参考与延展」。
