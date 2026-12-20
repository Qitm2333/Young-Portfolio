# Young 25 · 早期设计试样

这些是改版时的对照页，不是当前作品集的展示入口。运行 `npm run dev`，在开发服务器下打开以下路径。旧书签在开发环境自动跳转，保留查询参数和锚点；这些页面不进入 `dist/`。

| 试样 | 现地址 | 旧书签 |
| --- | --- | --- |
| 作品详情与标题切换 | `/projects/young-25/design-experiments/design.html` | `/design-preview.html` |
| 中英文标题对照 | `/projects/young-25/design-experiments/fonts.html` | `/font-preview.html` |
| 图标尺寸与导航 | `/projects/young-25/design-experiments/icons.html` | `/icon-preview.html` |
| 插画与人物姿态 | `/projects/young-25/design-experiments/illustrations.html` | `/illustration-preview.html` |

图标与人物插画使用仓库内的 SVG。作品详情复用当前案例数据，外链图片需要联网。两个标题页用 `heading` 与 `chinese` 传递选择。

默认字体随仓库提供。若本机保留了 `.local-font-lab/heytea.css` 或 `.local-font-lab/open/fonts.css`，两个标题页会加载额外字样。未配置时，FZFWZhuZiHei-R、Gaegu、Yomogi、Hi Melody、小赖、悠哉、荆南麦圆等可能显示为回退字体，不应据此做选字判断。不要提交本机字体目录。

当前正式展示和字重校准见 [Young 25](../README.md)。
