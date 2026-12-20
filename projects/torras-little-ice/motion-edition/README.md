# Between the words · Motion edition

资源 ID：`little-ice-motion-edition` · [实验导航](../README.md)

用于小红书发布的十张动态图版，另保留两张 `00 / backup`。默认 1080 × 1440（3:4 竖版），可切换为 1440 × 1080（4:3 横版）。统一白纸底、细字、深灰文字与橄榄绿；图版统一采用 IBM Plex Mono：正式系列的支持文字使用 Thin / Thin Italic（100），重点词句使用 Light / Light Italic（300）。两张备份保留原有排版和动效。所有画面均不显示页眉、页码、底部说明和署名；图版标题及操作控件留在画面外。

- 入口：`index.html`，通过小冰块项目的 Studies & extensions 进入。
- 两张备份放在导航最前，均标记 `00`；正式系列保留 `01`–`08`、`10`、`11`，原 `09` 合并到 `08-B`。显示编号与 URL 存档键分开，旧录制链接继续指向原来的画面。一次只挂载当前图版。

| 显示编号 | 图版 | URL 存档键 |
| --- | --- | --- |
| 00 · backup | A little wish | `page=5` |
| 00 · backup | In our own time | `page=7` |
| 01 | In between | `page=1` |
| 02 | In motion | `page=2` |
| 03 | If / Else | `page=3` |
| 04 | In orbit | `page=4` |
| 05 | In waves | `page=6` |
| 06 | Make room | `page=8` |
| 07 | Let it drift | `page=9` |
| 08-A | All at once | `page=10` |
| 08-B | Out of line | `page=10&kinetic=relay`（旧 `page=11` 自动对应） |
| 10 | One more thing | `page=12` |
| 11 | Another angle | `page=13` |

- `?page=1&capture=1`：无控件的录制画面。竖版录制视口为 1080 × 1440；画面等比缩放，原生 emoji 由录制所在系统渲染。
- 加上 `format=landscape` 切换横版，录制视口为 1440 × 1080。横版重新编排场景，不裁切竖版画幅。
- `paused=1&time=1500` 可固定检查时刻。页面提供暂停、重播、逐帧时间轴，空格暂停、R 重播、左右键翻页。
- 画面下方提供「橄榄绿」「薄荷 × 明黄」两套配色，全部图版共用；默认保留原有橄榄绿。薄荷方案使用 `#2bce90`、`#ffd45c` 和暖白底 `#f5f1ee`，按文字、主线条和点缀分别分配颜色。切换不重启动画，选择写入本机存储及 `palette=olive|mint` URL 参数，录制链接也携带同一配色；录制画面不显示开关。Let it drift 使用深灰主字、绿色描边与对应的纸色。
- 字体加载完成后才挂载图版；离屏和后台暂停。减少动态效果时显示静态展开画面。

## 动效与发布

- [逐版设计与实现](DESIGN.md)：按显示编号查找代码、动效、文字与排版。
- [发布记录与取帧复盘](PUBLISHING.md)：区分早期尺寸测试和最终版。
- [正式 Live Photo 流程](export-live/README.md) · [图版和封面清单](export-live/series.json)。
