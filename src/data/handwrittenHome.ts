import { Language } from '../../types';

/**
 * Story copy belongs only to the handwritten edition. Keep the original landing
 * page's HOME_DATA in home.ts unchanged; this narrative can evolve independently.
 */
export type HomeStoryPart =
  | { type: 'text'; text: string }
  | { type: 'project'; projectId: string; label: string };

export interface HomeStoryMedia {
  src: string;
  alt: string;
  caption?: string;
}

export interface HomeStoryChapter {
  id: string;
  title: string;
  paragraphs: HomeStoryPart[][];
  illustration?: 'workbench';
  /** Add a real image later by setting src; empty slots stay out of the page. */
  media?: HomeStoryMedia;
}

export interface HandwrittenHomeContent {
  headline: string;
  subheadline: string;
  introduction: string;
  chapters: HomeStoryChapter[];
  closing: string;
}

const text = (value: string): HomeStoryPart => ({ type: 'text', text: value });
const project = (projectId: string, label: string): HomeStoryPart => ({ type: 'project', projectId, label });

export const HANDWRITTEN_HOME_DATA: Record<Language, HandwrittenHomeContent> = {
  zh: {
    headline: '你好，我是 Young。',
    subheadline: '现在在 TORRAS 做智能硬件的屏显交互。',
    introduction: '负责 UI、动效，以及它们如何在真实产品中被体验到。',
    chapters: [
      {
        id: 'a-long-way-here',
        title: '绕了一点路，才走到这里',
        paragraphs: [
          [text('大学刚开始读机械，觉得工图太乏味，后来转去工业设计。那时我已经在用 AE 做动态设计，一直想进入这个行业。疫情打乱了原来的计划，我的第一份工作成了比亚迪造型设计中心的设计质量。')],
          [text('我参与了钛 7 和 RACCO 的内饰设计质量工作。比起记住每辆车的细节，我更擅长搜集和整理资料。于是我做了 '), project('ux1', 'Quality'), text('：一个给设计质量从业者用的图片检索平台，也尝试把 AI 对话和智能报告放进工作流程里。那时候我还没法靠 vibe coding 做产品，技术流程主要用 n8n 搭建。')],
        ],
      },
      {
        id: 'following-curiosity',
        title: '离开熟悉的轨道之后',
        paragraphs: [
          [text('离开比亚迪后，我做了一段自由职业，接外包，也给自己留时间做更实验的东西。'), project('ux2', 'Ruralit'), text(' 和 '), project('v8', 'Cubtharsis'), text('，就是那段时间里对不同题材和表达方式的尝试。')],
        ],
      },
      {
        id: 'design-meets-device',
        title: '让设计早点出现在真实设备上',
        paragraphs: [
          [text('现在在 TORRAS，我主要做屏显产品的交互、UI 和动效。从大眼仔、小冰块到最近上市的气泡牙刷，方案跟着 3C 产品的节奏一轮轮往前走。')],
          [text('硬件产品从设计稿走到设备上，常常要等很久，交互也就很晚才能真正被看见。我基于 OpenPencil 做了 '), project('op-embedded-studio', 'OP-Embedded-Studio'), text('，想把设计师验证屏显方案的等待和准备成本降下来。')],
        ],
        illustration: 'workbench',
      },
      {
        id: 'motion-as-a-system',
        title: '动效生成之后，还要能继续做下去',
        paragraphs: [
          [text('最近我在做 '), project('motion-workbench', 'MotionWorkbench'), text('。AI 做动效会越来越强，但一个项目要长期维护，就不能只停在“生成出效果”。我想让代码和曲线都能被看见、理解和调整，让动效更容易接进真实的工程流程。')],
        ],
      },
      {
        id: 'always-exploring',
        title: '工作之外，也一直在试新东西',
        paragraphs: [
          [text('大三时我开始在 Google Colab 上玩 Disco Diffusion，后来训练 Stable Diffusion LoRA，也为 Flux 生态训练过模型。这些模型在 LibLib 上累计有超过 17.5 万次使用。最近，我也在尝试为公司的产品评审搭建渲染流程。')],
        ],
      },
      {
        id: 'life-and-making',
        title: '还有摄影、音乐和生活',
        paragraphs: [
          [text('我喜欢摄影，也喜欢音乐。大学时做过吉他社副社长，我的音乐作品在网易云累计播放超过 18 万次。最近大把时间都给了工作和探索，留给生活的时间少了些；也希望慢慢把镜头和吉他重新拿起来。')],
        ],
      },
    ],
    closing: '好奇心常常会把我带到新的地方。',
  },
  en: {
    headline: "Hello, I'm Young.",
    subheadline: 'I work on screen-based interactions for smart devices at TORRAS.',
    introduction: 'My work spans UI, motion, and how they feel on a real product.',
    chapters: [
      {
        id: 'a-long-way-here',
        title: 'A longer way around',
        paragraphs: [
          [text('I started college studying mechanical engineering, then switched to industrial design because I wanted to make more interesting things. I was already making motion studies in After Effects and hoped to work in that field. The pandemic changed those plans; my first job was in design quality at BYD’s styling center.')],
          [text('I worked on interior design quality for the BYD Titanium 7 and RACCO. I was never the person who could recall every detail of every car, but I was good at finding and organizing references. That led me to build '), project('ux1', 'Quality'), text(', an image research tool for design-quality teams, with AI conversations and report generation in the workflow. Before I could vibe-code a product, I was building the workflow with n8n.')],
        ],
      },
      {
        id: 'following-curiosity',
        title: 'After leaving the familiar path',
        paragraphs: [
          [text('After BYD, I freelanced for a while, took on client work, and made room for more experimental projects. '), project('ux2', 'Ruralit'), text(' and '), project('v8', 'Cubtharsis'), text(' came from trying different subjects and ways of telling a story.')],
        ],
      },
      {
        id: 'design-meets-device',
        title: 'Getting design onto real devices sooner',
        paragraphs: [
          [text('At TORRAS, I work on interaction, UI, and motion for screen-based products. From Big Eye and Little Ice to the recently launched Bubble toothbrush, the work moves at the pace of consumer electronics.')],
          [text('Hardware can take a long time to move from a design file to a working device, so interactions are often seen very late. Built on OpenPencil, '), project('op-embedded-studio', 'OP-Embedded-Studio'), text(' is my attempt to make screen concepts easier and faster for designers to try on-device.')],
        ],
        illustration: 'workbench',
      },
      {
        id: 'motion-as-a-system',
        title: 'Motion should stay editable after it is generated',
        paragraphs: [
          [text('I’m now building '), project('motion-workbench', 'MotionWorkbench'), text('. AI will get better at making motion, but a project that lasts needs more than a finished-looking output. I want the code and curves to stay visible and adjustable, so motion can become part of a maintainable engineering workflow.')],
        ],
      },
      {
        id: 'always-exploring',
        title: 'Always trying something new',
        paragraphs: [
          [text('I started experimenting with Disco Diffusion in Google Colab during my third year of college, then trained Stable Diffusion LoRAs and models for the Flux ecosystem. Those models have now been used more than 175,000 times on LibLib. More recently, I’ve been exploring a rendering workflow for product reviews at work.')],
        ],
      },
      {
        id: 'life-and-making',
        title: 'Photography, music, and the rest of life',
        paragraphs: [
          [text('I love photography and music. I was vice president of the campus guitar club, and my music has passed 180,000 plays on NetEase Cloud Music. Lately, work and experiments have taken most of my time. I hope to pick up my camera and guitar a little more often again.')],
        ],
      },
    ],
    closing: 'Curiosity keeps leading me somewhere new.',
  },
};
