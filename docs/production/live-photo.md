# Live Photo：先选对应的导出流程

| 作品 | 入口 | 换设备后需要准备 |
| --- | --- | --- |
| Little Ice / Motion Edition | [取帧、编码、验证说明](../../projects/torras-little-ice/motion-edition/export-live/README.md) · [图版与封面清单](../../projects/torras-little-ice/motion-edition/export-live/series.json) | 有 `tab` 和 `viewport` 句柄的取帧环境；编码需 macOS、命令行开发工具、Python 和该目录的依赖 |
| Young 25 / Vibe Design | [本机导出说明](../../projects/young-25/vibe-design/README.md) · [导出器](../../projects/young-25/vibe-design/export/export-live.mjs) | macOS、Swift、Node 24、Chromium 及本机预览服务 |
| Little Ice / Christmas Edition | [录制入口和预览参数](../../projects/torras-little-ice/christmas-edition/README.md) | 有纯画面入口，尚无本期导出清单。旧取帧脚本依赖 Motion Edition 的时间输入框，不能只换 URL |

## 从作品到成品

1. 固定提交版本、图版参数、语言、画幅和封面时间。字体就绪后核对第一帧、代表性动作和尾帧。换过动画、配色、字体或画幅就用新的中间目录，避免断点续跑混入旧帧。
2. 先试一张。对比同一时刻的网页、JPG 和解码视频帧，尤其检查细字、浅灰、红色及光晕边缘。不要靠整体提亮压缩后的视频修正纸色。
3. 检查运动中的四条画面边缘，找整幅偏移或局部漏绘。常规整页截图与分块拼合各自的例外见对应导出说明。格式配对成功不能替代视觉检查。
4. 同名 JPG、MOV 成对保留，只导入成品，不把中间帧一起导入。导出、导入图库和发布是三个独立操作。

## 换电脑后去哪里找

仓库随代码保存参数和复现步骤，不同步「下载」或「照片」图库。上一期 Motion Edition 的十组文件按 `NN-Title-Live.JPG` 与 `.MOV` 命名；按 `series.json` 的 `number` 和 `name` 找，不要把 `page` 当成编号。例如 06 对应 `06-Make-Room-Live`。需要保留原成品时另行备份两种文件。
