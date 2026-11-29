import type { Language } from '../../types';
import type { HandCharacterPlacement, HandCharacterTarget } from './handwrittenCharacters';

/** The narrative and widgets belong only to the handwritten homepage. */
export type HomeStoryPart =
  | { type: 'text'; text: string }
  | { type: 'project'; projectId: string; label: string }
  | { type: 'contact'; contactId: 'music'; label: string };

export type HomeProductId = 'big-eye' | 'little-ice' | 'bubble';
export interface HomeStoryMedia { src: string; outlineSrc: string; alt: string; }
export interface HomeProjectPreview {
  projectId: string;
  /** Flattened gallery image index; omitted means the project's cover. */
  imageIndex?: number;
  /** Decorative figures attach to the image edges, independently of language. */
  figures?: HandCharacterPlacement[];
}
export interface HomeStoryWidget {
  type: 'projects';
  layout: 'pair' | 'feature' | 'reel' | 'tools' | 'photos';
  items: HomeProjectPreview[];
}
export interface HomeStoryChapter {
  id: string;
  title: string;
  paragraphs: HomeStoryPart[][];
  widgets?: HomeStoryWidget[];
}
export interface HandwrittenHomeContent {
  headline: string;
  subheadline: string;
  introduction: string;
  /** Shared Work identities; this collage belongs to the handwritten Home only. */
  products: { id: HomeProductId; projectId: string; media: HomeStoryMedia; figures?: HandCharacterPlacement[] }[];
  chapters: HomeStoryChapter[];
  closing: string;
}

const text = (value: string): HomeStoryPart => ({ type: 'text', text: value });
const project = (projectId: string, label: string): HomeStoryPart => ({ type: 'project', projectId, label });
const music = (label: string): HomeStoryPart => ({ type: 'contact', contactId: 'music', label });
const productImage = (id: HomeProductId, alt: string): HomeStoryMedia => ({ src: `/project-assets/torras-products/${id}.webp`, outlineSrc: `/project-assets/torras-products/${id}-edge.svg`, alt });
const productFigures: Record<string, HandCharacterPlacement[]> = {
  'big-eye': [{ pose: 'nap', alternates: ['handstand', 'balance'], anchor: 'top-left' }],
  bubble: [{ pose: 'climb', alternates: ['inspect', 'tinker'], anchor: 'bottom-right' }],
};
export const homeProductCastId = (id: string) => `product-${id}`;
export function homeCharacterTargets(content: HandwrittenHomeContent): HandCharacterTarget[] {
  return [
    ...content.products.map(product => ({ id: homeProductCastId(product.id), figures: product.figures })),
    ...content.chapters.flatMap(chapter => chapter.widgets?.flatMap(widget => widget.items.map(item => ({ id: item.projectId, figures: item.figures }))) ?? []),
  ];
}

// Shared references resolve images and destinations from PROJECTS.
const studentWork: HomeStoryWidget = { type: 'projects', layout: 'pair', items: [
  { projectId: 'v1', figures: [{ pose: 'handstand', alternates: ['nap', 'stitch', 'float', 'balance'], anchor: 'top-left' }, { pose: 'hoist', alternates: ['hang', 'climb', 'inspect'], anchor: 'bottom-right' }] },
  { projectId: 'g2', figures: [{ pose: 'fish', alternates: ['dive', 'swing', 'hang'], anchor: 'top-right' }] },
] };
const quality: HomeStoryWidget = { type: 'projects', layout: 'feature', items: [
  { projectId: 'ux1', imageIndex: 1, figures: [{ pose: 'inspect', alternates: ['hoist', 'hang', 'climb'], anchor: 'bottom-right' }] },
] };
const experiments: HomeStoryWidget = { type: 'projects', layout: 'reel', items: [
  { projectId: 'v2', figures: [{ pose: 'balance', alternates: ['handstand', 'stitch', 'float', 'nap'], anchor: 'top-left' }] },
  { projectId: 'v5' },
  { projectId: 'v6', figures: [{ pose: 'swing', alternates: ['fish', 'hang', 'dive', 'perch'], anchor: 'top-right' }] },
] };
const tools: HomeStoryWidget = { type: 'projects', layout: 'tools', items: [
  { projectId: 'op-embedded-studio', imageIndex: 1, figures: [{ pose: 'stitch', alternates: ['climb', 'peek', 'tinker', 'handstand'], anchor: 'top-left' }] },
  { projectId: 'motion-workbench', imageIndex: 2, figures: [{ pose: 'float', alternates: ['fish', 'handstand', 'hoist', 'perch'], anchor: 'top-right' }] },
] };
const photos: HomeStoryWidget = { type: 'projects', layout: 'photos', items: [
  { projectId: 'p1', figures: [{ pose: 'camera', alternates: ['nap', 'inspect', 'hang'], anchor: 'bottom-left' }] },
  { projectId: 'p2' },
] };

