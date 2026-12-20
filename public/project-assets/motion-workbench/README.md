# MotionWorkbench

- `cover.svg` 为白底封面的可编辑源稿；`cover.webp` 是其栅格输出。封面仅保留项目名称、黑色曲线与 `workspace-curve.webp` 真实界面，不再使用米灰底、标语或页眉页脚小字。SVG 内嵌截图，可独立打开。
- `workflow.webp / boundaries.webp` 分别采集自 `motion-workflow / motion-boundaries` 面板，用于模块加载失败时的静态预览。
- `workspace-code.webp / workspace-parameters.webp / workspace-curve.webp`：2026-11-29 从项目 GitHub Pages 线上版本采集的真实界面，1440 × 1000。默认 Orbit Study 执行 Apply 成功后，分别展示源码、参数与曲线面板；没有改 DOM、替换预览或叠加虚构控件。线上页面与上方仓库快照分别记录，不假定部署版本恰好对应该提交。

资料以 `Qitm2333/MotionWorkbench` 的 `5cdc52f5568d90c0ab3929622b221264fbd68d37` 为参考。案例聚焦作者的工作台设计与实现；不将示例库中的外部作品算作原创成果。

图示数据在 `src/data/projectStudyPanels.ts`，维护依据见 `docs/development/project-case-sources.md`。

运行 `node scripts/assets/render-project-covers.mjs` 可从仓库内的素材重新生成两张产品封面。流程图预览应从对应 HTML 面板重新采集；它们共用纯白底、黑色文字和少量强调色，只显示标题、步骤插图与一句必要说明。
