import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  "id": "op-embedded-studio",
  "common": {
    "tagIds": [
      "dev",
      "embedded",
      "prototyping",
      "creative-tools"
    ],
    "image": "project-assets/op-embedded-studio/cover.webp",
    "githubUrl": "https://github.com/Qitm2333/OP-Embedded-Studio"
  },
  "zh": {
    "title": "OP-Embedded-Studio",
    "subtitle": "让屏显交互，早点出现在真实设备上",
    "description": "做智能硬件屏显时，设计稿往往要等到开发接入后才能真正被体验。我基于 OpenPencil，扩展了设备适配、交互预览、RGB565 内容编码和 USB / BLE 传输，把从画布到真实屏幕的验证流程交回设计师手中。",
    "role": "衍生产品设计、设备工作流与交互、软件与固件集成",
    "sections": [
      {
        "type": "text",
        "title": "设计稿走到屏幕上，要等多久",
        "content": "在 TORRAS 做屏显交互、UI 和动效，让我反复碰到同一个问题：电脑上看起来合适的方案，放到真实产品上可能完全不同。屏幕尺寸、圆形裁切、像素密度、触摸与按键，都影响体验；但要看到这些差异，常常要等开发介入。\n\n我想把这段验证提前。先让设计师自己选画面、配置屏幕、组织基本交互，再把它送到设备上。这个项目的目标不是替代完整的嵌入式产品开发，而是让设计评审能够尽早发生在真实的尺寸与输入条件里。"
      },
      {
        "type": "text",
        "title": "站在 OpenPencil 的画布上继续做",
        "content": "项目基于 OpenPencil 的开源编辑器。画布、文档模型、渲染、排版、AI、MCP 与 CLI 等基础能力来自上游；我的扩展围绕嵌入式屏幕、交互模拟、内容烘焙、设备协议与固件链路展开。\n\n设计源通过一层适配接口暴露选中 Frame 或图片、文档版本和渲染能力。设备模块不必直接读取整套编辑器内部状态，画布也不必承担串口连接与传输细节。这样保留可编辑设计的基础，同时为设备工作建立自己的边界。"
      },
      {
        "type": "embed",
        "title": "从画布到设备的最短工作链",
        "embedId": "embedded-workflow"
      },
      {
        "type": "text",
        "title": "先让目标屏幕的限制进入设计",
        "content": "画面适配不是上传前的一个小选项。拉伸会改变比例；等比缩放保留完整内容并补背景；不缩放保留源像素，超出部分居中裁切。圆屏还需要可见范围，避免重要信息被边缘切掉。\n\n设备模拟器、烧录确认卡和内容编码沿用同一套适配规则。设计师在预览中调整的裁切、背景和比例，应该与传到设备的结果一致。屏幕方案把分辨率、可视区域、颜色顺序和字节序等约束组织起来，减少在画布与硬件参数之间反复猜测。"
      },
      {
        "type": "gallery",
        "title": "烧录面板与 AI 部署确认",
        "images": [
          "project-assets/op-embedded-studio/display-panel.webp",
          "project-assets/op-embedded-studio/ai-deployment.webp"
        ],
        "layout": "grid-2"
      },
      {
        "type": "text",
        "title": "把状态关系与设备预览分开",
        "content": "交互栏上半部分组织状态与事件，下半部分检查设备效果。状态节点对应 Frame 或 PNG 序列，连接决定点击、长按或 BOOT 事件后去哪里。手动浏览、定时幻灯片与自定义事件图，覆盖从方案对比到小型流程原型的不同复杂度。\n\n连接从端口建立，只有落到有效目标端口才会生效，减少误连。预览只驱动当前状态机，不会因为点了一次模拟按钮就操作真实硬件。没有触屏的设备则可以用 BOOT 单击与长按承担前后切换，让原型尊重目标设备实际拥有的输入。"
      },
      {
        "type": "text",
        "title": "把第一次接入和后续更新放在一条路上",
        "content": "USB 流程先检查固件是否兼容：可以直接传内容时就传，不兼容时更新基础固件、等待重连，再继续当前任务。设计师不需要先理解一个独立的“初始化”流程，才能看到第一张图。\n\n兼容设备后续更新的是内容，而不是每次重新烧整套应用。USB 与 BLE 是默认提供的路径；连接、构建、传输与失败分别有状态，串口占用、设备未选择、固件不兼容和内容失效也应给出不同的恢复方式。Wi-Fi 与实时镜像仍作为实验能力保留。"
      },
      {
        "type": "text",
        "title": "AI 可以准备，部署仍需要确认",
        "content": "继承的 AI 设计能力可以结合参考图修改可编辑画布；设备扩展则让同一段对话继续准备单画面或多状态交互。准备阶段生成主机侧内容，用户能先看目标屏幕、调整适配并试运行。\n\n真正传输发生在确认之后，再请求设备权限。完成或被替代的卡片收进历史，避免多轮试验把对话挤满。这里的重点是让“生成了一个方案”和“操作了真实设备”在界面上有明确的分界。"
      },
      {
        "type": "text",
        "title": "屏幕配置可以扩展，固件能力要匹配",
        "content": "当前实现把 Frame 或图片烘焙成 RGB565 内容，并支持交互状态与 PNG 序列。屏幕方案可以记录驱动、分辨率、GPIO、总线与存储等信息，也能导出 JSON 交换。\n\n但保存一个自定义方案，不等于自动拥有可烧录固件。实际部署还需要匹配的驱动、构建产物和 manifest。把“可预览、可编码”和“设备已可烧录”区分开，是这个工具持续扩展到不同屏幕时必须守住的产品边界。"
      },
      {
        "type": "text",
        "title": "把等待变成可以亲手验证的一步",
        "content": "这个项目对我最直接的价值，是让屏幕里的设计不再只能停在电脑演示中。它把画布、状态、像素格式、设备连接与固件协作串起来，也让我开始从整条验证链路思考交互设计。\n\n下一步仍然是把常见设备和异常恢复打磨好，再逐步减少每种新屏幕的接入成本。这里展示的是设计验证工具，不把一套原型部署流程等同于量产固件方案。"
      }
    ]
  },
  "en": {
    "title": "OP-Embedded-Studio",
    "subtitle": "Get screen interactions onto real devices sooner",
    "description": "In smart-hardware work, a screen concept often becomes tangible only after engineering integration. Built on OpenPencil, this project adds display profiles, interaction preview, RGB565 encoding and USB/BLE transfer, giving designers a more direct path from an editable canvas to a real display.",
    "role": "Derivative product design, device workflows and interaction, software/firmware integration",
    "sections": [
      {
        "type": "text",
        "title": "How long before a design reaches a screen?",
        "content": "Designing interaction, UI and motion for devices at TORRAS keeps bringing me back to a gap: a concept that works on a desktop can feel different on the product. Size, circular clipping, pixel density, touch and physical buttons all matter, but seeing those differences often depends on engineering integration.\n\nI wanted to move that check earlier: select a design, configure a display, connect basic interactions and send it to hardware. The purpose is to make design reviews happen under real dimensions and input constraints, rather than replace the complete embedded-product development process."
      },
      {
        "type": "text",
        "title": "Build on OpenPencil’s editor foundation",
        "content": "OpenPencil provides the canvas, document model, rendering, typography, AI, MCP and CLI foundations. My extensions focus on embedded displays, interaction simulation, content baking, device protocols and firmware integration.\n\nA design-source adapter exposes selected Frames or images, document revisions and rendering. The device feature does not need the editor’s entire internal state, and the canvas does not need to own serial connections. This preserves editable design while giving device workflows their own boundary."
      },
      {
        "type": "embed",
        "title": "A path from canvas to device",
        "embedId": "embedded-workflow"
      },
      {
        "type": "text",
        "title": "Bring display constraints into the design",
        "content": "Image fitting is a design decision: stretch changes proportions; contain preserves the full image with a background; native size keeps source pixels and crops centrally if needed. Circular displays also need a visible boundary so that critical content does not disappear at the edge.\n\nThe simulator, confirmation card and encoder use the same fit rules. Cropping, background and proportions seen in preview should correspond to the transferred content. Profiles organize resolution, viewport, color order and byte order, reducing guesswork between a canvas and a display."
      },
      {
        "type": "gallery",
        "title": "Device panel and AI deployment confirmation",
        "images": [
          "project-assets/op-embedded-studio/display-panel.webp",
          "project-assets/op-embedded-studio/ai-deployment.webp"
        ],
        "layout": "grid-2"
      },
      {
        "type": "text",
        "title": "Separate state relationships from device preview",
        "content": "The Interaction panel organizes states and events above a live device preview. Nodes represent Frames or PNG sequences; transitions determine where touch or BOOT events lead. Manual browsing, timed slideshows and custom event graphs support different prototype needs.\n\nConnections must land on valid target ports to create a transition. Preview controls operate the simulated state machine without touching hardware. On devices without touch, BOOT clicks and long presses can provide forward and backward navigation, respecting the actual available input."
      },
      {
        "type": "text",
        "title": "Keep first deployment and later updates on one path",
        "content": "The USB flow checks firmware compatibility first. Compatible devices receive content directly; incompatible devices get updated base firmware, reconnect and continue the pending task. A designer does not need to discover a separate initialization workflow before seeing the first image.\n\nLater changes update content rather than reflash the whole application each time. USB and BLE are default paths. Connection, build, transfer and failure have separate states, with recovery tailored to missing device selection, a busy port, incompatible firmware or stale content. Wi-Fi and mirroring remain experimental."
      },
      {
        "type": "text",
        "title": "AI can prepare; deployment needs confirmation",
        "content": "The inherited AI design capability can use reference images to modify an editable canvas. The device extension continues the same conversation into preparing single-screen or multi-state content. Preparation stays on the host, where users can inspect the target display, adjust fitting and preview interactions.\n\nActual deployment follows explicit confirmation and a device permission request. Finished or superseded cards collapse into history. The interface keeps a clear distinction between preparing a proposal and operating real hardware."
      },
      {
        "type": "text",
        "title": "A screen profile still needs compatible firmware",
        "content": "Frames or images become RGB565 payloads, with interaction states and PNG-sequence support. Profiles record drivers, resolution, GPIO, buses and storage, and can be exchanged as JSON.\n\nSaving a custom profile does not automatically create flashable firmware. Deployment still needs compatible drivers, build artifacts and a manifest. Distinguishing what can be previewed and encoded from what can actually be flashed is essential to extending the tool to more displays."
      },
      {
        "type": "text",
        "title": "Make the waiting period something I can test",
        "content": "The direct value for my work is getting a screen concept beyond a desktop presentation. Connecting canvas, states, pixel formats, device sessions and firmware has also changed how I think about interaction: the validation path is part of the design.\n\nThe next work is to improve common-device support and recovery, then reduce the setup cost for additional screens. This is a design-validation tool; a prototype-deployment flow is not presented as a production firmware system."
      }
    ]
  }
};

export default project;