export const HANDWRITTEN_HOME_DATA: Record<Language, HandwrittenHomeContent> = {
  zh: {
    headline: '你好，我是 Young。',
    subheadline: '现在在 TORRAS 做智能硬件的屏显交互。',
    introduction: '负责 UI、动效，以及它们如何在真实产品中被体验到。',
    products: [
      { id: 'big-eye', projectId: 'torras-big-eye', media: productImage('big-eye', '蓝色大眼仔充电器，圆形屏幕显示一双眼睛'), figures: productFigures['big-eye'] },
      { id: 'little-ice', projectId: 'torras-little-ice', media: productImage('little-ice', '透明蓝色小冰块充电器') },
      { id: 'bubble', projectId: 'ranvoo-bubble', media: productImage('bubble', '白色气泡牙刷的刷头、表情屏与手柄近景'), figures: productFigures.bubble },
    ],
    chapters: [
      {
        id: 'motion-from-the-start',
        title: '动效，一直是我想做的事',
        paragraphs: [
          [text('大学最初读的是机械，后来转到了工业设计。比起工图，我更喜欢琢磨一个东西可以怎样动起来。那时候就开始用 AE 做各种尝试，慢慢确定了自己想做的方向。')],
          [text('我做过 '), project('v1', 'Canva 的动态演绎'), text('，也把对音乐的兴趣放进了毕业设计，做了 '), project('g2', '五声音阶动态海报'), text('。从节奏、声音到画面的变化，这些尝试一直影响着我现在的工作。')],
        ],
        widgets: [studentWork],
      },
      {
        id: 'byd-and-quality',
        title: '第一份工作，走了一点弯路',
        paragraphs: [
          [text('疫情打乱了原来的求职计划，我的第一份工作是在比亚迪造型设计中心做设计质量，参与了钛 7 和 RACCO 的内饰设计质量工作。')],
          [text('我不太擅长记住每辆车的细节，但很会搜集和整理资料。于是做了 '), project('ux1', 'Quality'), text('，把车型图片检索、收藏、AI 对话和报告生成串起来。那时主要用 n8n 搭建工作流，也是我第一次把工作里的问题做成自己的工具。')],
        ],
        widgets: [quality],
      },
      {
        id: 'still-making-motion',
        title: '工作会变，探索没有停',
        paragraphs: [
          [text('即使工作和最初的方向有些偏离，我也一直在做自己的动效。离开比亚迪后，自由职业和实验项目又给了我一些尝试不同表达的时间。')],
          [project('v2', '康定斯基'), text(' 补上了大学时想做抽象音乐可视化的遗憾；'), project('v5', '菲比'), text(' 让我第一次完整走过 Blender 的动画流程；后来又继续尝试 '), project('v6', '风格化渲染'), text('。有些结果和预想不一样，但每次都能多学一点。')],
        ],
        widgets: [experiments],
      },
      {
        id: 'tools-for-going-further',
        title: '再往前一点，就开始自己做工具',
        paragraphs: [
          [text('做屏显交互后，我发现设计稿常常要等很久才能出现在真实设备上。我基于 OpenPencil 做了 '), project('op-embedded-studio', 'OP-Embedded-Studio'), text('，希望设计师可以更早地把画面和交互拿到设备上试。')],
          [text('最近在做的 '), project('motion-workbench', 'MotionWorkbench'), text('，则延续了我对动效的兴趣：AI 可以很快做出一个效果，我还希望代码、参数和曲线都能被理解和调整，让一次实验可以继续做下去。')],
        ],
        widgets: [tools],
      },
      {
        id: 'life-and-making',
        title: '也喜欢镜头和吉他',
        paragraphs: [
          [text('工作之外，我喜欢摄影和音乐。大学时做过吉他社副社长，自己的音乐在 '), music('网易云'), text(' 累计有超过 18 万次播放。最近留给生活的时间少了些，也希望慢慢把镜头和吉他重新拿起来。')],
        ],
        widgets: [photos],
      },
    ],
    closing: '好奇心常常会把我带到新的地方。',
  },
  en: {
    headline: "Hello, I'm Young.",
    subheadline: 'I design screen-based interactions for smart devices at TORRAS.',
    introduction: 'UI, motion, and how they feel on a real product.',
    products: [
      { id: 'big-eye', projectId: 'torras-big-eye', media: productImage('big-eye', 'Blue Big Eye charger with two eyes on its round screen'), figures: productFigures['big-eye'] },
      { id: 'little-ice', projectId: 'torras-little-ice', media: productImage('little-ice', 'Translucent blue Little Ice charger') },
      { id: 'bubble', projectId: 'ranvoo-bubble', media: productImage('bubble', 'Close-up of the white Bubble toothbrush head, expressive display, and handle'), figures: productFigures.bubble },
    ],
    chapters: [
      {
        id: 'motion-from-the-start',
        title: 'Motion has been there from the start',
        paragraphs: [
          [text('I started college in mechanical engineering, then switched to industrial design. I was more interested in how things could move than in engineering drawings. Experiments in After Effects gradually helped me find the work I wanted to do.')],
          [text('I made a '), project('v1', 'Canva motion piece'), text(' and brought my interest in music into my graduation project, a series of '), project('g2', 'pentatonic-scale animated posters'), text('. Those early experiments in rhythm, sound and movement still shape my work.')],
        ],
        widgets: [studentWork],
      },
      {
        id: 'byd-and-quality',
        title: 'My first job took a different route',
        paragraphs: [
          [text('The pandemic changed my job plans. My first role was in design quality at BYD’s styling center, working on interior design quality for the Titanium 7 and RACCO.')],
          [text('I was better at finding and organizing references than remembering every detail of every car. That led to '), project('ux1', 'Quality'), text(': vehicle image search, collections, AI conversations and reports in one workflow. Built largely with n8n at the time, it was my first attempt to turn a problem at work into a tool of my own.')],
        ],
        widgets: [quality],
      },
      {
        id: 'still-making-motion',
        title: 'Different jobs. Still making motion.',
        paragraphs: [
          [text('Even when my day job took me away from motion, I kept making personal studies. After BYD, freelance work and experimental projects gave me more room to try different approaches.')],
          [project('v2', 'Kandinsky'), text(' revisited the abstract music visualization I had wanted to explore in college. '), project('v5', 'Phoebe'), text(' took me through a complete Blender animation workflow, followed by more '), project('v6', 'stylized rendering'), text('. The results did not always match the plan, but each experiment taught me something.')],
        ],
        widgets: [experiments],
      },
      {
        id: 'tools-for-going-further',
        title: 'Going further meant making tools',
        paragraphs: [
          [text('Working on device interfaces showed me how long a design can wait before anyone experiences it on hardware. Built on OpenPencil, '), project('op-embedded-studio', 'OP-Embedded-Studio'), text(' helps designers try screens and interactions on a device earlier.')],
          [text('My current project, '), project('motion-workbench', 'MotionWorkbench'), text(', follows the same curiosity about motion. AI can make an effect quickly; I want its code, parameters and curves to stay understandable and adjustable, so the experiment can keep going.')],
        ],
        widgets: [tools],
      },
      {
        id: 'life-and-making',
        title: 'A camera, a guitar, and the rest of life',
        paragraphs: [
          [text('I also love photography and music. I was vice president of the campus guitar club, and my music has passed 180,000 plays on '), music('NetEase Cloud Music'), text('. Lately there has been less time for life outside work. I hope to pick up my camera and guitar a little more often again.')],
        ],
        widgets: [photos],
      },
    ],
    closing: 'Curiosity keeps leading me somewhere new.',
  },
};
