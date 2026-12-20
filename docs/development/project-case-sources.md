# 项目案例资料与维护

本轮整理日期：2026-11-29。项目负责人此前的经历说明、已有作品图片与视频，以及下列公开仓库共同构成案例依据。Canva 调研资料尚未读取，现阶段不补写访谈、样本、实验结果或成效数字。后续拿到调研后，在各案例的背景与方案之间插入相应 `text / gallery`，不另建项目或页面。

正文在 `src/data/projects/`，英文流程图编排在 `src/data/projectStudyPanels.ts`。流程图是对实现或服务概念的说明，不能被描述为产品截图。画面来源与编辑范围另见各 `public/project-assets/<project>/README.md`。

## Quality · `ux1`

仓库：[Qitm2333/car-showcase-app](https://github.com/Qitm2333/car-showcase-app/tree/00581aad33a2cd5db3a19b85b644c501e3b4c574)。保留已有 ID、封面、四张设计图、演示链接与视频入口。

| 依据 | 支撑内容 |
| --- | --- |
| `README.md`、`PROJECT_EXPERIENCE.md` | 产品范围、前端与 n8n / Google Sheets 组织、检索/收藏/对话/报告链路 |
| `src/pages/CarShowcaseMain.tsx` | 模块缓存保留筛选、结果与查询状态；初始空白与查找无结果的区分 |
| `src/pages/FavoritesDetail.tsx`、`src/services/smartOrganizeService.ts` | 收藏、整理、车型素材请求 |
| `src/services/aiAnalysisService.ts` | 发送消息、对话列表/详情、报告生成接口与标签字段 |
| `src/contexts/AIAnalysisContext.tsx` | 标签恢复、消息乐观更新与失败回滚、保留已有标题、报告状态 |
| `N8NAll/最终部分工作流.json` | 195 节点的整合实现，包含 DeepSeek、AI Agent、向量嵌入、Google Sheets、对话与报告路径 |
| `N8NAll/N8ND4/NEW02/AI分析功能工作流.json` | 后续 AI 对话与报告工作流，含实际模型与数据节点 |
| `N8NAll/N8ND5/整合工作流-多车型筛选版.json` | 多车型素材获取与整理工作流 |

负责人在本轮明确纠正：大部分 AI 工作流已实现，会议部分为原型。正文按已实现的 AI 对话、整理与报告链路叙述。早期 `N8ND4/NEW/README.md` 的模拟节点与手工接入说明，只能代表当时模板，不能被用来否定后续完整实现。公开副本不等于线上凭证与服务配置；本轮未调用其 Webhook 或提交业务请求。

不照搬文档里无测量方法的性能百分比；不把 Quality 写成已替代人工判断或已完成量产质量评估。会议部分单独作为后续原型，不把整个 AI 部分统称为原型。

## Ruralit · `ux2`

仓库：[Qitm2333/Ruralilt](https://github.com/Qitm2333/Ruralilt/tree/dcdfa8cbeea221f5957e259d646c91be6e062bcf)。作品名仍为 Ruralit；仓库名 Ruralilt、README 的 Koala Learning App 都指向这份原型资料。保留十四张卡牌/贴纸、五段卡牌视频、封面与演示入口。

| 依据 | 支撑内容 |
| --- | --- |
| 负责人叙述与现有项目介绍 | 乡村成长经历、舞蹈学习与亲子/线下连接的服务概念 |
| `README.md`、`src/components/HomePage.tsx` | 应用原型范围、课程与内容入口 |
| `src/components/CardDetection.tsx` | 当前执行路径：中央裁切、亮度标准化、颜色直方图候选、分差与 2–3 次连续确认、相机错误和曝光补偿 |
| `src/components/ProfilePage.tsx`、`MessagePage.tsx` | 90/104 帧的 PNG 动作、30fps、进入播放、播放结束与退出清理 |
| `public/KoalaSequence/`、`public/KoalaClimb/` | 新增动作分解图的原始帧 |
| `PreTech/01–06`、`README.md` 的“技术储备” | 动作捕获、儿童骨骼适配、DTW、ComfyUI 等后续技术方案 |

README 的多算法识别与 OCR 笔记不等于当前扫描执行路径。当前 `verifyCardFeatures` 直接通过，主评分为归一化颜色直方图，不能将存在但未调用的 ORB/OCR 代码写成最终决策。未采用文档中的 95% 等识别率，缺少可核对的测量条件。家长小程序与线下交换按服务意图叙述，不声称已部署或已改善儿童情感状态。

## MotionWorkbench · `motion-workbench`

仓库：[Qitm2333/MotionWorkbench](https://github.com/Qitm2333/MotionWorkbench/tree/5cdc52f5568d90c0ab3929622b221264fbd68d37)。新增独立项目，展示方向只归入应用开发（Dev）。

| 依据 | 支撑内容 |
| --- | --- |
| `README.md` | 运行环境、编辑/Apply/参数的不同节奏、目录/便携 JSON/IndexedDB、示例来源与边界 |
| `docs/architecture.md` | 项目、不可变操作、存储、预览、工作台分层；Apply 不等于磁盘 Save |
| `docs/动效发展思考.MD` | 从零创作优先；AI/Agent、完整时间轴、跨环境动效接口暂未作为实现承诺 |
| `src/domain/parameters.ts` | 数字、布尔、颜色、选项、文本的声明和有效性规则 |
| `src/domain/curves.ts` | 线性、三次贝塞尔、归一化弹簧的资源与求值 |
| `src/preview/controller.ts`、`html.ts` | 预览实例替换、过期请求清理、HTML/React 沙箱 |
| 2026-11-29 的 GitHub Pages 线上界面采集 | 默认 Orbit Study 在 Apply 成功后，源码、参数和曲线三种工作状态；不是解释图或伪造 UI |

`curves.sample` 当前是 Canvas2D 能力；不要将它写成所有渲染环境均已共享。没有内置 AI Agent。示例库中的外部作品不作为作者原创动效成果；案例重点是工作台设计与工程组织，不罗列外部示例充当作品产出。恢复项目不等于恢复运行时模拟状态。

## OP-Embedded-Studio · `op-embedded-studio`

仓库：[Qitm2333/OP-Embedded-Studio](https://github.com/Qitm2333/OP-Embedded-Studio/tree/270ac64d12ea2d451fd829b534d63fd17115baa9)。新增独立项目，展示方向只归入应用开发（Dev）。

| 依据 | 支撑内容 |
| --- | --- |
| `README.md` | 上游来源、默认 USB/BLE、交互状态图、适配、AI 确认、固件兼容检查与实验 Wi-Fi |
| `src/app/editor/embedded-design-source.ts` | 编辑器到设备特性的设计源适配边界 |
| `src/features/embedded-display/model/types.ts` | Profile、RGB565 payload、状态机、事件、构建与状态类型 |
| `src/features/embedded-display/composables/useEmbeddedDisplay.ts`、`runtime/catalog.ts` | 设备、预编译固件与传输的组织 |
| `tools/embedded-display/README.md`、`OPERATION_GUIDE_CN.md`、`screen_profiles/README_CN.md` | 显示驱动、适配设备与构建限制 |
| `public/readme/embedded-display-panel.png`、`ai-device-deployment.png` | 新增的两张真实产品截图 |

画布、文档格式、渲染、排版、AI、MCP、CLI 等基础来自 OpenPencil，正文明确致谢，作者新增贡献聚焦嵌入式工作链路。USB/BLE 为默认路径；Wi-Fi/实时镜像为实验能力。自定义屏幕 JSON 可用于预览/编码，但不自动生成匹配固件。不要把设计验证链路写成量产工具链已完整覆盖。

## 后续维护

- 新调研直接加入现有 `sections`，优先保留原始图文，并标明项目时间与方法。研究发生在项目之后时，应按后续验证呈现，避免倒填成最初的设计依据。
- 新的产品实拍、录屏、测试记录可替换或补充图示；解释图与实际截图应继续区分。
- 主文案在项目记录内；重复使用的图示编排在 `projectStudyPanels.ts`；模块入口只负责渲染。不要把正文迁进页面组件。
- 两套站点共用案例数据；仅为手拙版首页现有文字增加了两个项目链接，国际主义首页内容保持独立。
