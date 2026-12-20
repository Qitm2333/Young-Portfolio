# 硬件产品案例素材

核对日期：2026-11-29。三个稳定项目 ID 为 `torras-big-eye`、`torras-little-ice`、`ranvoo-bubble`。牙刷按官网名称归为 RANVOO 锐舞「喷气电动牙刷 SPA3 泡泡仔」，不使用 TORRAS 品牌替代其商品品牌。

## 图片

- `../torras-big-eye/hero.webp`、`cover.webp`：以 Young 提供并已处理的大眼仔图片编排。沿用 Home 抠图的边缘修整，不作为内部结构证据。
- `../torras-big-eye/construction.webp`：IT之家 2026-05-01 上市报道中的品牌结构图，保留原有媒体水印。该图说明屏幕与产品的关系，不表示 Young 负责电源电路或硬件结构。
- `../torras-big-eye/{recognition,charging,parameters,expression}.webp`：充电头网公开实机评测照片（拽拽紫），不改变屏幕内容，不包含该配色独占的百宝袋功能。
- `../torras-little-ice/hero.webp`、`cover.webp`：以 Young 提供的小冰块产品图编排。
- `../torras-little-ice/display.webp`：IT之家 2026-10-25 上市报道引用的蓝色 Vision 官方产品图，保留完整画面。
- `../torras-little-ice/{recognition,readout}.webp`：同一篇小冰块 Vision 报道中的官方渲染图局部，保留原始屏显，不当作真机照片；裁切坐标见 JSON 清单。
- `../ranvoo-bubble/{scene,timer,character,collection}.webp`：锐舞官网 SPA3 泡泡仔页面的品牌图片。无修补的官网图片用于案例，避免把 Home 拼贴中补齐的手柄当作完整产品形态。
- `../ranvoo-bubble/cover.webp`：基于 `collection.webp` 的封面排版。

下载源 URL、采集日期与转换说明在同目录 `case-image-sources.json`。图片权利属于相应品牌/原作者；此处仅编排为设计作品的产品背景材料。没有生成或伪造产品 UI 截图。

`node scripts/assets/prepare-hardware-projects.mjs` 从仓库内已有 WebP 重新生成三个封面与两张白底产品图，不联网；普通 build 不运行此脚本。

## 研究与证据

来源、限定范围、竞品观察及市场数字在 `src/data/hardwareProducts.ts` 中维护，并通过案例末尾的来源面板向读者提供原文链接。需要在同一记录内更新数值、时间、口径和来源，不能只更新一个大数字。

当前未查到三款具体型号可核验的累计销量。不把品牌全系销售、评论数、普通无屏款、Pro 或其他牙刷型号的表现写成这些单品的销量。¥227.8 / ¥188 是历史报道价格；46% 是 2025 年线上 ¥400+ 电动牙刷价格段的行业零售额占比。

Young 已确认的参与范围是屏显交互、UI 与动效。公开行为分析是本次桌面研究，验证方向是建议，不能改写为已开展的用户访谈、内部决策或已实现的转化提升。后续可以用真实 UI、状态图、动效视频、方案对比与用户研究替换/补充对应章节。
