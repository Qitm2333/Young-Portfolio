# 网站维护脚本

这些工具按需运行，**不需要在启动网站或构建前执行**。以下命令从仓库根目录运行，会覆盖对应的展示素材。先确认工作区没有待保留的同名改动，完成后用 `git status` 核对输出范围。

## 素材与截图

先运行 `npm install`，图像处理使用项目中的 `sharp`。

| 需要更新 | 命令 | 输入 → 输出 |
| --- | --- | --- |
| 首页产品与手绘轮廓 | `node scripts/assets/prepare-home-products.mjs` | `design-sources/torras-products/` 中的原图 → [透明 WebP 与 SVG 轮廓](../public/project-assets/torras-products/README.md) |
| 硬件案例 | `node scripts/assets/prepare-hardware-projects.mjs` | 已有产品 WebP 和 Bubble 场景 → [三个案例封面与两张白底图](../public/project-assets/torras-products/CASE-STUDIES.md)。若同时更新原图，先执行上一行 |
| 软件案例 | `node scripts/assets/render-project-covers.mjs` | 原始截图 → [Motion Workbench](../public/project-assets/motion-workbench/README.md) 与 [OP](../public/project-assets/op-embedded-studio/README.md) 的 SVG 和 WebP 封面 |
| Young 25 展示快照 | `node scripts/capture/capture-young25.mjs` | 已运行的预览站点与独立 Chromium → [六张静态样张](../public/project-assets/young-visual-refresh/README.md)。需支持全局 WebSocket 的 Node，默认使用预览端口 `4173`、调试端口 `9224`；自定义地址见样张说明 |

## 字体

按[字体说明](../src/assets/fonts/README.md)准备 Python 虚拟环境与 `fonttools[woff]==4.60.2`。只有原字体或[优先字集](fonts/font-priority.txt)变更时才需要重新生成对应字体。

```sh
python scripts/fonts/subset-display-font.py --font fulu
python scripts/fonts/subset-display-font.py --font chillzhuo
```

脚本检查源文件哈希和字符覆盖，更新 `src/assets/fonts/` 中对应字体的分片与清单，以及 `src/styles/` 下对应的 CSS。不要手改生成文件。

## 跟作品放在一起的工具

- [Loose Connections 封面](../projects/loose-connections/render-cover.mjs)和 [Young 25 字体试样](../projects/young-25/typefaces/README.md)依赖各自作品的素材与配置。
- 两套实况照片工具仍在各自项目中，按[Live Photo 工作流](../docs/production/live-photo.md)选择。上面的截图脚本不生成实况照片。
