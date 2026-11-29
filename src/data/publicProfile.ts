import type { Language } from '../../types';

/** Public facts only. Contact details and project claims live in their own records. */
export const PUBLIC_PROFILE: Record<Language, {
  name: string;
  role: string;
  focus: string;
  background: string;
  exploration: string;
  life: string;
}> = {
  zh: {
    name: 'Young',
    role: 'TORRAS · 交互设计师',
    focus: '智能硬件屏显交互、UI 与动效',
    background: '大学从机械转到工业设计，期间开始使用 After Effects 做动态设计。第一份工作是在比亚迪造型设计中心做设计质量，参与钛 7 和 RACCO 的内饰设计质量工作。离开后做过自由职业与动态设计实验，现在在 TORRAS 负责屏显产品的交互、UI 和动效，参与过大眼仔、小冰块和气泡牙刷。',
    exploration: '持续探索动效、代码与生成式 AI。大学时开始玩 Disco Diffusion、Stable Diffusion 并训练 LoRA，分享过相关实践；后来为厂商训练的模型在 LibLib 累计获得 175k+ 使用量。目前也在探索产品评审渲染流程，以及让设计更早出现在真实设备上、让代码动效可以持续编辑的工具。',
    life: '喜欢摄影和音乐，大学期间担任吉他社副社长，自己的音乐在网易云累计超过 180k 播放。对世界保持探索欲，也希望给生活留出更多时间。',
  },
  en: {
    name: 'Young',
    role: 'Interaction designer at TORRAS',
    focus: 'Screen interactions, UI, and motion for smart devices',
    background: 'Switched from mechanical engineering to industrial design at university and began making motion studies in After Effects. His first role was in design quality at BYD’s styling center, contributing to the interiors of Titanium 7 and RACCO. Freelance work and motion experiments followed. He now designs screen interactions, UI, and motion at TORRAS, with work on Big Eye, Little Ice, and the Bubble toothbrush.',
    exploration: 'Explores motion, code, and generative AI. Began experimenting with Disco Diffusion, Stable Diffusion, and LoRA training at university and shared the practice with classmates. Models trained for manufacturers later passed 175k uses on LibLib. Also explores product-review rendering workflows and tools that bring designs onto devices earlier and keep code-based motion editable.',
    life: 'Enjoys photography and music, was vice president of the university guitar club, and has passed 180k plays on NetEase Cloud Music. Curious about the world and hoping to make more time for life outside work.',
  },
};

/** References to existing records; this does not reorder the Work page. */
export const AI_FEATURED_PROJECT_IDS = ['ux1', 'op-embedded-studio', 'motion-workbench', 'ux2', 'v1', 'g2'];

export const PUBLIC_SKILLS = {
  design: ['After Effects', 'Photoshop', 'Figma', 'ComfyUI', 'TouchDesigner'],
  modeling: ['Cinema 4D', 'Blender'],
  dev: ['React', 'TypeScript', 'Unity', 'C#', 'n8n'],
};
