# VibeDesign · Day 01

一组用于社交发布的动态视觉图版。1080 × 1440，3:4；8 张画面分别呈现开场、视觉语言、字体、人物场景、迭代、线条生长、字体海报与屏幕延展。文字只承担画面标题，不承载发布正文。

图版以单个视觉想法组织：04 是叶子躺椅，05 由大幅最终稿和右上角的小幅旧稿形成主次，07 让人物从字下荡秋千，08 把浏览器变成泳池。每页独立构图，避免平铺人物目录和叠放多张装饰卡片。

## 预览和录制

- 开发入口：`/projects/young-25/vibe-design/`。
- 构建入口：在部署的 `BASE_URL` 下访问 `projects/young-25/vibe-design/`。
- `?page=1`：单张预览，页码为 1–8。
- `?page=1&capture=1`：纯画面模式，隐藏工具栏、页外说明和阴影。按视口等比缩放，画面始终为 3:4；录制 1080 × 1440 时为原尺寸。只传 `capture=1` 时默认第一页。
- 字体就绪后重启动效；普通预览页底部显示字体加载状态。每页自动播放，主要动作 3 秒循环，轮廓 500 毫秒三帧循环。不依赖 hover。
- 封面地图复用首页 `performPanorama` 的路线、山峰和星标演绎，改为自动循环；点击地图可从头重播。SVG 节点保持稳定，字体就绪和暂停操作不会清空演绎动画。
- 空格暂停/继续，`R` 重播；单张模式下方向键翻页，`Esc` 返回总览。
- 可直接逐帧导出 Apple Live Photo，见下方本机导出流程。

## 内容组织

| 文件 | 职责 |
| --- | --- |
| `src/data/vibeDesign.ts` | 本期标题、尺寸、主循环时长、页面 ID 与顺序；数据不包含 JSX |
| `projects/young-25/vibe-design/Posters.tsx` | 本期各张画面的独立构图与新 SVG；以 1080 × 1440 为坐标 |
| `projects/young-25/vibe-design/poster.css` | 画册、录制模式、本期动效与排版；不影响作品集样式 |
| `projects/young-25/vibe-design/main.tsx` | 浏览、缩放、翻页、暂停、重播与字体就绪 |
| `vite.config.ts` | 独立多页面构建入口，随正常构建输出 |

保持每期的构图自由。下一期可以新增独立目录和数据，再登记构建入口；不要求沿用本期的八张结构，不将社交图版混入网站首页或项目源记录。

## 共享视觉与来源

字体、基础色彩和逐字光学校正复用 `src/data/handwrittenDesign.ts` 与 `HandDisplayText`。中文使用福芦灵感喝茶体，英文使用 JaaamForHeytea（喜茶），字体来源与现有研究中的署名保持一致；对外发布时在笔记正文中保留字体来源。

现有人物、图标和探索地图引用 `HandDrawnMotion`、`HandIcon`、`public/illustration-studies/` 的 SVG 原稿，不再复制一套人物源文件。第五张引用保留的 `closer-look-v1.svg` 对照现行版本；叶子躺椅、花园、字下场景和浏览器泳池在本期 SVG 中独立绘制。人物与物件共同构成场景，动画只作用于当前图版，不修改网站的共享插画。

离屏图版暂停动效；系统开启减少动态效果时显示完整静帧。录制需要动画时，应在系统关闭减少动态效果。

## 在 Mac 导出 Live Photo

[Production · 统一制作与验收](../../../docs/production/live-photo.md) · 本页记录 Vibe Design 的具体操作。

需要 Node 24、macOS Command Line Tools（`swiftc`）以及开启本机 CDP 的 Chromium。先构建并启动预览服务，再运行：

```sh
node projects/young-25/vibe-design/export/export-live.mjs --output "$HOME/Downloads/VibeDesign-Day01"
```

默认读取 `http://127.0.0.1:4173/Young-Portfolio/projects/young-25/vibe-design/` 与 `http://127.0.0.1:9224`，可用 `--base`、`--cdp` 修改。`--pages 1,2` 指定页面，`--album` 指定相册，`--keep-frames` 保留 PNG。输出已存在时默认停止；`--resume` 仅验证并保留已有文件，不重新录制，修改动画后请用新目录重新导出。

工具等字体和图片就绪后暂停浏览器动画，按统一时间逐帧采集，逐帧检查人物三张轮廓恰好显示一张。轮廓由父级唯一时钟切换，避免独立延迟导致的空帧；网站也复用该修正。每张为 1080 × 1440、30 fps、3 秒，静态封面选第 63 帧（2.1 秒）。

`LivePhoto.swift` 使用本机 AVFoundation 和 ImageIO 编码配对 JPG / MOV，写入相同的资源标识及静帧时间，再通过 PhotoKit 验证。无需 ffmpeg 或外部转码服务。`manifest.json` 保存尺寸和各页验证结果；生成媒体放在仓库外。

试样先不入库。正式成品通过 Production 的配对与视觉验收后，使用 `--resume --import-photos` 复用已验收文件并导入「照片」，或直接调用导入脚本。导入脚本将每对资源一起导入，按目标相簿中的文件名跳过已导入的页，防止重复导入。导入后另核对数量和 Live Photo 类型。用户明确要求只导出时不入库。输出文件应始终成对保留，仅传一个文件会丢失 Live Photo 配对。
