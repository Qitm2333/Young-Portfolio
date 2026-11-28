import { Language, Category } from '../../types';

export interface HeroItem {
  text: string;
  category: Category | null;
}

export interface HomeContent {
  heroItems: HeroItem[];
  intro: string;
  selectedWorks: string;
  years: string;
}

export const HOME_DATA: Record<Language, HomeContent> = {
  zh: {
    heroItems: [
      { text: "动态媒体", category: Category.VIDEO },
      { text: "交互设计", category: Category.UI },
      { text: "应用开发", category: Category.DEV },
      { text: "游戏设计", category: null },
      { text: "音乐", category: null }
    ],
    intro: "不懂设计的摄影师不是一个好的产品经理。|边学边做，MVP生活，迈向全栈，但更看重实际价值。",
    selectedWorks: "精选作品",
    years: "[ 2021 — 2025 ]"
  },
  en: {
    heroItems: [
      { text: "Motion Media", category: Category.VIDEO },
      { text: "UI/UX", category: Category.UI },
      { text: "Development", category: Category.DEV },
      { text: "Game Design", category: null },
      { text: "Music", category: null }
    ],
    intro: "A photographer who doesn't understand design is not a good product manager. | Learning by doing, living the MVP life, aiming for full-stack, but valuing actual impact above all.",
    selectedWorks: "Selected Works",
    years: "[ 2021 — 2025 ]"
  }
};
