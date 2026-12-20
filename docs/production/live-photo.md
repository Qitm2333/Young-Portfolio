# Production · Live Photo

从网页动效制作实况照片，统一从这里开始。**共用的是制作步骤和验收标准，取帧方式由作品决定。** 这里是给人和 Codex 的操作手册，不是一条通用的终端命令。

## 一句话交代任务

> 按 Production 做 Live 图：作品和图版、配色与画幅、想留作封面的瞬间。先试一张，还是整组导出？

- **复刻已发布规格**：「按 Production 重导 Motion 06，沿用上次确认的封面和颜色。」从清单查参数，不用重新描述分辨率、帧率和随机种子。
- **制作新一期**：「按 Production 给圣诞 05 E 做一张 Halo 竖版样片。封面想要圆环快扩到外圈、光还没退的时候。」先验证定位和取帧，再选封面；不要把别的作品的参数当成已确认结果。

正式成品通过配对与视觉验收后，默认成对导入本机「照片」的专属相簿。试样或用户明确要求只导出时不入库。不覆盖旧成品，不自动发布或推送。优先从项目记录补齐参数，只有会改变成品、又没有记录的选择才需要确认。

## 一套制作流程

1. **定画面。** 记录代码版本、图版标识、语言、配色、画幅、随机种子，以及要保留的动作。先看完整一轮，再选起止时间和封面。分别记录播放起点和静态封面。封面单看要成立，按下播放后还要有动作可看。圣诞 05 的播放从闭合礼物开始，封面选展开画面，不能为了封面而把视频也从展开阶段开始。
2. **定时间。** 等字体、图片、场景就绪。用作品自己的时间轴定位，逐帧取样，不靠实时录屏的播放速度。第 `i` 帧时间为 `起点毫秒 + i × 1000 / fps`，从 0 开始；循环片不额外录入下一轮的首帧。先验证直接跳到某时刻与从头顺播到该时刻是否一致，尤其留意雪、惯性和随机文案。
3. **试一张。** 选最容易暴露问题的图版，保留原帧。核对首帧、最快的交接、封面、尾帧和第二轮衔接。先判断问题出在网页、取帧还是编码，再决定改哪里。不要为截图改作品动效。
4. **配成一对。** 从同一组处理后的帧生成视频和静态封面。JPG 与 MOV 共享资源标识，视频中的静帧时间指向所选封面。需要校色时，两者使用同一份校色结果。
5. **分两次验收。** 先验证系统能将两份文件识别为一张 Live Photo；再把同一时刻的网页、原帧、JPG 和解码视频帧按相同尺寸对照，原速播放并逐帧复查可疑位置。配对通过不代表色彩、清晰度或动作通过。
6. **批量与交付。** 样片通过后再按任务范围批量制作。报告图版、规格、封面时刻、成品位置、配对结果和实际做过的视觉检查。JPG、MOV 同名成对备份。正式成品按下节导入图库，不递归导入含中间帧的目录。

## 正式成品入库

- 先验证 JPG / MOV 配对和画面，再将同名两份资源一次性导入。只导入最终文件，数量应等于图版数。
- 默认以系列、期次和配色命名专属相簿。同一批次续跑前，按相簿内文件名查重。替换版本使用新文件名，避免把旧文件误认成新版。
- 可复用 [Photos 导入脚本](../../projects/young-25/vibe-design/export/import-photos.applescript)，传入成品目录和相簿名。脚本按文件名跳过已有内容，并核对相簿条目数。它不检查条目的 Live Photo 类型，还需通过 PhotoKit 的 `mediaSubtypes.contains(.photoLive)` 或「照片」界面核验。
- 报告实际相簿名、导入数量和类型核验结果。导出成功与图库入库分别记录，不能仅凭成品目录推断已经入库。
- 修正版验收后，将旧相簿标记为已废弃，再以原规范名称创建新相簿。默认保留旧媒体，未经用户要求不删除图库内容。

## 由作品选择取帧方式

