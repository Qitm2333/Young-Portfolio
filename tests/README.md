# 测试入口

从仓库根目录运行。用 `npm test` 自动发现全部 `*.test.mjs`，也可以按改动范围运行以下命令：

| 命令 | 覆盖范围 |
| --- | --- |
| `npm run test:website` | [网站](website/)：项目内容、路由和 Ask AI；也可以分别运行 `npm run test:content`、`npm run test:ai` |
| `npm run test:ice` | [Little Ice](torras-little-ice/)：基础动效、图版、取帧和圣诞版。取帧测试使用模拟页面，不生成 Live Photo |
| `npm run test:christmas` | [圣诞版](torras-little-ice/christmas/)：外扩、辉光、括号与礼物交接 |
| `npm run test:connections` | [Loose Connections](loose-connections/)：悬挂、物理、风场、文字与持久化设置，包含长时模拟 |
| `npm run test:sheep-line` | [Sheep Line](sheep-line/) 工作台的关键姿态、连续采样、旋转过渡、导入校验，原单线练习和 Test00 归档 |
| `npm run test:sheep-line:test00` | [Sheep Line Test00 归档](sheep-line/Test00/)：旧试样的几何与线条生长数值检查 |

只检查一个文件时，例如 `node --test tests/torras-little-ice/christmas/arc-flow.test.mjs`。测试中的 `/projects/...` 为 Vite 模块地址；直接导入的相对路径则从测试文件出发。新增目录时同步检查 `package.json` 的分组命令是否覆盖新文件。

数值测试不能代替视觉检查，特别是裁切、SVG 副本样式和字形渲染。参见[连续性检查](../docs/design/motion.md)。
