# Little Ice · Motion studies

小冰块项目的实验集中保存在这里。通过 `src/data/projectResources.ts` 登记入口，在 `src/data/projects/torrasLittleIce.ts` 的 `common.resourceIds` 中编排，两套项目详情均提供“实验与延展”入口。路径不另建顶层分类。

从仓库根目录运行 `npm run dev`，打开 `/projects/torras-little-ice/<目录>/index.html`。各实验的入口参数、代码与检查方法见下表。

| 想找什么 | 目录与说明 |
| --- | --- |
| 轮廓、分合、M-1 / M-2 弹簧 | [hex-flow](hex-flow/README.md) |
| 文字、表情、礼物、拨弦和立方体互动 | [playground](playground/README.md) |
| 三张动态视觉实验：混排、照片展开与节奏 | [design-lab](design-lab/README.md) |
| 混排、星期、圆周字轨和早期圣诞树 | [inline-notes](inline-notes/README.md) |
| 十张正式动态图版与备份 | [motion-edition](motion-edition/README.md) · [Live Photo 导出](motion-edition/export-live/README.md) |
| ASCII 冬景、圣诞树、05 套印与历史方案 | [christmas-edition](christmas-edition/README.md) · [设计取舍](christmas-edition/DESIGN.md) · [发布方案](christmas-edition/PUBLISHING.md) |

## 共用与独立的边界

互动实验与图版共享轮廓、弹簧和立方体动量。调整单张作品时先检查该版的布局和时钟，不要直接改底层默认值。跨作品可复用的检查方法见[动态设计](../../docs/design/motion.md)。

`design-lab` 只读复用 M-2 采样。`inline-notes` 各页独立播放和暂停。`motion-edition` 复用互动实验的动效，发布排版独立维护。圣诞版的录制入口与上一期的逐帧导出接口不同。
