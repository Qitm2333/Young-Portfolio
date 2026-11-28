import React from 'react';
import { Language } from '../types';
import { Home, Briefcase, FileText, GraduationCap, Mail, Plus, Bot } from 'lucide-react';
import { TranslateIcon } from './icons/TranslateIcon';
import { NAV_ITEMS } from '../src/data/navigation';


interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  language: Language;
  toggleLanguage: () => void;
  onNewProject?: () => void;
  onOpenAiChat?: () => void;
  editorMode?: boolean;
  onLogoClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

// 导航项配置
const NAV_ICONS = [
  { id: 'dashboard', icon: Home },
  { id: 'portfolio', icon: Briefcase },
  { id: 'articles', icon: FileText },
  { id: 'about', icon: GraduationCap },
  { id: 'contact', icon: Mail },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  language,
  toggleLanguage,
  onNewProject,
  onOpenAiChat,
  editorMode = false,
  onLogoClick,
}) => {
  return (
    <>
      {/* Desktop Sidebar - Narrow Icon Bar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-14 bg-cream border-r border-primary/10 flex-col items-center py-6 z-50">
        
        {/* Click switches style; Alt/Option + click opens the editor. */}
        <button
          type="button"
          data-style-toggle
          className={`cursor-pointer mb-8 transition-all select-none ${editorMode ? 'text-accent' : ''}`}
          onClick={onLogoClick}
          title={language === 'zh' ? '点击切换新风格；Option / Alt + 点击编辑' : 'Switch style; Alt + click to edit'}
          aria-label={language === 'zh' ? 'Young，切换到新风格' : 'Young, switch to handwritten style'}
        >
          <span className={`text-sm font-black tracking-tighter leading-none select-none ${editorMode ? 'text-accent' : 'text-primary'}`}
                style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}>
            YOUNG
          </span>
        </button>

        {/* Divider */}
        <div className="w-6 h-[1px] bg-primary/20 mb-6"></div>

        {/* Nav Icons */}
        <nav className="flex-1 flex flex-col items-center gap-1">
          {NAV_ICONS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`
                  w-10 h-10 flex items-center justify-center rounded-sm transition-all duration-200
                  ${isActive 
                    ? 'bg-primary text-cream' 
                    : 'text-primary/40 hover:text-primary hover:bg-primary/5'}
                `}
                title={NAV_ITEMS[language].find(link => link.id === item.id)?.label}
                aria-label={NAV_ITEMS[language].find(link => link.id === item.id)?.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              </button>
            );
          })}
        </nav>

        {/* Bottom Controls */}
        <div className="flex flex-col items-center gap-2">
          {/* AI Chat Button */}
          {onOpenAiChat && (
            <button
              onClick={onOpenAiChat}
              className="w-10 h-10 flex items-center justify-center text-primary/40 hover:text-primary hover:bg-primary/5 transition-colors group relative"
              title={language === 'zh' ? 'AI 助手' : 'AI Assistant'}
            >
              <Bot size={16} />
              {/* 小光点 */}
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-signal rounded-full" />
            </button>
          )}
          
          <button
            onClick={toggleLanguage}
            className="w-10 h-10 flex items-center justify-center text-primary/40 hover:text-primary transition-colors"
            title={language === 'zh' ? 'English' : '中文'}
          >
            <TranslateIcon size={16} />
          </button>
          {editorMode && onNewProject && (
            <button
              onClick={onNewProject}
              className="w-10 h-10 flex items-center justify-center text-primary/40 hover:text-primary hover:bg-primary/5 transition-colors"
              title={language === 'zh' ? '新建作品' : 'New Project'}
            >
              <Plus size={16} />
            </button>
          )}
        </div>
      </aside>

      <div className="original-mobile-style-bar">
        <button type="button" data-style-toggle onClick={onLogoClick} aria-label={language === 'zh' ? 'Young，切换到新风格' : 'Young, switch to handwritten style'}>YOUNG</button>
        <span>{language === 'zh' ? '点击 Young 切换风格' : 'Click Young to switch style'}</span>
      </div>

      {/* Mobile Tab Bar - 底部固定，类似 App */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-cream border-t border-primary/10 px-2 py-2 flex items-center justify-around">
        {NAV_ICONS.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 flex flex-col items-center gap-1 py-1 transition-colors ${
                isActive ? 'text-primary' : 'text-primary/40'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              <span className={`text-micro truncate ${isActive ? 'font-bold' : ''}`}>
                {NAV_ITEMS[language].find(link => link.id === item.id)?.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
