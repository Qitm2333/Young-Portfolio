import { Language } from '../../types';

export interface SocialLinks {
  wechat: string;
  xiaohongshu: string;
  bilibili: string;
  px500: string;
  liblib: string;
}

export interface ContactContent {
  baseLabel: string;
  locationValue: string;
  contactLabel: string;
  emailMeLabel: string;
  email: string;
  hello: string;
  intro: string;
  socials: SocialLinks;
  tooltip?: string;
  githubLabel: string;
  footerDesign: string;
}

export const CONTACT_DATA: Record<Language, ContactContent> = {
  zh: {
    baseLabel: "BASE",
    locationValue: "广东，珠海",
    contactLabel: "取得联系",
    emailMeLabel: "邮箱",
    email: "1445531071@qq.com",
    hello: "你好 ;-)",
    intro: "欢迎探讨与合作。",
    socials: {
      wechat: "Young的实验房",
      xiaohongshu: "Young",
      bilibili: "Young",
      px500: "Young",
      liblib: "QM_L"
    },
    githubLabel: "GitHub",
    footerDesign: "Powered by Gemini 3 Pro"
  },
  en: {
    baseLabel: "BASE",
    locationValue: "Zhuhai, Guangdong",
    contactLabel: "Get in touch",
    emailMeLabel: "Email Me",
    email: "1445531071@qq.com",
    hello: "Hello ;-)",
    intro: "Welcome to discuss & cooperate.",
    socials: {
      wechat: "Young's Lab",
      xiaohongshu: "Young",
      bilibili: "Young",
      px500: "Young",
      liblib: "QM_L"
    },
    githubLabel: "GitHub",
    footerDesign: "Powered by Gemini 3 Pro"
  }
};

// Both visual styles use these same destinations and account names.
export const CONTACT_LINKS = [
  { id: 'xiaohongshu', labelZh: '小红书', labelEn: 'RedNote', handle: '@off-key', url: 'https://www.xiaohongshu.com/user/profile/60d4557f00000000010083bc' },
  { id: 'github', labelZh: 'GitHub', labelEn: 'GitHub', handle: '@Qitm2333', url: 'https://github.com/Qitm2333' },
  { id: 'music', labelZh: '网易云音乐', labelEn: 'NetEase Music', handle: '@Qitm', url: 'https://y.music.163.com/m/user?id=95054416' },
  { id: 'liblib', labelZh: 'LibLib', labelEn: 'LibLib', handle: '@QM_L', url: 'https://www.liblib.art/userpage/4b7bd42292f840e2a3aca5a90c8fbf8f/publish' },
];
