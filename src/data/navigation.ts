import { Language } from '../../types';

export const NAV_ITEMS: Record<Language, { id: string; label: string }[]> = {
  zh: [
    { id: 'dashboard', label: '主页' },
    { id: 'portfolio', label: '作品' },
    { id: 'articles', label: '文章' },
    { id: 'about', label: '教育' },
    { id: 'contact', label: '联系' }
  ],
  en: [
    { id: 'dashboard', label: 'Home' },
    { id: 'portfolio', label: 'Work' },
    { id: 'articles', label: 'Blog' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' }
  ]
};

export const TAB_PATHS: Record<string, string> = {
  dashboard: '/home', portfolio: '/portfolio', articles: '/articles', about: '/about', contact: '/contact',
};
