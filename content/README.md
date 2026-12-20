# 文章与制作原图

- [articles/](articles/) 是作品开发日志。网站按 `articles/<项目>/DAY<序号>-<标题>-<日期>.md` 自动读取，文件夹名和文件名用于生成分类及文章地址。加载逻辑见 [articleLoader.ts](../src/utils/articleLoader.ts)。
- [assets/](assets/) 保存制作时使用的原始素材。现有 [TORRAS 产品原图](assets/torras-products/)由[素材脚本](../scripts/README.md)处理，网站使用 [public 中的展示文件](../public/project-assets/torras-products/README.md)。

这里的文件随 Git 仓库同步。原图不会作为静态资源自动复制到 `dist/`，但在公开仓库里仍可见，不要放入未获公开许可的素材。
