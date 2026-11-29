# 中文展示字体试样 · 历史试样

用 `npm run dev` 启动网站，打开 `/projects/young-25/typefaces/`。这是一份归属 Young 25 的历史字体实验，通过 `PROJECT_RESOURCES` 纳入生产构建，并从案例头部进入。正式网站现已选用用户提供的福芦灵感喝茶体，并使用独立的完整字集分片；历史试样不改变正式选择。

试样保留寒蝉手拙体作为基准，比较 851 手写杂书、寒蝉拙楷、站酷快乐体，上一轮霞鹜漫黑、清松手写体 8、何某手写体收在折叠区。每组使用同样的字号、行距；英文仍由 JaaamForHeytea 显示，正文不变。点击候选项会给同源 iframe 中的真实页面注入临时展示字体声明，切换路由时也保持试样；不保存字体选择，不修改网站 token。电脑／手机按钮用于切换预览宽度。

`sources.json` 记录作者项目、固定版本的下载地址、原始文件 SHA-256、授权信息、试样字集缺字情况、试样文件大小和哈希。`licenses/` 保留各作者的授权与说明。清松手写体原仓库 README 和字体版权记录明确采用 SIL OFL；对应许可文件收录原字体内的版权声明与标准 OFL 1.1 正文。

试样 WOFF2 只收录生成时 `src/` 和 `components/` 中的中文与全角符号，并将字体内部名称更名为 `YoungStudy…`；未修改字形。缺字回退到当前寒蝉手拙体，并在试样页标出，避免把回退字误认为候选字体。它们是实验字集，不可直接替换生产字体。确定字体后应另做完整字集分片、性能测试和部署路径验证。

重新生成：在独立 Python venv 安装 `fonttools[woff]==4.60.2`，执行 `python projects/young-25/typefaces/generate.py --cache /absolute/path/to/font-cache`。脚本只在手动运行时下载固定版本原字体；网站启动、构建和 CI 均不运行此脚本。生成结果需要与来源清单一起保留。

## 逐字粗细校准

开发服务下访问 `/projects/young-25/typefaces/weight.html`。使用正式字体栈与 `HANDWRITTEN_DESIGN.displayStrokeTrim` 当前参数，将固定参照「你好」与「页是效走点没有欢镜新方」放在同一行。每个目标字独立调整视觉笔画粗细，滑块及数字范围为 -0.040 至 +0.025 em，步长 0.001 em；负数用纸色描边减薄，正数用墨色描边增粗，0 保留原字形。字体本身仍是单字重，不修改字体源文件。

页面提供 24–80px 试样、标题和导航语境、统一减薄基准对照、本机自动保存、复制与 JSON 下载。保存键为 `young-fulu-glyph-weights-v2`，仅供此校准页面使用；导出结构为 `{ font, baselineStrokeEm, glyphStrokeEm }`。正式确认的 11 个字均为 `-0.006 em`，维护在 `HANDWRITTEN_DESIGN.displayGlyphStrokeEm`，校准页面默认读取该表；「你好」仍使用全局 `-0.016 em`。后续临时调整不会自动改写正式参数。

此页已作为 `young-type-calibration` 注册到 `PROJECT_EMBEDS`，并通过 Young 25 的「实验与延展 → 字重校准」保留完整工具。案例字体章节用 `TypographyStudy.tsx` 展示最终字形与校准参数，不再重复嵌入整页工具。注册表自动将该入口纳入 Vite 多页面构建；嵌入时使用同源 `young:embed-size` / `young:embed-measure` 协议报告高度，宿主负责纵向滚动；单独查看仍保留完整页面。历史字体候选页同样进入生产构建，试样与来源随页面保留。
