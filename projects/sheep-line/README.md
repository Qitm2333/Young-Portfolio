# Sheep Line / 羊线

羊线项目已从头重启。项目页仍保留，旧版交互与试样已收进 [`Test00/`](Test00/README.md)，作为归档查看，不作为新一轮设计的视觉基准。

打开 `/projects/sheep-line/index.html` 会进入 [`Test00/index.html`](Test00/index.html)，旧网页和其中的状态切换都保留在归档页。正式羊形象尚未确定，当前在 Motion Lab 集中查看动作研究，Playground 保留原工作台与历史试验。

## Motion Lab · 动态设计研究

准备新案例时，先看[如何逐帧对照与拆动作](../../docs/design/motion-study.md)，再看[各个案例为什么这样组织、如何复查](motion-lab/DESIGN.md)。

从 Sheep Line 详情的 Studies & extensions 打开[研究集](motion-lab/index.html?lang=zh)。首页 01 是 [Notion AI 系列](motion-lab/index.html?lang=zh&study=notion)，进入后按 01 表情与拆转、02 卷写与回脸、03 侧目与探看选择。首页 02 把临摹与原创延展并排展示，03 对照同一个字标的两种演绎，04 看两个点如何变成一双眼睛。均独立于后续的正式羊线内容。

顶部「贝塞尔路径」在研究集、状态机主画布、动作样本与拆解主画布上显示实际绘制的路径。蓝线和方点是路径与锚点，橙线和圆点是控制柄。显示的是当帧裁剪和变换后的结果，不是动画关键帧，也不能拖动。开关仅记在本机。叠影仍只显示前后轮廓。

