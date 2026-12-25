# Sheep Line / 羊线

羊线项目已从头重启。项目页仍保留，旧版交互与试样已收进 [`Test00/`](Test00/README.md)，作为归档查看，不作为新一轮设计的视觉基准。

打开 `/projects/sheep-line/index.html` 会进入 [`Test00/index.html`](Test00/index.html)，旧网页和其中的状态切换都保留在归档页。正式羊形象尚未确定，当前在 Playground 研究线条与关键帧动作。

## Playground · 线条动作工作台

从 Explore → 羊线 → Studies & extensions 打开 [Playground](playground/index.html)，支持 `?lang=zh` 和 `?lang=en`。默认研究用户提供的 Notion AI 短片右上符号，属于临摹研究，不作为 Sheep Line 原创发布素材。

- 原片与可编辑矢量并排显示，也可叠加。完整研究包含五官、展开、卷动与复原，另有独立卷线循环和[待机研究](playground/index.html?study=idle&lang=zh)。
- 待机研究按照抬落、倾斜、压眉、眨眼四条参数轨道编辑。默认「原片节奏」按原片重播，120f 可单独查看接展开的姿态。[连续预览](playground/index.html?study=idle&lang=zh&preview=loop)用于独立循环，默认在 100f 抬头后回正、落稳，120f 回到起始姿态。两版可分别编辑。
- 待机画布上方切换「动作 / 造型 / 曲线」。「造型」里拖轮廓、方点或圆点，分别移动部件、锚点或手柄。右上角可放大到 4×。改的是当前版本的基础形状，不是单帧。
- 「曲线」里点时间轴的菱形选择下一段，拖圆点调整缓动，拖网格看中间姿态。下图显示所选参数的速率，不是鼻尖在画面中的速度。可试「抬落」100f 到 120f，比较先快后慢和先慢后快。
- 预览以 60fps 为目标，原片保持 24fps。空格播放或暂停，方向键逐帧，支持 0.25× 慢放。
- 路径面板可拖动锚点、入出手柄与镜像联动。动画面板可修改线宽、不透明度、旋转和出帧插值。旋转展开还可调整转动角度、中心，以及参与转动的锚点范围。
- 时间轴分轨显示关键姿态，拖动菱形重排时间。在两帧之间编辑会为当前轨道插入关键帧。撤销、重做、本机保存和项目 JSON 导入导出均可使用。
- 当前由少量手工关键姿态构成。主线 10 个固定锚点、17 个姿态，眉线 4 个固定锚点。与原片在细部曲率、旋转和节奏上仍有差距，详见 [设计记录](playground/DESIGN.md)。

[原单线练习](playground/index.html?study=line)继续保留。旧本地数据升级至 60fps 时帧号翻倍，4 秒周期不变。[motion.ts](playground/motion.ts) 定义原练习，[authoredStudy.ts](playground/authoredStudy.ts) 定义本轮关键姿态，[animation.ts](playground/animation.ts) 定义多轨采样。

运行 `npm run test:sheep-line` 检查本轮工作台、原单线练习和 Test00 归档。浏览器交互和连续画面仍需实际检查。
