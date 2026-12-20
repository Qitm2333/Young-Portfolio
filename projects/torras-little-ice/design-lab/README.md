# In between · Graphic motion studies

资源 ID：`little-ice-design-lab` · [实验导航](../README.md)

小冰块符号的独立设计实验。重点是符号与文字、照片、排版的关系；原有 Study 01 和互动实验的算法及参数保持独立。

三张 1080 × 1440（3:4）动态海报：

1. **Make room.** 暖白底、大字和橙红括号。符号开合带动文字错位，留出中间的内容。
2. **A little wild.** 把照片嵌入句子，中心的小六边形照片展开为大幅图像。
3. **In between.** 深底上混排照片、实色六边形单元和空心括号。单元连续重分配宽度，横带之间保留大片空白。

## 使用

- `/projects/torras-little-ice/design-lab/index.html`：三张总览。
- `?page=1`（1–3）：单张预览。
- `?page=1&capture=1`：纯画面模式，3:4 等比缩放，无工具栏。
- `?page=1&capture=1&paused=1&time=2700`：确定的静帧，`time` 单位为毫秒。
- `?page=1&review=1`：一轮动作的 16 个阶段采样，便于对照构图与开合衔接。
- 共享时间轴 7200ms。可以暂停、重播、拖动时间轴；「看构图」停在 2700ms。
- 空格播放/暂停，R 重播，单张模式 ← → 翻页，Esc 回总览。
- 系统开启减少动态效果时默认暂停；页面隐藏时停止时钟。

`motion.ts` 只读复用 `hex-flow/motion.ts` 已有的 M-2 轮廓和阻尼运动，不修改共享动效。图版的序列、画面组成、颜色和排版分别维护在本目录。SVG 矢量图形和文字随画布缩放；照片本地打包，构建后不请求外站。

资源 ID 为 `little-ice-design-lab`，登记在 `src/data/projectResources.ts`，由小冰块项目的「实验与延展」进入。Vite 通过资源登记自动加入生产构建，兼容 GitHub Pages 基础路径。

## 参考图像

照片选作图文设计实验的素材，不属于 TORRAS 的产品图像。

- 植物：Unsplash https://images.unsplash.com/photo-1497250681960-ef046c08a56e
- 樱花：Unsplash https://images.unsplash.com/photo-1462275646964-a0e3386b89fa

图片缩放压缩后保存在 `assets/`。视觉机制参考本轮用户提供的情绪板，独立编排画面，未复制参考海报。
