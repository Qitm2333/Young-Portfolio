import { Language } from '../../types';

export const NAV_ITEMS: Record<Language, { id: string; label: string }[]> = {
  zh: [
    { id: 'dashboard', label: '主页' },
    { id: 'portfolio', label: '作品' },
    { id: 'explore', label: '探索' },
    { id: 'contact', label: '联系' }
  ],
  en: [
    { id: 'dashboard', label: 'Home' },
    { id: 'portfolio', label: 'Work' },
    { id: 'explore', label: 'Explore' },
    { id: 'contact', label: 'Contact' }
  ]
};

export const TAB_PATHS: Record<string, string> = {
  dashboard: '/home', portfolio: '/portfolio', explore: '/explore', articles: '/articles', contact: '/contact',
};