- [表情与拆转](motion-lab/index.html?lang=zh&study=expression)与[卷写与回脸](motion-lab/index.html?lang=zh&study=writing)复用 Playground 的两套播放器。点节点单独循环，点箭头过渡到目标，点橙色小图单独研究这条过渡。
- [闭眼 · 起笔](motion-lab/index.html?lang=zh&study=writing&clip=write)：点下方造型停在对应帧，点两个造型间的箭头循环该段。「完整片段」恢复整段。可慢放、逐帧、叠看 ±3f、试节奏重心和第一圈宽度。预览不保存，不改整组。
- [侧目与探看](motion-lab/index.html?lang=zh&study=gaze)：蓝黄两组共用 540f。点画面进入[左右侧目](motion-lab/index.html?lang=zh&study=gaze&clip=blue&view=timing)或[歪头探看](motion-lab/index.html?lang=zh&study=gaze&clip=yellow&view=timing)，分别试眉梢回摆和视线偏转。
- [线条性格](motion-lab/index.html?lang=zh&study=behaviour)：柔韧、生长、拉伸三个临摹片段按 60 fps 对应原片的 75、85、160 帧。原片节奏保留剪切；并排和拆解预览分别为生长、拉伸补了 35、25 帧回程。[游圈](motion-lab/index.html?lang=zh&study=behaviour&clip=travelling)为原创延展，不混入原片节奏。见[动作定义](motion-lab/lineBehaviour.ts)和[姿态标记](motion-lab/samples.ts)。
- [线与字标](motion-lab/index.html?lang=zh&study=pollinate)：临摹用户提供的 Pollinate 动画。[A · 依次归位](motion-lab/index.html?lang=zh&study=pollinate&clip=a)和 [B · 分组归位](motion-lab/index.html?lang=zh&study=pollinate&clip=b) 在 60 fps 下分别为 352、372 帧。同步对照时一起起笔，短版退场后留白等长版，不拉伸时间。拆解页放大中央区域，可只看线、检查回卷和回弹，或在「点跃 → 落点」看独立的小点。见[线形与字母轨道](motion-lab/pollinate.ts)。 同组的[十二式](motion-lab/index.html?lang=zh&study=pollinate&version=posters)是根据静态海报另做的动效。整版看错峰，连写看 12 式衔接，点单张进拆解；每式 251f，含起笔前静置 18f，150f「成形」对照静稿。在[双叶](motion-lab/index.html?lang=zh&study=pollinate&version=posters&clip=01&view=timing)或[弹簧](motion-lab/index.html?lang=zh&study=pollinate&version=posters&clip=09&view=timing)的时间关系中，点选字母查看笔尖带动的位移、旋转与落位。
- [双点表演](motion-lab/index.html?lang=zh&study=duet)：完整循环 536f，另有六段局部放大。看[左望与瞪大](motion-lab/index.html?lang=zh&study=duet&clip=gaze&view=timing)、[错峰追赶](motion-lab/index.html?lang=zh&study=duet&clip=flight&view=timing)或[单眼眨动](motion-lab/index.html?lang=zh&study=duet&clip=wink&view=timing)。勾选「只看双点」隐藏字标，把「形变幅度」调到 −100 可看同一走位下的圆点，再回到 0 比较表情。选中单点会跟随合球，分开后仍跟随原来的点。左侧可切到 [B · 运动设计](motion-lab/index.html?lang=zh&study=duet&version=b&clip=flight&view=timing)，在同一帧比较两版，单独开关镜头或改变腾跃高度。在[落地借力](motion-lab/index.html?lang=zh&study=duet&version=b&clip=vault&view=timing)选中球，关掉「镜头跟随」看从左到右的完整路径，再打开看镜头怎样追上球、带出字标。
- 05–08 从四张静稿出发，都是独立的动态试验：[1OK · 拉力](motion-lab/index.html?lang=zh&study=tension)九种展开与回收、[线与花](motion-lab/index.html?lang=zh&study=meadow)四种承接、[写一个微笑](motion-lab/index.html?lang=zh&study=smile)三段书写表情、[一团羊毛](motion-lab/index.html?lang=zh&study=wool)六种卷放。默认连播，点右侧动作跳转；暂停时点动作看代表姿态。「并排看」对照同组造型，点画面进拆解。
- 各组的「动作拆解」底部都能在「关键姿态」与「时间关系」之间切换。例如看[摇头](motion-lab/index.html?lang=zh&study=expression&clip=shake&view=timing)的转向与倾斜、[起笔](motion-lab/index.html?lang=zh&study=writing&clip=write&view=timing)的眉眼交接、[生长](motion-lab/index.html?lang=zh&study=behaviour&clip=organic&view=timing)的裁切与回收，或 [Pollinate](motion-lab/index.html?lang=zh&study=pollinate&clip=a&view=timing) 的字母落位。横轴共用片段帧号，纵轴各自缩放，只比较时序。点键可定位到小数帧，拖动图表按整帧定位，不改动画。
- 实心点是设键，空心点是程序补的归位键，左侧数量包含两者。「函数」是直接用公式驱动的动作，「结果」是叠加或测量后的值；两者都不把绘图采样标成键。
- 默认看总览。多元素片段可点画布上的部件或可点击的行名，单独看它的时间轨、贝塞尔辅助线与叠影。部件暂时出画时仍保留选择。点画布空白、标签的 × 或按 `Esc` 返回总览。单线片段点线条也能查看轨迹。
- 选中后默认打开「位移轨迹」。菱形是起点，橙点是当前帧，蓝线上的小点间隔相同时间，越密代表走得越慢。位移轨迹与「贝塞尔路径」可以独立显隐：前者看怎么走，后者看当帧轮廓。
- [状态机案例和姿态标记](motion-lab/studies.ts)与动作算法分开维护。循环展示完整周期，不只截取整组播放时使用的开头。拆解按预设出点取样，不继承手动触发的相位。为避免短区间快速闪回，仅在拆解页给短过渡和局部区间的首尾留出观察时间，不给连续循环加停顿。

## Playground · 线条动作工作台

从 Explore → 羊线 → Studies & extensions 打开 [Playground](playground/index.html)，支持 `?lang=zh` 和 `?lang=en`。默认进入[表情状态机](playground/index.html?lang=zh&study=machine)，研究用户提供的 Notion AI 短片左下符号。属于临摹研究，不作为 Sheep Line 原创发布素材。

- 四个循环是常规、皱眉、零件旋转、摇头。点节点单看循环，点箭头播放该方向的过渡并留在目标循环。点「整组连播」从当前位置继续。连播按原片节奏取每个状态的一段（整组 5.08 秒），不等待完整循环。大图下面拖当前段，底部时间轴拖整组。
- [表情状态机 2](playground/index.html?lang=zh&study=machine2)研究右上符号。五官待机与卷写可单独循环；两条箭头分别检查闭眼起笔、收圈回脸与蹙眉回弹。两套研究都可 0.25× 慢放和逐帧查看。
- 右上角「历史研究」可以回到原来的编辑页和旧六状态流转；新状态图不读写旧工程。

