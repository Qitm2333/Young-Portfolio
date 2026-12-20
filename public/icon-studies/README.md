# 小图标试画

12 个手工绘制的原创线形 SVG，统一 2.4 单位线宽、圆头和圆角，不使用实心墨块。
白色填充只用于遮挡相交轮廓，绿色仅用于新芽的一片叶子的轮廓。
每个文件使用 64 × 64 画布，无字体、位图或外部依赖。

建议显示在 24–40 px；20 px 效果可在 `/projects/young-25/design-experiments/icons.html` 查看。
SVG 通过 `currentColor` 使用墨色，单独以 `<img>` 加载时默认使用 #292925。
内联使用可覆盖 `color`，绿色细节为 #89b541。页面预览中的链接可直接打开源文件。

| 文件 | 用途 |
| --- | --- |
| little-home.svg | 首页 |
| little-work.svg | 作品 |
| little-notebook.svg | 文章、手记 |
| little-sprout.svg | 成长、教育 |
| little-letter.svg | 联系 |
| little-chat.svg | 对话 |
| little-tea.svg | 日常、休息 |
| little-camera.svg | 影像 |
| little-compass.svg | 探索 |
| little-person.svg | 关于我 |
| little-arrow.svg | 访问、外链 |
| little-flower.svg | 小装饰 |

通过 `src/components/handwritten/HandDrawnArt.tsx` 在新风格中复用；小样页保留 20、28、40 px 对比和 hover。
