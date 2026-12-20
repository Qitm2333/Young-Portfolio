# Live Photo 导出

[Production · 统一制作与验收](../../../../docs/production/live-photo.md) · 本页记录 Motion Edition 的具体操作。

保存 2026-12-05 用户确认的 06 校色版，以及随后正式系列重导使用的参数。导出器生成最终 JPG/MOV 对，不改变网页动画。正式成品验收后的入库遵循 Production。

## 固定参数

- 正式系列：01–08、10、11；04、08、11 取默认 A。页面存档键和封面帧见 `series.json`。
- 每张 6 秒、60 fps、360 帧；最终为 2160 × 2880，3:4 竖版。
- 浏览器视口 2880 × 2880，使用 **fullPage** 截图，再裁切 `[360, 0, 2520, 2880]`。避免直接截图裁切，此前会偶发偏移闪帧。
- **05 / In waves 例外**：整页截图会漏绘视口之外的立方体，尤其右下角。使用 2880 × 1440 的真实视口，固定导出画面为 2160 × 2880，分别滚到顶部、底部取两轮相同时间的帧，再上下拼合。无需修改网页动效、透明度或立方体路径。
- HEVC Main10，目标 96 Mbps，sRGB 传递函数、709 原色/矩阵；JPEG 与 MOV 共享 Apple 内容标识，MOV 包含 still-image-time 元数据轨。
- 浅中性色仅做 R +0…1、B +0…2 的源帧校正，深色和饱和色不变。不能整体提亮已压缩视频，否则细字、浅灰层次会被冲淡。
- 封面使用相同校色原帧，并保留配对 EXIF、sRGB ICC，以 RGB JPEG 保存。

## 取帧

运行本地 Vite 服务。通过受支持的 computer-use REPL 创建后台浏览器 tab，取得其 `viewport` 能力；载入本目录的 `capture.mjs`，传入已有句柄：

```js
var { createCapture } = await import('/absolute/path/to/motion-edition/export-live/capture.mjs');
var recording = await createCapture({
  tab,
  viewport,
  framesRoot: '/tmp/little-ice-export',
  baseUrl: 'http://127.0.0.1:3001/projects/torras-little-ice/motion-edition/index.html',
  // numbers: ['04', '07'], // 可只重导部分页面
});
```

每次 REPL 调用执行 `await recording.batch()`，返回 `done: true` 后执行 `await recording.finish()`，再关闭临时 tab。按 25 秒预算分批，避免一次长循环超时导致句柄丢失。页面使用现有「导出时间（毫秒）」输入框定位，不另写计时器。截图即使扩展名不同也可能是 JPEG 字节，按图像内容解码。

每页写入 `NN/full/0000.jpg` 至 `0359.jpg`；05 写入 `0000-top.jpg` / `0000-bottom.jpg` 至 `0359-top.jpg` / `0359-bottom.jpg`，编码器自动拼合，且校验每段为 2880 × 1440。两轮取帧都完成后才生成 `NN/ready`。重新创建 session 会跳过已完成页面，并接续缺失的帧。修改了动画、字体、配色、随机种子或画幅时，应使用新的临时 framesRoot，避免混用旧帧。

## 编码

macOS 需要 Xcode Command Line Tools、Python、Pillow 11.1+、NumPy。先安装 `requirements.txt` 中的依赖，再执行：

```sh
python3 encode.py --frames-root /tmp/little-ice-export --output ~/Downloads --jobs 3 --watch
```

可以在取帧时并行启动；每页 `ready` 出现后自动校色、编码。`--numbers 01 04 07` 筛选页面。Swift 二进制自动编译到忽略的 `.build/`，也可用 `--encoder /path/to/LivePhoto` 复用现成工具。中间帧原子写入，完成标记支持断点续跑；未带完成标记的已有输出会明确报错，避免覆盖正在编码的文件或旧成品。

生成 `NN-Title-Live.JPG` 和 `NN-Title-Live.MOV`。快速导出不额外运行整段视频解码或逐帧视觉复核。需要格式诊断时可手动执行 `.build/LivePhoto verify /path/to/NN-Title-Live`；它只检查配对与系统识别，不代表画面质量验收。

## 导入本机「照片」

正式成品通过配对与视觉验收后，默认将**最终的 JPG 与 MOV 对**一并导入本机「照片」的专属相簿。可以使用 [Photos 导入脚本](../../../young-25/vibe-design/export/import-photos.applescript)，传入成品目录和相簿名。不要递归导入取帧目录，不勾选「保留文件夹结构」。

导入前按目标相簿内文件名查重，导入后核对图版数量和 Live Photo 类型。脚本核对数量，类型仍需通过 PhotoKit 或「照片」界面核验。试样或用户要求只导出时不入库。

## 历史批次记录

06 使用先前确认的成品；其余九张重新取 2× 高清帧并编码，全部直接进入本机照片图库。该历史批次未创建新相簿，后续按 Production 使用专属相簿。网页运行时代码不为导出修改动效、字重或颜色。
