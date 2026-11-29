# 手拙版字体

字体声明统一维护在 `src/styles/handwritten-fonts.css`，构建不依赖 `.local-font-lab/`。该隐藏目录仅用于本机历史实验，不是部署输入。

- 英文展示字体 `JaaamForHeytea`、正文 `HeyteaSans` 和中文正文 `FZFWZhuZiHei-L`：来源为[喜茶官网](https://www.heytea.com/brand)的字体素材，沿用当前设计实验选用的字体。本目录只收录页面实际使用的 16 个字体文件，保留原分片的 `unicode-range`；来源标注不代表开源授权。逐文件原始地址、大小和 SHA-256 记录在 `sources.json`。不直接引用原站字体 URL，避免浏览器的跨域限制导致字形变化。
- 中文展示字体 `ChillZhuo / 寒蝉手拙体`：作者为**寒蝉字型 / ChillType**，作者项目为 [Warren2060/ChillShouZhuo](https://github.com/Warren2060/ChillShouZhuo)。本目录保留字体和作者原始说明 `ChillZhuo-AUTHOR-README.md`，按原说明标注作者。现有 WOFF2 来自 `https://www.tanqinghua.asia/assets/fonts/ChillZhuo.woff2`，SHA-256 为 `ac7d385b8aff258a92e5312828c0ad721e638672e7b554aa427364de05a6f857`，由 Vite 处理部署路径。

字体统一由 Vite 打包并处理 GitHub Pages 的部署路径，保留 `font-display: swap` 和既有系统字体回退。仅更改排版时继续使用现有字体 token。替换字体时同时更新声明和本文件的来源信息，确保全新检出的仓库可以构建。
