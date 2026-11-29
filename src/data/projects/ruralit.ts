import { ArticleCategory, type ProjectRecord } from '../../../types';

const project: ProjectRecord = {
  "id": "ux2",
  "common": {
    "tagIds": [
      "uiux",
      "graphic",
      "motion",
      "prototyping",
      "computer-vision"
    ],
    "image": "https://i0.hdslb.com/bfs/new_dyn/a8d8ee93a8c87fe2f1e08c3872cbb571605487978.png@1192w.avif",
    "date": "2025-10",
    "githubUrl": "https://github.com/Qitm2333/Ruralilt",
    "bilibiliId": "BV1VwqwBnEBt",
    "articleCategory": ArticleCategory.RURALIT
  },
  "zh": {
    "title": "Ruralit",
    "subtitle": "把舞蹈学习，变成一次可以分享的相遇",
    "description": "从我在乡村成长的经历出发，Ruralit 把儿童舞蹈学习、实体卡牌和与家人的连接放在一起。我完成了服务概念、界面、卡牌与角色动效，并把扫码识别和内容播放做成可运行原型，探索数字学习怎样与线下关系发生联系。",
    "role": "服务概念、交互与 UI、卡牌视觉、角色动效、原型开发",
    "sections": [
      {
        "type": "text",
        "title": "不只是一堂线上舞蹈课",
        "content": "我在农村长大，也见过孩子为了学舞蹈，向往几十公里以外的课程。这个项目从这样的个人观察出发：如果学习机会离家很远，数字产品能不能先把入口带近一些？\n\n我没有把目标只设成“把视频搬到手机里”。学习还可以成为与家人分享的事情，也可以成为孩子和身边朋友开始交流的理由。Ruralit 因而同时考虑课程、亲子连接和实体卡牌，先把它们组织成一个服务概念，再通过应用原型检验其中的交互。"
      },
      {
        "type": "text",
        "title": "不同载体，承担不同的关系",
        "content": "App 负责儿童侧的课程发现、内容观看、卡牌收藏与创作入口；家长侧微信小程序属于服务概念，承接远距离陪伴与学习分享；实体卡牌则把发现、收藏和交换带回线下。\n\n三者不必复制同样的功能。它们的分工来自使用场景：孩子需要容易开始的一次活动，家人需要能回应的学习片段，朋友之间需要可以拿出来交换与讨论的东西。公开仓库目前主要对应 App 原型。"
      },
      {
        "type": "embed",
        "title": "把学习与连接放在同一张图里",
        "embedId": "ruralit-service"
      },
      {
        "type": "text",
        "title": "卡牌是入口，也是可以带走的作品",
        "content": "卡牌同时承担视觉识别、内容入口和收藏物三个角色。角色、颜色与版面让不同卡面有自己的性格；卡牌动画又把静态视觉延伸到屏幕里，使实物与数字内容能被联系起来。\n\n因此，卡牌不是课程之外的装饰周边。它尝试把“打开 App 找内容”变成“拿起一张卡，发现它背后的内容”，也为交换和分享留出具体对象。"
      },
      {
        "type": "gallery",
        "title": "实体卡牌与角色视觉",
        "images": [
          "https://i0.hdslb.com/bfs/new_dyn/fbf47af9197befbb451a36c180dd0129605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/8d18a18d926b717d26e11074d09e6463605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/7ea9b5c954b38a1e8a816a9eba3b7c80605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/d6f335e39e2c6b3ecdae0a78c249286e605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/d84405d724faf0185450dfc394678235605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/20ee4cd35cb8b0a3b210e24f5e289ffc605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/582948d1b57fb05cf64d2d149272b8ab605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/b75d6d70be77491635224f4b8dc08825605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/1740103a5a8e280235b27ba86f294f3c605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/84e987c9b85524600d10794da6bb89e0605487978.png@1192w.avif"
        ],
        "layout": "grid-5"
      },
      {
        "type": "gallery",
        "title": "延伸到日常的贴纸",
        "images": [
          "https://i0.hdslb.com/bfs/new_dyn/6945f60e3200dc43263641898e00a446605487978.png@1192w_2384h.avif",
          "https://i0.hdslb.com/bfs/new_dyn/f88df5a38140b65f3228347304ed26cd605487978.png@1192w_2384h.avif",
          "https://i0.hdslb.com/bfs/new_dyn/db6f9728e18a21585daf7ab374a2881e605487978.png@1192w_2384h.avif",
          "https://i0.hdslb.com/bfs/new_dyn/e2ad88243586fe1303d74765da28450b605487978.png@1192w_2384h.avif"
        ],
        "layout": "grid-4"
      },
      {
        "type": "text",
        "title": "识别过程也需要被设计",
        "content": "扫码入口要处理权限、等待、光线变化和不确定的匹配。当前代码会截取相机中央区域，标准化亮度，再比较五张参考卡的颜色直方图；最佳候选与第二名很接近时，需要更多次连续匹配才确认。\n\n这里更值得讲的是防止误触发的过程，而不是一个孤立的识别率数字。原型还提供相机权限错误、过曝提示与识别进度；支持曝光补偿的设备会尝试调整曝光，让用户能够理解“还没识别出来”发生在哪一步。"
      },
      {
        "type": "embed",
        "title": "从一帧图像到一次确认",
        "embedId": "ruralit-recognition"
      },
      {
        "type": "text",
        "title": "让角色在合适的地方动起来",
        "content": "考拉在个人页挥手，在消息页爬上卡牌。它们分别回应“来到自己的空间”和“收到一条连接”，让角色与任务发生关系，而不是让每个页面都持续运动。\n\n实现采用 PNG 序列帧：挥手为 90 帧，爬行动作为 104 帧，按 30fps 播放；进入页面启动，播放完成后停留，离开时清理计时器。序列帧保留了我希望呈现的动作和画面，也需要承担图片体积与加载的取舍。"
      },
      {
        "type": "gallery",
        "title": "角色动作分解",
        "images": [
          "project-assets/ruralit/koala-wave.webp",
          "project-assets/ruralit/koala-climb.webp"
        ],
        "layout": "full"
      },
      {
        "type": "video",
        "title": "卡牌动效 · 01",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(5).mp4",
        "youtubeId": ""
      },
      {
        "type": "video",
        "title": "卡牌动效 · 02",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(4).mp4"
      },
      {
        "type": "video",
        "title": "卡牌动效 · 03",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(3).mp4"
      },
      {
        "type": "video",
        "title": "卡牌动效 · 04",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(2).mp4"
      },
      {
        "type": "video",
        "title": "卡牌动效 · 05",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(1).mp4"
      },
      {
        "type": "text",
        "title": "把动作反馈留作下一阶段",
        "content": "课程观看、卡牌识别、收藏和角色动效已经形成原型。舞蹈动作捕获、儿童骨骼适配、DTW 时间对齐和 AI 视频生成，则是 PreTech 中的技术方案与储备，尚未整合成完整的教学反馈链路。\n\n下一阶段需要回答的不只是算法能否比较动作，还包括儿童怎样理解反馈、怎样避免把学习变成分数压力，以及家长如何参与。现阶段，我先把这些作为设计问题保留下来，让后续研究决定功能应该走多远。"
      }
    ],
    "awards": []
  },
  "en": {
    "title": "Ruralit",
    "subtitle": "A dance lesson that can become a shared moment",
    "description": "Drawing on my experience growing up in a rural village, Ruralit connects children’s dance learning with physical cards and family connection. I developed the service concept, interfaces, card artwork and character motion, then built a working scan-and-play prototype to explore the link between digital learning and relationships offline.",
    "role": "Service concept, interaction and UI, card design, character motion, prototype development",
    "sections": [
      {
        "type": "text",
        "title": "More than an online dance lesson",
        "content": "Growing up in a rural village, I saw children wish for dance lessons far from home. That personal observation prompted a question: if a learning opportunity is a long journey away, could a digital product bring its first step closer?\n\nThe goal was not only to move lessons onto a phone. Learning could also become something to share with family and a reason to connect with nearby friends. Ruralit brings courses, family connection and physical cards into a service concept, then explores its interactions through an app prototype."
      },
      {
        "type": "text",
        "title": "Different media, different relationships",
        "content": "The app handles children’s course discovery, watching, card collections and creation entry points. A proposed parent-facing WeChat Mini Program supports remote connection and sharing. Physical cards bring discovery, collecting and exchange into an offline setting.\n\nEach medium has a different job. A child needs an activity that is easy to start; a parent needs a learning moment they can respond to; friends need something tangible to exchange and discuss. The public repository currently documents the app prototype."
      },
      {
        "type": "embed",
        "title": "Learning and connection together",
        "embedId": "ruralit-service"
      },
      {
        "type": "text",
        "title": "A card is an entry point and an object to keep",
        "content": "The cards have three jobs: visual identity, access to content and a collectible object. Characters, color and composition give each card a distinct personality. Card animations extend that identity onto a screen and connect the physical object with digital content.\n\nThe card is more than merchandise around a course. It explores a different starting point: pick up a card and discover what is behind it, with a tangible object left over for sharing and exchange."
      },
      {
        "type": "gallery",
        "title": "Physical cards and character artwork",
        "images": [
          "https://i0.hdslb.com/bfs/new_dyn/fbf47af9197befbb451a36c180dd0129605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/8d18a18d926b717d26e11074d09e6463605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/7ea9b5c954b38a1e8a816a9eba3b7c80605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/d6f335e39e2c6b3ecdae0a78c249286e605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/d84405d724faf0185450dfc394678235605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/20ee4cd35cb8b0a3b210e24f5e289ffc605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/582948d1b57fb05cf64d2d149272b8ab605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/b75d6d70be77491635224f4b8dc08825605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/1740103a5a8e280235b27ba86f294f3c605487978.png@1192w.avif",
          "https://i0.hdslb.com/bfs/new_dyn/84e987c9b85524600d10794da6bb89e0605487978.png@1192w.avif"
        ],
        "layout": "grid-5"
      },
      {
        "type": "gallery",
        "title": "Stickers for everyday use",
        "images": [
          "https://i0.hdslb.com/bfs/new_dyn/6945f60e3200dc43263641898e00a446605487978.png@1192w_2384h.avif",
          "https://i0.hdslb.com/bfs/new_dyn/f88df5a38140b65f3228347304ed26cd605487978.png@1192w_2384h.avif",
          "https://i0.hdslb.com/bfs/new_dyn/db6f9728e18a21585daf7ab374a2881e605487978.png@1192w_2384h.avif",
          "https://i0.hdslb.com/bfs/new_dyn/e2ad88243586fe1303d74765da28450b605487978.png@1192w_2384h.avif"
        ],
        "layout": "grid-4"
      },
      {
        "type": "text",
        "title": "The recognition process needs design too",
        "content": "Scanning has to handle permissions, waiting, lighting changes and ambiguous matches. The current implementation crops the center of the camera image, normalizes brightness and compares color histograms against five reference cards. A close race between the top two candidates requires more consecutive matches before confirmation.\n\nThe important story is how the prototype avoids triggering too early, rather than an isolated accuracy number. Permission errors, overexposure warnings and matching progress help explain what is happening. On supported cameras, it also attempts exposure compensation."
      },
      {
        "type": "embed",
        "title": "From an image to a confirmation",
        "embedId": "ruralit-recognition"
      },
      {
        "type": "text",
        "title": "Let the character move for a reason",
        "content": "The koala waves on the profile page and climbs onto a card on the message page. These gestures relate to entering a personal space and receiving a connection, rather than keeping every screen in constant motion.\n\nThe implementation uses PNG sequences: 90 frames for the wave and 104 for the climb, played at 30fps. Playback starts on entry, holds when complete and clears its timer on exit. Image sequences preserve the intended artwork and movement, with a corresponding asset-size and loading trade-off."
      },
      {
        "type": "gallery",
        "title": "Character motion, frame by frame",
        "images": [
          "project-assets/ruralit/koala-wave.webp",
          "project-assets/ruralit/koala-climb.webp"
        ],
        "layout": "full"
      },
      {
        "type": "video",
        "title": "Card motion · 01",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(5).mp4",
        "youtubeId": ""
      },
      {
        "type": "video",
        "title": "Card motion · 02",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(4).mp4"
      },
      {
        "type": "video",
        "title": "Card motion · 03",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(3).mp4"
      },
      {
        "type": "video",
        "title": "Card motion · 04",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(2).mp4"
      },
      {
        "type": "video",
        "title": "Card motion · 05",
        "bilibiliId": "",
        "videoUrl": "github.com/Qitm2333/MyDesignAssets/blob/main/UX-02/cardvideo/1%20(1).mp4"
      },
      {
        "type": "text",
        "title": "Leave movement feedback for the next stage",
        "content": "Course viewing, card recognition, collections and character motion form the current prototype. Pose capture, child-skeleton adaptation, DTW alignment and AI video generation are documented technical explorations in PreTech, not an integrated teaching-feedback system.\n\nThe next questions go beyond whether an algorithm can compare movements: how a child understands feedback, how to avoid turning learning into score pressure, and how parents might participate. These remain design questions for further research rather than assumed outcomes."
      }
    ],
    "awards": []
  }
};

export default project;
