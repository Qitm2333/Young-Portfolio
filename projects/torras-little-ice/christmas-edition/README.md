# Between the words. · Christmas Edition

资源 ID：`little-ice-christmas-edition` · [实验导航](../README.md)

[设计决策](DESIGN.md) · [发布方案](PUBLISHING.md) · [Live Photo 流程](../../../docs/production/live-photo.md)

从仓库根目录执行 `npm run dev`，在开发服务器打开 `/projects/torras-little-ice/christmas-edition/index.html`。以下查询串接在 `index.html` 后。左右键切图，空格暂停，R 重播。录制前检查系统「减少动态效果」设置。

| 想看什么 | 查询串 |
| --- | --- |
| 05 A 圣诞树，竖版 Halo | `?lang=en&study=overprint&layout=tree&palette=halo&format=portrait` |
| 05 E 圆环，固定在 5 秒 | `?study=overprint&layout=current&palette=halo&paused=1&time=5000` |
| 05 F 时刻表，Print 横版纯画面 | `?study=overprint&layout=last-train&palette=print&format=landscape&capture=1` |
| 01-2 跨海列车，云与星 | `?study=train&scene=harbor&sky=clouds` |

`time` 是毫秒，地址初始值限制在 0–30000。`capture=1` 隐藏控件，不等于暂停或自动开始录制。等 `main[data-ready=true]` 再看画面。历史地址兼容、场景清单与参数解析见 [main.tsx](main.tsx)。

## 05 · Overprint

`study=overprint`，默认 A 和 `palette=print`，另一套为 `palette=halo`。图版字母和配色独立。以 `layout` 为稳定标识，不按过去的字母找源码。

| 版式 | layout | 阅读入口 |
| --- | --- | --- |
| A 树、B 信、C 花环 | `tree`、`letter`、`wreath` | [Overprint](Overprint.tsx) 编排，[WishTree](WishTree.tsx) 驱动 |
| D If / Else | `closer` | [PaperPrint](PaperPrint.tsx) 与 [SoftText](../inline-notes/SoftText.tsx) |
| E 流动丝带 | `current` | [ChristmasArc](ChristmasArc.tsx) 绘制，[arcFlow](arcFlow.ts) 管外扩和光晕 |
| F 末班车 | `last-train` | [NewPrint](NewPrint.tsx) 中的原 K；不是 01-2 的 ASCII 列车 |
| G–I 代码主题 | `switch`、`class`、`async` | [CodeStudies](CodeStudies.tsx) 与 [PaperPrint](PaperPrint.tsx) |

共享的括号与立方体交接看 [fold](fold.tsx)，丝带看 [GiftWrap](GiftWrap.tsx)，点亮看 [Night](Night.tsx)，雪与风场看 [Winter](Winter.tsx)。有些组件也用于 04 或归档图版，改动前先确认适用范围。

## 其他图版与归档

[Studies](Studies.tsx) 登记 01 雪村 `home`、01-2 列车 `train`、02 灯串 `lights`、03 祝福树 `wish`、04-1 星火 `code`、04-2 礼笺 `print` 和 05 套印。01-2 默认 `sky=clouds`，另有 `sky=moon`。04-1 的配色表和 04-2 的两种纸色见 [Night](Night.tsx)。

`99-obsoleted` 保留 `study=town|midnight|ribbon|sorbet` 及 [NewPrint 中的历史版式](NewPrint.tsx)。旧 `study=code&palette=print` 或 `paper` 打开 04-2；`study=code&palette=spark-print` 进入 05。归档不代表文件可删除。