| 作品 | 已有做法 | 调用依据 |
| --- | --- | --- |
| Little Ice · Motion Edition | 网页时间输入框驱动。正式版 2160 × 2880，60 fps × 6 秒，360 帧，封面逐张指定。 | [图版与封面清单](../../projects/torras-little-ice/motion-edition/export-live/series.json) · [取帧和编码步骤](../../projects/torras-little-ice/motion-edition/export-live/README.md) |
| Young 25 · Vibe Design | 暂停浏览器动画，统一设置每帧时间。Day 01 为 1080 × 1440，30 fps × 3 秒，90 帧，封面索引 63（2.1 秒）。 | [图版定义](../../src/data/vibeDesign.ts) · [导出器](../../projects/young-25/vibe-design/export/export-live.mjs) · [环境说明](../../projects/young-25/vibe-design/README.md) |
| Little Ice · Christmas Edition | 05 A–F / Halo 已重导 6 秒闭环版，2160 × 2880，60 fps，共 360 帧；前 3.5 秒保持展开节奏，后 2.5 秒加速收回。自 0 毫秒闭合礼物开始，封面逐张指定。`capture=1` 只隐藏控件，雪和惯性需要随作品时钟顺序推进。参数见发布方案。 | [版式与参数](../../projects/torras-little-ice/christmas-edition/README.md) · [本期封面方向](../../projects/torras-little-ice/christmas-edition/PUBLISHING.md) |

### 复现已验证的两种做法

以下示例均只做一张，不导入图库。命令从仓库根目录执行。两套编码都需要 macOS 和命令行开发工具，输出使用仓库外的新目录。

**Motion 06 · Make Room** — 按 `number` 查清单，不按 `page` 猜。06 对应 `page=8`，封面索引 150（2.5 秒）。先启动 Vite，在有 `tab` 和 `viewport` 的环境按[取帧步骤](../../projects/torras-little-ice/motion-edition/export-live/README.md)调用 `createCapture`，传 `numbers: ['06']`。反复执行 `batch()` 到 `done: true`，再 `finish()`。准备好 [Python 依赖](../../projects/torras-little-ice/motion-edition/export-live/requirements.txt)，用同一个 `framesRoot` 编码：

```sh
# FRAMES_ROOT 指向本次采集的帧目录，OUTPUT 指向本次成品目录。
TOOL=projects/torras-little-ice/motion-edition/export-live
python3 "$TOOL/encode.py" --frames-root "${FRAMES_ROOT:?请设置帧目录}" --output "${OUTPUT:?请设置成品目录}" --numbers 06
"$TOOL/.build/LivePhoto" verify "$OUTPUT/06-Make-Room-Live"
```

**Vibe Design · Day 01 第 4 页** — 用 Node 24，先构建并在 `4173` 启动预览，准备好本机调试端口 `9224` 的 Chromium。脚本会取帧、编码、验证并写入 `manifest.json`。试样时保留 PNG 供比较：

```sh
node projects/young-25/vibe-design/export/export-live.mjs --pages 4 --output "${OUTPUT:?请设置成品目录}" --keep-frames
```

**续跑前看版本。** Motion 可接续缺失帧；Vibe 的 `--resume` 对已有成品只验证、不重录。只要改过动效、字体、配色、画幅、种子或取样时间，就换新的中间目录和成品目录。

## 两期共同留下的经验

| 现象 | 如何定位与处理 |
| --- | --- |
| 偶发整幅左移，右侧多一条空边 | 先查原帧四边。Motion 的直接裁切截图出现过偏移，改成完整取帧后统一裁切。正式裁切框读清单，不沿用早期低分辨率试验值。 |
| 整页截图仍然缺少边角元素 | Motion 05 的视口外立方体会漏绘。上下两块分别进入真实视口，按完全相同的时间取帧再拼合。先看右下角与拼接处；其他图版不必默认分块。 |
| 轮廓闪一下或叠成两层 | Vibe 的三张人物轮廓每帧应恰好可见一张。检查交接前后是否使用同一时钟。增加帧率不能修复原画面的空帧。 |
| 纸底偏灰、细字变淡 | Motion 06 在源帧阶段轻调近白中性色，保留深色与饱和色。不要整体提亮压缩后的视频，也不要把白纸的校色值直接套给 Halo。 |
| 静态封面正常，播放时某处跳亮或卡顿 | 对照相邻原帧和解码帧。原帧已有问题时回查[动效连续性](../design/motion.md)，只在编码后出现时再排查视频。 |

## 下次换设备

仓库里留可复现的参数和经验，不收录中间帧、成品或图库。通用问题更新本页；某一期的图版清单、最终封面与例外留在项目的 `PUBLISHING.md` 或导出配置中。新作品验证完成后，在上表加一行即可。原成品需在仓库外另行备份。
