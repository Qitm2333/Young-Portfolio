import type { ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  "id": "ux1",
  "common": {
    "tagIds": [
      "uiux",
      "dev",
      "ai",
      "workflow",
      "information-architecture"
    ],
    "image": "https://i0.hdslb.com/bfs/new_dyn/e5ccdd5b1bc704fe87337c35d20dacce605487978.png@1192w.avif",
    "figmaUrl": "",
    "websiteUrl": "https://car-showcase-app.vercel.app/",
    "githubUrl": "https://github.com/Qitm2333/car-showcase-app",
    "bilibiliId": "BV15fqcBpErV"
  },
  "zh": {
    "title": "Quality",
    "subtitle": "从找一张参考图，到完成一次有依据的设计分析",
    "description": "在比亚迪做内饰设计质量时，我常常需要查找、整理和对比大量汽车资料。Quality 从这项日常工作出发，把车型检索、素材收藏、AI 对话与报告生成连成一个工作流程，让收集到的资料真正进入设计判断。",
    "role": "产品设计、交互与 UI、前端实现、n8n 工作流",
    "sections": [
      {
        "type": "text",
        "title": "从我自己的工作开始",
        "content": "在比亚迪造型设计中心，我参与了钛 7 和 RACCO 的内饰设计质量工作。我不是最擅长记住每辆车细节的人，但很喜欢搜集资料、建立对照，再从中发现问题。Quality 就从这里开始：我想给设计质量与感知质量从业者做一个自己也会用的工具。\n\n一次调研不会止于找到一张好看的图片。还要确认它属于哪款车、哪个视角、哪个部件，把相近对象放到一起，最后组织成能够讨论的材料。项目围绕这条任务链展开，而不是把图片墙和 AI 聊天各做成一个孤立入口。"
      },
      {
        "type": "text",
        "title": "让每次查找都有明确的对象",
        "content": "车型、品牌、视角和部件构成筛选的主要维度。它们对应设计师实际提出问题的方式：先限定比较对象，再缩小观察范围。全局搜索负责直接找到已知车型，筛选则负责逐步收敛一组可比较的参考。\n\n列表与详情承担不同密度的信息：先快速判断相关性，再进入单车查看细节。筛选请求还区分“尚未查找”和“查找后没有结果”，避免让空白画面同时表达两种完全不同的状态。"
      },
      {
        "type": "embed",
        "title": "资料如何进入分析",
        "embedId": "quality-flow"
      },
      {
        "type": "gallery",
        "title": "界面与关键任务",
        "images": [
          "https://i0.hdslb.com/bfs/new_dyn/4d66f8ba45f342d90808df5db5435078605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/b031bafbe9ffcd880c98a2cac40dab9e605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/a039e5e06045d05e6cba513f0c38896e605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/47cc22ef2b0050021ed38435c58baa68605487978.png@1192w.avif"
        ],
        "layout": "grid-2"
      },
      {
        "type": "text",
        "title": "收藏不是终点，而是分析的起点",
        "content": "收藏夹把零散的图片变成围绕某个问题组织的资料集合。用户可以建立不同主题的收藏夹，继续移动、删除和整理其中的图片，也可以通过智能整理批量补充指定车型的素材。\n\n这一层的重点是让素材能够继续被使用。收藏夹名称作为标签传给 AI 对话，使“我收集了什么”和“我接下来要讨论什么”保持联系，而不必每次重新描述资料背景。"
      },
      {
        "type": "text",
        "title": "让 AI 接住资料的上下文",
        "content": "AI 对话已经接入产品：新建对话、恢复历史、继续追问和从收藏夹带入标签，都有对应的前端状态与工作流。对话不只是一个通用问答框，而是围绕已有素材继续展开车型与设计讨论。\n\n这也带来了具体的交互问题。用户消息先显示，再等待返回；请求失败时撤回未成功发送的消息。已有对话的标题不会被一次空返回覆盖，重新打开历史时也会恢复标签。比起让 AI 看起来很聪明，这些细节更决定它能否被反复使用。"
      },
      {
        "type": "text",
        "title": "让一次讨论留下可以继续使用的材料",
        "content": "报告生成是已经实现的工作链路。用户在对话里明确比较对象和关注点，再触发生成；系统结合对话与相关图片组织 HTML 报告，把聊天中分散的信息转成可以查看、讨论和打印的材料。\n\n对话与报告使用不同的请求动作，也保留各自的状态。报告生成失败不应该让已有讨论消失；继续聊天也不应该再次出现上一轮的报告错误。设计的重点是把长任务的开始、等待、完成与失败解释清楚，让用户知道接下来可以做什么。"
      },
      {
        "type": "text",
        "title": "返回时，工作现场还在",
        "content": "查资料经常要在列表、单车详情和收藏之间往返。实现中用会话内缓存保留筛选条件、查询结果和查找状态，回到列表时继续原来的任务，减少重复设置。\n\n这里把“暂时的工作现场”和“需要保存的资料”分开处理：筛选与结果服务当前浏览，收藏与对话历史服务后续使用。信息架构不只决定入口怎么排，也决定离开一个页面后，哪些信息应该还在。"
      },
      {
        "type": "text",
        "title": "用 n8n 连起一个能运转的产品",
        "content": "我把前端界面与 n8n 工作流连接起来，让检索、收藏、智能整理、AI 对话和报告生成在同一个产品里协作。React 与 TypeScript 负责页面和交互状态，服务层封装请求；n8n 负责数据查询、处理与 AI 调用，Google Sheets 承担这一阶段的数据组织。\n\n这种方式让我可以从设计问题直接走到可运行的工具。工作流按登录、筛选、详情、收藏、对话和报告拆开，接口用明确的动作与标识关联资料。它是我从“画出工具”走向“把工具做出来”的一次实践。"
      },
      {
        "type": "text",
        "title": "接下来，让资料走进评审",
        "content": "Quality 的图片整理、AI 对话和报告生成已经实现；会议相关部分仍是原型。接下来的方向是让查找与分析形成的材料更自然地进入评审讨论，让结论可以回到参考依据，而不必在会议前重新整理一遍。"
      }
    ],
    "awards": []
  },
  "en": {
    "title": "Quality",
    "subtitle": "From finding a reference to building a grounded design comparison",
    "description": "Working on interior design quality at BYD meant finding, organizing and comparing a large amount of automotive reference material. Quality connects vehicle search, image collections, AI conversations and report generation so that collected references can become part of a design decision.",
    "role": "Product design, interaction and UI, front-end implementation, n8n workflows",
    "sections": [
      {
        "type": "text",
        "title": "Starting with my own work",
        "content": "At BYD’s styling center, I worked on interior design quality for the Titanium 7 and RACCO. Remembering every detail of every vehicle was never my strongest skill. Finding references and building useful comparisons was. Quality began as a tool I wanted to use myself, for people working in design quality and perceived quality.\n\nA reference task rarely ends with a good image. The image needs a vehicle, a viewpoint and a component; related examples need to sit together; the result needs to support a discussion. The project follows that chain rather than treating the image browser and AI chat as separate destinations."
      },
      {
        "type": "text",
        "title": "Give each search a clear object",
        "content": "Brand, model, view and component are the main filtering dimensions. They reflect the order of a practical design question: establish a comparison set, then narrow the area of interest. Global search finds a known vehicle, while filtering helps discover a relevant set.\n\nThe list supports quick relevance judgments; the vehicle detail supports closer inspection. The request state also distinguishes an untouched search from a completed search with no matches, so an empty area does not have to mean two different things."
      },
      {
        "type": "embed",
        "title": "From reference to analysis",
        "embedId": "quality-flow"
      },
      {
        "type": "gallery",
        "title": "Interfaces and key tasks",
        "images": [
          "https://i0.hdslb.com/bfs/new_dyn/4d66f8ba45f342d90808df5db5435078605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/b031bafbe9ffcd880c98a2cac40dab9e605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/a039e5e06045d05e6cba513f0c38896e605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/47cc22ef2b0050021ed38435c58baa68605487978.png@1192w.avif"
        ],
        "layout": "grid-2"
      },
      {
        "type": "text",
        "title": "A collection starts the next task",
        "content": "Collections organize individual images around a question. Users can create different reference sets, move or remove images, and use smart organization to bring in material for selected vehicles.\n\nThe important part is what the collection makes possible next. Collection names travel into the AI conversation as tags, connecting the material already gathered with the question being discussed, rather than asking users to describe that context again."
      },
      {
        "type": "text",
        "title": "Give the AI the reference context",
        "content": "AI conversations are implemented in the product, including new conversations, restored histories, follow-up questions and tags carried over from a collection. The chat extends an existing reference task instead of being a disconnected general-purpose assistant.\n\nThat creates specific interaction requirements. A user message appears immediately, then rolls back if sending fails. An empty response cannot erase an existing conversation title, and opening a saved conversation restores its tags. These details determine whether the feature can support repeated work."
      },
      {
        "type": "text",
        "title": "Turn a discussion into usable material",
        "content": "Report generation is an implemented part of the workflow. Users establish the vehicles and questions in a conversation, then request an HTML report that brings the discussion and relevant images together for review and printing.\n\nConversation and report requests have distinct actions and states. A failed report must not erase the discussion, and continuing the chat must not surface a stale report error. The interaction needs to make the start, wait, completion and failure of a longer task understandable."
      },
      {
        "type": "text",
        "title": "Keep the working context on return",
        "content": "Reference work involves repeated trips between a result list, vehicle details and collections. Session-level caches preserve filters, results and search state so that returning to the list continues the same task.\n\nTemporary working context and saved material have different lifetimes: filters and results support the current session; collections and conversation histories support later work. Information architecture includes what survives a page transition, not only where the navigation sits."
      },
      {
        "type": "text",
        "title": "Connect the product with n8n",
        "content": "I connected the front end to n8n workflows so that search, collections, smart organization, AI conversations and report generation could operate together. React and TypeScript handle the interface and interaction state; services wrap requests; n8n handles data queries, processing and AI calls, with Google Sheets organizing data at this stage.\n\nThe workflows separate login, filtering, vehicle details, collections, conversations and reports, joined by explicit actions and identifiers. Building this was a step from designing a tool to making one that actually runs."
      },
      {
        "type": "text",
        "title": "Bring the material into the review",
        "content": "Image organization, AI conversations and report generation are implemented. Meeting-related support remains a prototype. The next direction is to carry the material into review discussions and make conclusions traceable to their references, without assembling everything again before a meeting."
      }
    ],
    "awards": []
  }
};

export default project;
