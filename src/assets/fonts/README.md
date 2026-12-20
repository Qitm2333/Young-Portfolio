# 手拙版字体

字体声明统一维护在 `src/styles/handwritten-fonts.css`，构建不依赖 `.local-font-lab/`。该隐藏目录仅用于本机历史实验，不是部署输入。

- 英文展示字体 `JaaamForHeytea`、正文 `HeyteaSans` 和中文正文 `FZFWZhuZiHei-L`：来源为[喜茶官网](https://www.heytea.com/brand)的字体素材，沿用当前设计实验选用的字体。本目录只收录页面实际使用的 16 个字体文件，保留原分片的 `unicode-range`；来源标注不代表开源授权。逐文件原始地址、大小和 SHA-256 记录在 `sources.json`。不直接引用原站字体 URL，避免浏览器的跨域限制导致字形变化。
- 历史中文展示字体 `ChillZhuo / 寒蝉手拙体`：作者为**寒蝉字型 / ChillType**，作者项目为 [Warren2060/ChillShouZhuo](https://github.com/Warren2060/ChillShouZhuo)。本目录保留字体和作者原始说明 `ChillZhuo-AUTHOR-README.md`，按原说明标注作者。现有 WOFF2 来自 `https://www.tanqinghua.asia/assets/fonts/ChillZhuo.woff2`，SHA-256 为 `ac7d385b8aff258a92e5312828c0ad721e638672e7b554aa427364de05a6f857`，由 Vite 处理部署路径。

### 当前中文标题：福芦灵感喝茶体

用户提供 `福芦灵感喝茶体.ttf` 并选定用于中文标题与导航；原文件以 `FuluHecha.ttf` 保存，字体版权记录为潍坊福芦灵感科技有限公司。保留字体内版权与元数据，不声明开源许可。源文件为 4,618,772 字节，SHA-256 见 `sources.json`。

正式展示字体栈为 JaaamForHeytea → FuluHecha → FZFWZhuZiHei-L → sans-serif。英文继续优先使用 JaaamForHeytea；正文不变。新字体覆盖当前全部中文汉字，缺少的全角斜线、问号由现有正文和系统字体回退。原寒蝉字体及其作者说明、分片作为历史素材保留，不再由正式样式加载。

喝茶体仅有单一 Regular 字重。中文展示文案通过 `HandDisplayText` 单独包裹汉字，以纸色细描边覆盖笔画边缘，做轻微的视觉减薄；字号、字宽及源字体不变。参数 `displayStrokeTrim`（当前 `.016em`）维护在 `src/data/handwrittenDesign.ts`。样式只作用于手拙版，不用于正文或英文；移动端纯中文页名沿用同一组件。逐字校准表 `displayGlyphStrokeEm` 将「页、是、效、走、点、没、有、欢、镜、新、方」设为 `-0.006 em`（负值表示减薄），覆盖这 11 字的全局减薄量，其余字仍为 `-0.016 em`。校准页面读取相同的正式参数表，见 Young 25 字体研究。该处理适用于白色纸面，新增有色底的展示组件应显式设置对应的 `--hand-paper`。

### 中文展示字体按需加载

`src/styles/fulu-hecha-subsets.css` 引用 `fulu-hecha/` 中的 28 个 WOFF2 分片，以互不重叠的 `unicode-range` 覆盖原字体全部 6,890 个已编码字符。导航和首页标题优先加载 `FuluHecha-core.woff2`（65,964 字节），其他字符每 256 个一片；不会一次下载整套字体。

生成命令：在独立 Python venv 中安装 `fonttools[woff]==4.60.2`，运行 `python scripts/fonts/subset-display-font.py`。如需更新高频标题，修改 `scripts/fonts/font-priority.txt` 后重新生成。脚本校验源文件哈希、全部分片的覆盖与重叠情况，输出字体、CSS 及 manifest，均需提交；构建与 CI 无须 Python 或外部字体下载。原字体轮廓、进位宽度与版权保留。重新生成历史寒蝉分片可用 `--font chillzhuo`。

字体统一由 Vite 打包并处理 GitHub Pages 的部署路径，保留 `font-display: swap` 和既有系统字体回退。仅更改排版时继续使用现有字体 token。替换字体时同时更新声明和本文件的来源信息，确保全新检出的仓库可以构建。
