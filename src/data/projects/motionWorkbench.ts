import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  "id": "motion-workbench",
  "common": {
    "tagIds": [
      "dev",
      "creative-tools",
      "prototyping"
    ],
    "image": "project-assets/motion-workbench/cover.webp",
    "websiteUrl": "https://qitm2333.github.io/MotionWorkbench/",
    "githubUrl": "https://github.com/Qitm2333/MotionWorkbench"
  },
  "zh": {
    "title": "MotionWorkbench",
    "subtitle": "做出动效之后，还能继续创作的工作台",
    "description": "AI 可以很快给出一个会动的结果，但后续怎么调、怎么理解、怎么放进项目，仍然需要工具。MotionWorkbench 是我正在开发的代码动效工作台，把源码、参数、曲线和运行画面放到一起，让一次实验可以被继续编辑、保存和复用。",
    "role": "产品方向、工作台交互与 UI、应用开发",
    "sections": [
      {
        "type": "text",
        "title": "动效生成之后，创作还没有结束",
        "content": "我在工作中越来越多地接触代码与 AI 生成的动效。一个效果能跑起来，并不意味着它容易继续调整：时长可能藏在多处代码里，曲线缺少可见的入口，资源与依赖也可能散落在不同文件。\n\nMotionWorkbench 从这个问题出发，但当前先把创作工具链做好：组织源码、运行效果、暴露参数、编辑曲线，再把整个项目保存下来。AI 协作是未来可能接入的方向，现阶段产品本身没有内置 Agent。"
      },
      {
        "type": "text",
        "title": "让不同任务轮流成为主角",
        "content": "工作台保留源码树与运行预览，Code、Parameters 和曲线编辑共用主工作区域。读代码时给编辑器空间，调节时把注意力交给控件，预览也可以放大。这样不必把所有工具同时摊在屏幕上。\n\n源码修改与运行更新采用明确的 Apply 操作。参数调整则通过声明的接口实时反馈。两者节奏不同：写到一半的代码可以暂时不运行，而已经暴露的数值可以边看边调。界面需要解释这层区别，而不是把“实时”当成所有操作的唯一规则。"
      },
      {
        "type": "gallery",
        "title": "工作台的三个工作状态",
        "images": [
          "project-assets/motion-workbench/workspace-code.webp",
          "project-assets/motion-workbench/workspace-parameters.webp",
          "project-assets/motion-workbench/workspace-curve.webp"
        ],
        "layout": "full"
      },
      {
        "type": "embed",
        "title": "代码与可调节的入口",
        "embedId": "motion-workflow"
      },
      {
        "type": "text",
        "title": "参数不是另一份代码",
        "content": "参数由项目源码声明名称、类型、默认值和范围，工作台据此生成控件；用户调节后的值作为覆盖值保存到 project.json。支持数字、开关、颜色、选项和文本，分组帮助较复杂的实验保持可读。\n\n这样把“创作者决定什么可调”和“使用者这次调成什么”分开。HTML 与 React 项目通过 CSS 变量和参数事件接收更新，React 组件需要自行订阅事件；Canvas2D 项目则从自己的参数上下文读取。控件统一了入口，并不掩盖各运行环境的差异。"
      },
      {
        "type": "text",
        "title": "曲线先成为一种清楚的资源",
        "content": "线性、三次贝塞尔和归一化弹簧曲线都有稳定 ID 与可保存的数据。Canvas2D 中，代码可通过 curves.sample(id, progress) 采样；同一条曲线既能被编辑器展示，也能被创作代码调用。\n\n曲线负责“给定进度，返回一个值”，不负责播放时钟、触发或中断。归一化弹簧曲线也不同于持有位置和速度的物理弹簧。先把这些语义说清楚，后续才有可能讨论时间轴或跨运行环境的动画接口；当前 HTML / React 的曲线调用尚未与 Canvas2D 完全贯通。"
      },
      {
        "type": "text",
        "title": "保存的是作品，而不是一次运行现场",
        "content": "项目以普通目录保存源码、资源和 project.json，也可以导出包含本地资源的便携 JSON。草稿用 IndexedDB 恢复。浏览器不支持目录访问时，导入与导出仍保留继续工作的路径。\n\n源码、入口、参数覆盖和曲线属于项目；DOM、编辑器模型、GPU 对象和运行实例不属于项目。恢复一个作品不等于恢复粒子运动到某一刻的全部位置与速度。这条边界让保存与迁移更可解释，也避免给用户一个无法兑现的“恢复现场”。"
      },
      {
        "type": "embed",
        "title": "可维护性从边界开始",
        "embedId": "motion-boundaries"
      },
      {
        "type": "text",
        "title": "运行环境与生命周期也属于体验",
        "content": "工作台支持 Canvas2D、HTML/CSS、React，以及 Three.js 的创作入口。浏览器内编译负责相对导入和支持的依赖桥接；HTML 与 React 在隔离 iframe 中运行，本地资源通过虚拟目录与 Blob URL 解析。它提供一组明确的运行时，不宣称能打开任意 npm 工程。\n\n预览控制器一次拥有一个有效实例。新的 Apply 请求完成后再替换旧实例，过期结果会被清理，过期的错误与参数通知也不再写回界面。对于快速修改、切换项目和重复运行，这些不可见的清理决定了工具是否可靠。"
      },
      {
        "type": "text",
        "title": "示例应该能拆开继续做",
        "content": "示例库按名称、类型与说明检索，每个示例打开后都是独立的可编辑副本，而不是一段嵌在页面里的成品。源码、资源和可调参数一起出现，保存时成为自己的项目。\n\n外部案例保留来源与各自的授权说明，不把它们当成我的原创动效。对我来说，这个工作台更重要的方向仍然是从零创作：先让工具稳定、作品可携带，再逐步补上动效语义和学习组织。"
      }
    ]
  },
  "en": {
    "title": "MotionWorkbench",
    "subtitle": "A workspace for motion that stays editable",
    "description": "AI can produce a moving result quickly. Understanding it, tuning it and making it part of a project still take tools. MotionWorkbench is a code-first workspace I am building around source, parameters, curves and a running preview, so an experiment can remain editable, portable and reusable.",
    "role": "Product direction, workspace interaction and UI, application development",
    "sections": [
      {
        "type": "text",
        "title": "Making it move is not the end",
        "content": "Working with code and AI-generated motion revealed a recurring gap: a running effect is not always easy to adjust. Timing can be scattered through source, curves have no visible entry point, and assets and dependencies live in different files.\n\nMotionWorkbench starts by making the creation toolchain usable: organize source, run the project, expose parameters, edit curves and save the work. AI collaboration may come later; the current application does not include an agent."
      },
      {
        "type": "text",
        "title": "Let each task have room",
        "content": "The workspace keeps the project explorer and running preview available while Code, Parameters and curve editing share the main work area. Editing source, adjusting a control and inspecting a curve do not all need to occupy the screen at once. The preview can expand when the result needs attention.\n\nSource changes use an explicit Apply action. Declared parameters can feed back live. These are different rhythms: incomplete code can wait, while a known value can be adjusted against a running scene. The interface should explain that distinction rather than make every action immediately executable."
      },
      {
        "type": "gallery",
        "title": "Code, parameters and curve editing in the workspace",
        "images": [
          "project-assets/motion-workbench/workspace-code.webp",
          "project-assets/motion-workbench/workspace-parameters.webp",
          "project-assets/motion-workbench/workspace-curve.webp"
        ],
        "layout": "full"
      },
      {
        "type": "embed",
        "title": "Source and exposed controls",
        "embedId": "motion-workflow"
      },
      {
        "type": "text",
        "title": "Parameters are not another copy of the code",
        "content": "Project source declares parameter names, types, defaults and ranges. Workbench builds controls from those declarations and saves the user’s values as overrides in project.json. Numbers, booleans, colors, options and text support different studies, with groups keeping larger sets understandable.\n\nThe author decides what can be adjusted; the user decides its current value. HTML and React use CSS variables and parameter events, with React components subscribing explicitly. Canvas2D reads its own parameter context. A shared control surface does not make the runtimes identical."
      },
      {
        "type": "text",
        "title": "Give curves a clear meaning first",
        "content": "Linear, cubic Bézier and normalized spring curves have stable IDs and serializable definitions. Canvas2D code can use curves.sample(id, progress), while the editor displays the same evaluation rules.\n\nA curve maps progress to a value. It does not own a clock, a trigger or interruption behavior. A normalized spring curve is also different from a physical spring with position and velocity. Those boundaries come before a timeline or a shared animation API. HTML/React curve access is not yet equivalent to Canvas2D."
      },
      {
        "type": "text",
        "title": "Save a project, not a running browser",
        "content": "Projects save as ordinary folders containing source, local assets and project.json. A portable JSON bundle includes local resources, while IndexedDB supports draft recovery. Import and export provide a continuation path when browser folder access is unavailable.\n\nSource, entries, overrides and curves belong to the saved project. DOM nodes, editor models, GPU objects and runtime instances do not. Reopening a project does not restore every particle position or physics velocity from a previous session. A clear boundary makes persistence understandable."
      },
      {
        "type": "embed",
        "title": "Maintenance starts with boundaries",
        "embedId": "motion-boundaries"
      },
      {
        "type": "text",
        "title": "Runtime ownership is part of the experience",
        "content": "The workspace has Canvas2D, HTML/CSS, React and Three.js creation paths. In-browser compilation resolves relative imports and supported dependency bridges. HTML and React run inside isolated iframes, with local resources resolved through a virtual directory and Blob URLs. Supported runtimes are explicit; arbitrary npm repositories are not promised.\n\nA preview controller owns one active instance. A successful Apply replaces it; superseded results are disposed, and stale errors or parameter events cannot update the workspace. These lifecycle rules make repeated edits and project changes predictable."
      },
      {
        "type": "text",
        "title": "An example should open into something editable",
        "content": "The examples browser searches names, renderers and descriptions. Each example opens as an independent editable copy, with source, assets and parameters, rather than an embedded finished demo. Saving makes it a separate project.\n\nExternal examples retain their provenance and individual terms; they are not presented as my original motion work. The main direction remains creation from scratch: make the tool dependable and the projects portable, then develop motion semantics and learning features further."
      }
    ]
  }
};

export default project;