### 历史研究 · [右上符号与卷线](playground/index.html?study=reference&lang=zh)及表情编辑

- 原片与可编辑矢量并排显示，也可叠加。完整研究包含五官、展开、卷动与复原，另有独立卷线循环和[表情研究](playground/index.html?study=idle&lang=zh)。
- 待机研究按照抬落、倾斜、压眉、眨眼四条参数轨道编辑。默认「原片节奏」按原片重播，120f 可单独查看接展开的姿态。[连续预览](playground/index.html?study=idle&lang=zh&preview=loop)用于独立循环，默认在 100f 抬头后回正、落稳，120f 回到起始姿态。两版可分别编辑。
- 表演页选中轨道后可编辑当前关键帧值；造型与曲线分别处理基础轮廓/闭眼修形和插值节奏。整体 PSR 当前不作为可见控制项，路径形态仍用独立锚点/手柄编辑。
- 表情研究还包括原片左下符号的[侧目](playground/index.html?study=idle&clip=glance&preview=loop&view=split&frame=65&track=look&lang=zh)与[摇头](playground/index.html?study=idle&clip=shake&view=source&frame=25&lang=zh)。侧目连续版 130–170f 为另设计的回程。两个新片段多出俯仰与转向；压眉负值是挑眉。
- 画布上方切换「表演 / 造型 / 曲线」；眨眼修形收在造型的「闭眼形态」子项。观察方式可选动作拆解、原片对照、最终预览。在拆解中点小图选轨，时间轴 S 独显、M 禁用，可多选。「复制定位」记录片段、帧、轨道与独显/禁用状态；要一起复核本机修改，另附项目 JSON。
- 同一预览版本的五个表演共享造型和眨眼设计，时间轨分别编辑、重置。「造型」里拖轮廓、方点或圆点，分别移动部件、锚点或手柄。右上角可放大到 4×。改的是当前版本的基础形状，不是单帧。
- 造型的「闭眼形态」比较自动造型和修形结果，0% 改基础眼形，1–100% 可分别拖动左右眼修形。形态轴不写时间关键帧；「带入当前表情」可以看修改在选定帧是否合适。
- 「曲线」里点时间轴的菱形选择下一段，拖圆点调整缓动，拖网格看中间姿态。下图显示所选参数的速率，不是鼻尖在画面中的速度。可试「抬落」100f 到 120f，比较先快后慢和先慢后快。
- 预览以 60fps 为目标，原片保持 24fps。空格播放或暂停，方向键逐帧，支持 0.25× 慢放。
- 路径面板可拖动锚点、入出手柄与镜像联动。动画面板可修改线宽、不透明度、旋转和出帧插值。旋转展开还可调整转动角度、中心，以及参与转动的锚点范围。
- 时间轴分轨显示关键姿态，拖动菱形重排时间。在两帧之间编辑会为当前轨道插入关键帧。撤销、重做、本机保存和项目 JSON 导入导出均可使用。[状态流转与过渡设计](playground/index.html?lang=zh&study=idle&preview=loop&view=single&flow=1)可手动触发或整组连播待机、卷线、蹙眉、摇头、低头与侧目。手动模式持续播放单个循环；连播按动作出入点衔接，不重复独立回程。表情、卷写、拆转按方向保存参数。
- 当前由少量手工关键姿态构成。主线 10 个固定锚点、17 个姿态，眉线 4 个固定锚点。与原片在细部曲率、旋转和节奏上仍有差距，详见 [设计记录](playground/DESIGN.md)。

[原单线练习](playground/index.html?study=line)继续保留。旧本地数据升级至 60fps 时帧号翻倍，4 秒周期不变。[motion.ts](playground/motion.ts) 定义原练习，[authoredStudy.ts](playground/authoredStudy.ts) 定义本轮关键姿态，[animation.ts](playground/animation.ts) 定义多轨采样。

运行 `npm run test:sheep-line` 检查本轮工作台、原单线练习和 Test00 归档。浏览器交互和连续画面仍需实际检查。
