
import React, { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { HeroSection } from './components/HeroSection';
import { PortfolioSection } from './components/PortfolioSection';
import { ArticleSection } from './components/ArticleSection';
import { connectionPath } from './src/data/connection';
import { ExplorationSection } from './components/ExplorationSection';
import { AiChat } from './components/AiChat';
import { Mail, Github } from 'lucide-react';

import { CONTACT_DATA, CONTACT_LINKS } from './src/data/contact';
import { TAB_PATHS } from './src/data/navigation';
import { parsePortfolioLocation, portfolioListPath, projectPath } from './src/data/portfolioNavigation';
import { useVisualStyle } from './src/hooks/useVisualStyle';
import { HandwrittenSite } from './components/handwritten/HandwrittenSite';
import { PROJECTS } from './constants';

import { Language, Category } from './types';
import { MobileHeaderActions } from './components/layout/MobileHeaderActions';
import { MobilePageTitle, MobileStyleContext } from './components/layout/MobilePageTitle';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  // Saved category URLs resolve to one stable project address in either edition.
  useEffect(() => {
    const route = parsePortfolioLocation(location.pathname, location.state);
    if (route.legacy && PROJECTS.en.some(project => project.id === route.projectId)) {
      navigate(projectPath({ id: route.projectId! }), { replace: true, state: { portfolioFilter: route.filter } });
    }
  }, [location.pathname, location.state, navigate]);
  
  // 根据路由路径获取当前 tab
  const getTabFromPath = (pathname: string) => {
    if (pathname === '/home' || pathname === '/') return 'dashboard';
    if (pathname.startsWith('/portfolio')) return 'portfolio';
    if (pathname.startsWith('/articles') || pathname === '/explore' || pathname === connectionPath) return 'explore';
    if (pathname === '/contact') return 'contact';
    return 'dashboard';
  };
  
  const activeTab = getTabFromPath(location.pathname);
  
  const setActiveTab = (tab: string) => {
    navigate(TAB_PATHS[tab] || '/home');
  };
  
  const [language, setLanguage] = useState<Language>('en');
  
  const { visualStyle, toggleVisualStyle } = useVisualStyle();
  const [editorMode, setEditorMode] = useState(false);
  const shouldFocusLogo = useRef(false);
  const handleLogoClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.altKey) {
      setEditorMode(previous => !previous);
      return;
    }
    shouldFocusLogo.current = true;
    toggleVisualStyle();
  };

  useEffect(() => {
    if (shouldFocusLogo.current) {
      const toggles = [...document.querySelectorAll<HTMLButtonElement>('[data-style-toggle]')];
      toggles.find(button => button.getClientRects().length > 0)?.focus({ preventScroll: true });
      shouldFocusLogo.current = false;
    }
  }, [visualStyle]);

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  }, [language]);

  const [portfolioCategory, setPortfolioCategory] = useState<string>('All');
  const [triggerNewProject, setTriggerNewProject] = useState(false);
  const [initialProjectId, setInitialProjectId] = useState<string | null>(null);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  
  // 首次访问引导提示
  const [showGuide, setShowGuide] = useState(true);
  
  const dismissGuide = () => {
    setShowGuide(false);
  };

  // 引导提示 6 秒后自动消失
  useEffect(() => {
    if (!showGuide) return;
    const t = setTimeout(() => setShowGuide(false), 6000);
    return () => clearTimeout(t);
  }, [showGuide]);

  // 处理新建作品
  const handleNewProject = () => {
    setActiveTab('portfolio');
    setTriggerNewProject(true);
    // 重置触发器
    setTimeout(() => setTriggerNewProject(false), 100);
  };
  
  const [copySuccess, setCopySuccess] = useState(false);

  // 复制邮箱并显示反馈
  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_DATA[language].email);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      // 降级方案：使用传统方式复制
      const textArea = document.createElement('textarea');
      textArea.value = CONTACT_DATA[language].email;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const startViewTransition = (update: () => void) => {
    // 直接执行更新，避免View Transitions API导致的闪烁
    update();
  };

  // Route changes, including project journals under Explore, start at the page heading.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'zh' ? 'en' : 'zh');
  };

  const handleHeroNavigation = (category: Category) => {
    startViewTransition(() => {
      setPortfolioCategory(category);
      navigate(portfolioListPath(category));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const handleNavigateToPortfolio = () => {
    startViewTransition(() => {
      setPortfolioCategory('All');
      setActiveTab('portfolio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const content = CONTACT_DATA[language];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <HeroSection 
            onNavigate={handleNavigateToPortfolio} 
            onCategorySelect={handleHeroNavigation}
            onProjectSelect={(projectId) => {
              const project = PROJECTS[language].find(item => item.id === projectId);
              if (project) navigate(projectPath(project));
            }}
            language={language}
            onOpenAiChat={() => setIsAiChatOpen(true)}
            onToggleLanguage={toggleLanguage}
          />
        );
      case 'portfolio':
        return (
          <PortfolioSection 
            language={language} 
            externalFilter={portfolioCategory} 
            triggerNewProject={triggerNewProject}
            initialProjectId={initialProjectId}
            onProjectOpened={() => setInitialProjectId(null)}
            editorMode={editorMode}
            onOpenAiChat={() => setIsAiChatOpen(true)}
            onToggleLanguage={toggleLanguage}
          />
        );
      case 'explore':
        return location.pathname.startsWith('/articles') ? (
          <ArticleSection 
            language={language} 
            editorMode={editorMode}
            onOpenAiChat={() => setIsAiChatOpen(true)}
            onToggleLanguage={toggleLanguage}
          />
        ) : (
          <ExplorationSection
            language={language}
            onOpenAiChat={() => setIsAiChatOpen(true)}
            onToggleLanguage={toggleLanguage}
          />
        );
      case 'contact':
        return (
          <div className="min-h-[100dvh] md:h-[100dvh] w-full bg-cream flex flex-col overflow-hidden relative">
            {/* Grid Overlay - 国际主义网格背景 */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 left-[50%] w-px h-full bg-primary/5" />
              <div className="absolute top-0 left-[25%] w-px h-full bg-primary/5 hidden lg:block" />
              <div className="absolute top-0 left-[75%] w-px h-full bg-primary/5 hidden lg:block" />
            </div>

            {/* Top Bar */}
            <div className="flex border-b-2 border-primary relative z-10 flex-shrink-0">
              <div className="flex-1 pt-4 pb-3 md:pt-6 md:pb-4 px-4 md:px-6 flex items-center justify-between">
                <MobilePageTitle className="text-sm font-black text-primary tracking-tight uppercase">
                  {language === 'zh' ? '联系' : 'Contact'}
                </MobilePageTitle>
                {/* 移动端右侧图标 */}
                <div className="md:hidden flex items-center gap-1 -mr-2">
                  <MobileHeaderActions onOpenAiChat={() => setIsAiChatOpen(true)} onToggleLanguage={toggleLanguage} />
                </div>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col md:flex-row relative z-10 min-h-0">
              {/* Left Column - Main Title */}
              <div className="flex-1 flex flex-col justify-between px-4 md:px-6 py-4 md:py-8 min-h-0">
                
                {/* 移动端联系信息列表 - 国际主义风格名片 */}
                <div className="md:hidden space-y-0 border-2 border-primary bg-cream">
                  {/* Email */}
                  <div 
                    className={`flex items-center justify-between px-4 py-3 border-b border-primary/20 cursor-pointer transition-colors ${copySuccess ? 'bg-signal/10' : 'active:bg-primary/5'}`}
                    onClick={handleCopyEmail}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-micro text-primary/30 w-4">01</span>
                      <Mail size={16} className={copySuccess ? 'text-signal' : 'text-primary/50'} />
                      <div>
                        <p className={`text-xs font-bold ${copySuccess ? 'text-signal' : 'text-primary'}`}>{language === 'zh' ? '邮箱' : 'Email'}</p>
                        <p className="font-mono text-micro text-primary/40">{content.email}</p>
                      </div>
                    </div>
                    <span className={`font-mono text-micro ${copySuccess ? 'text-signal' : 'text-primary/30'}`}>
                      {copySuccess ? '✓' : '→'}
                    </span>
                  </div>
                  
                  {/* GitHub */}
                  <div 
                    className="flex items-center justify-between px-4 py-3 border-b border-primary/20 cursor-pointer active:bg-primary/5 transition-colors"
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'github')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-micro text-primary/30 w-4">02</span>
                      <Github size={16} className="text-primary/50" />
                      <div>
                        <p className="text-xs font-bold text-primary">GitHub</p>
                        <p className="font-mono text-micro text-primary/40">@Qitm2333</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30">↗</span>
                  </div>
                  
                  {/* 小红书 */}
                  <div 
                    className="flex items-center justify-between px-4 py-3 border-b border-primary/20 cursor-pointer active:bg-primary/5 transition-colors"
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'xiaohongshu')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-micro text-primary/30 w-4">03</span>
                      <svg className="w-4 h-4 text-primary/50" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6zm-2-8c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
                      </svg>
                      <div>
                        <p className="text-xs font-bold text-primary">{language === 'zh' ? '小红书' : 'RedNote'}</p>
                        <p className="font-mono text-micro text-primary/40">@off-key</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30">↗</span>
                  </div>
                  
                  {/* 网易云 */}
                  <div 
                    className="flex items-center justify-between px-4 py-3 cursor-pointer active:bg-primary/5 transition-colors"
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'music')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-micro text-primary/30 w-4">04</span>
                      <svg className="w-4 h-4 text-primary/50" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/>
                      </svg>
                      <div>
                        <p className="text-xs font-bold text-primary">{language === 'zh' ? '网易云音乐' : 'NetEase Music'}</p>
                        <p className="font-mono text-micro text-primary/40">@Qitm</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30">↗</span>
                  </div>
                </div>
                
                {/* 中间装饰区域 - 交互式蒙德里安网格（移动端） */}
                {(() => {
                  // 随机生成初始网格布局和颜色
                  const colors = ['#E63946', '#1E40AF', '#FFD700', '#FAF7F2'];
                  const getRandomColor = () => colors[Math.floor(Math.random() * colors.length)];
                  const randomize = (base: number) => base * (0.7 + Math.random() * 0.6);
                  
                  const initialCols = [1, 0.8, 1.5, 1].map(randomize);
                  const initialRows = [1.2, 1.8, 0.6, 1].map(randomize);
                  const initialColors = Array(10).fill(0).map(() => getRandomColor());
                  
                  return (
                    <div className="md:hidden flex-1 flex flex-col justify-center py-2 min-h-0">
                      <div 
                        className="mondrian-canvas border-2 border-primary bg-primary flex-1"
                        style={{
                          display: 'grid',
                          gap: '2px',
                          gridTemplateColumns: initialCols.map(n => n + 'fr').join(' '),
                          gridTemplateRows: initialRows.map(n => n + 'fr').join(' '),
                          transition: 'grid-template-columns 0.6s cubic-bezier(0.25, 0.8, 0.25, 1), grid-template-rows 0.6s cubic-bezier(0.25, 0.8, 0.25, 1)',
                        }}
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (!target.classList.contains('mondrian-block')) return;
                          
                          // 颜色变化
                          const currentBg = target.style.backgroundColor;
                          let newColor = colors[Math.floor(Math.random() * colors.length)];
                          while (newColor === currentBg) {
                            newColor = colors[Math.floor(Math.random() * colors.length)];
                          }
                          target.style.backgroundColor = newColor;
                          
                          // Grid 布局变化
                          const canvas = target.parentElement;
                          if (!canvas) return;
                          const baseColFr = [1, 0.8, 1.5, 1];
                          const baseRowFr = [1.2, 1.8, 0.6, 1];
                          const isExpand = Math.random() > 0.3;
                          const scaleFactor = isExpand ? (1.3 + Math.random() * 0.5) : (0.5 + Math.random() * 0.3);
                          
                          const newCols = baseColFr.map(fr => {
                            let newFr = fr * (0.9 + Math.random() * 0.2);
                            if (Math.random() > 0.5) newFr *= scaleFactor;
                            return Math.max(0.3, newFr);
                          });
                          const newRows = baseRowFr.map(fr => {
                            let newFr = fr * (0.9 + Math.random() * 0.2);
                            if (Math.random() > 0.5) newFr *= scaleFactor;
                            return Math.max(0.3, newFr);
                          });
                          
                          canvas.style.gridTemplateColumns = newCols.map(n => n + 'fr').join(' ');
                          canvas.style.gridTemplateRows = newRows.map(n => n + 'fr').join(' ');
                        }}
                      >
                        <div className="mondrian-block" style={{ gridColumn: '1/2', gridRow: '1/2', backgroundColor: initialColors[0], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '2/4', gridRow: '1/2', backgroundColor: initialColors[1], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '4/5', gridRow: '1/3', backgroundColor: initialColors[2], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '1/2', gridRow: '2/4', backgroundColor: initialColors[3], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '2/3', gridRow: '2/3', backgroundColor: initialColors[4], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '3/4', gridRow: '2/3', backgroundColor: initialColors[5], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '2/4', gridRow: '3/4', backgroundColor: initialColors[6], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '4/5', gridRow: '3/5', backgroundColor: initialColors[7], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '1/3', gridRow: '4/5', backgroundColor: initialColors[8], cursor: 'pointer' }} />
                        <div className="mondrian-block" style={{ gridColumn: '3/4', gridRow: '4/5', backgroundColor: initialColors[9], cursor: 'pointer' }} />
                      </div>
                    </div>
                  );
                })()}
                
                {/* Bottom - Main Title */}
                <div className="mt-auto">
                  <div className="flex items-end gap-4 mb-2 animate-fade-in" style={{ animationDelay: '0.2s' }}>
                    <div className="w-6 h-6 md:w-8 md:h-8 bg-accent" />
                    <span className="text-micro font-mono text-primary/40 uppercase tracking-widest">Get In Touch</span>
                  </div>
                  <h1 className="text-[18vw] md:text-[12vw] lg:text-[9vw] font-black text-primary leading-[0.85] tracking-tighter animate-fade-in" style={{ animationDelay: '0.3s' }}>
                    {language === 'zh' ? '联系' : 'CONTACT'}
                  </h1>
                  <div className="flex items-center gap-4 mt-2 md:mt-3">
                    <div className="flex-1 h-px bg-primary/20" />
                    <span className="text-micro font-mono text-primary/40">©2025</span>
                  </div>
                </div>
              </div>

              {/* Right Column - Contact List */}
              <div className="hidden md:flex flex-col w-1/2 lg:w-2/5 border-l-2 border-primary">
                {/* Contact Items */}
                <div className="flex-1 flex flex-col justify-center">
                  {/* 01 - Email */}
                  <div 
                    className={`group border-b border-primary/10 py-5 px-8 flex items-center justify-between cursor-pointer transition-all duration-300 animate-fade-in ${copySuccess ? 'bg-signal/10' : 'hover:bg-accent/5'}`}
                    style={{ animationDelay: '0.2s' }}
                    onClick={handleCopyEmail}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-micro text-primary/30">01</span>
                      <Mail size={18} className={`transition-colors ${copySuccess ? 'text-signal' : 'text-primary/40 group-hover:text-accent'}`} />
                      <div>
                        <h3 className={`font-bold transition-colors ${copySuccess ? 'text-signal' : 'text-primary group-hover:text-accent'}`}>{language === 'zh' ? '邮箱' : 'Email'}</h3>
                        <p className="font-mono text-xs text-primary/40">{content.email}</p>
                      </div>
                    </div>
                    <span className={`font-mono text-micro transition-colors ${copySuccess ? 'text-signal' : 'text-primary/30 group-hover:text-accent'}`}>
                      {copySuccess ? '✓' : (language === 'zh' ? '复制' : 'COPY')}
                    </span>
                  </div>

                  {/* 02 - 小红书 */}
                  <div 
                    className="group border-b border-primary/10 py-5 px-8 flex items-center justify-between cursor-pointer hover:bg-[#EC4048]/5 transition-all duration-300 animate-fade-in"
                    style={{ animationDelay: '0.3s' }}
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'xiaohongshu')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-micro text-primary/30">02</span>
                      <svg className="w-[18px] h-[18px] text-primary/40 group-hover:text-[#EC4048] transition-colors" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6zm-2-8c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
                      </svg>
                      <div>
                        <h3 className="font-bold text-primary group-hover:text-[#EC4048] transition-colors">{language === 'zh' ? '小红书' : 'RedNote'}</h3>
                        <p className="font-mono text-xs text-primary/40">@off-key</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30 group-hover:text-[#EC4048] transition-colors">→</span>
                  </div>

                  {/* 03 - GitHub */}
                  <div 
                    className="group border-b border-primary/10 py-5 px-8 flex items-center justify-between cursor-pointer hover:bg-accent/5 transition-all duration-300 animate-fade-in"
                    style={{ animationDelay: '0.4s' }}
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'github')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-micro text-primary/30">03</span>
                      <Github size={18} className="text-primary/40 group-hover:text-accent transition-colors" />
                      <div>
                        <h3 className="font-bold text-primary group-hover:text-accent transition-colors">GitHub</h3>
                        <p className="font-mono text-xs text-primary/40">@Qitm2333</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30 group-hover:text-accent transition-colors">→</span>
                  </div>

                  {/* 04 - 网易云音乐 */}
                  <div 
                    className="group border-b border-primary/10 py-5 px-8 flex items-center justify-between cursor-pointer hover:bg-[#C20C0C]/5 transition-all duration-300 animate-fade-in"
                    style={{ animationDelay: '0.5s' }}
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'music')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-micro text-primary/30">04</span>
                      <svg className="w-[18px] h-[18px] text-primary/40 group-hover:text-[#C20C0C] transition-colors" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/>
                      </svg>
                      <div>
                        <h3 className="font-bold text-primary group-hover:text-[#C20C0C] transition-colors">{language === 'zh' ? '网易云音乐' : 'NetEase Music'}</h3>
                        <p className="font-mono text-xs text-primary/40">@Qitm</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30 group-hover:text-[#C20C0C] transition-colors">→</span>
                  </div>

                  {/* 05 - LibLib */}
                  <div 
                    className="group py-5 px-8 flex items-center justify-between cursor-pointer hover:bg-accent/5 transition-all duration-300 animate-fade-in"
                    style={{ animationDelay: '0.6s' }}
                    onClick={() => window.open(CONTACT_LINKS.find(item => item.id === 'liblib')!.url, '_blank', 'noopener,noreferrer')}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-micro text-primary/30">05</span>
                      <svg className="w-[18px] h-[18px] text-primary/40 group-hover:text-accent transition-colors" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                      </svg>
                      <div>
                        <h3 className="font-bold text-primary group-hover:text-accent transition-colors">LibLib</h3>
                        <p className="font-mono text-xs text-primary/40">@QM_L</p>
                      </div>
                    </div>
                    <span className="font-mono text-micro text-primary/30 group-hover:text-accent transition-colors">→</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Section */}
            <div className="relative z-10 border-t-2 border-primary flex-shrink-0">
              {/* Info Row - 移动端隐藏 */}
              <div className="hidden md:flex justify-between items-center text-micro tracking-widest uppercase text-primary/40 px-6 py-2 md:py-3 border-b border-primary/10">
                <span className="font-mono">YOUNG—CONTACT</span>
                <span className="hidden md:block">{language === 'zh' ? '邮箱 / 社交 / 音乐' : 'EMAIL / SOCIAL / MUSIC'}</span>
                <span className="font-mono">©2025</span>
              </div>

              {/* Black CTA Bar */}
              <div 
                onClick={handleCopyEmail}
                className={`${copySuccess ? 'bg-signal' : 'bg-primary active:bg-signal md:hover:bg-accent'} text-cream px-6 pt-5 pb-9 md:py-6 flex justify-between items-center cursor-pointer transition-colors duration-300 group animate-fade-in`}
                style={{ animationDelay: '0.5s' }}
              >
                <div className="flex items-center gap-4">
                  <span className="text-micro font-mono text-cream/40 group-hover:text-cream/60">{copySuccess ? '✓' : '→'}</span>
                  <span className="text-base md:text-xl font-black uppercase tracking-wide">
                    {copySuccess 
                      ? (language === 'zh' ? '已复制到剪贴板' : 'Copied to Clipboard')
                      : (language === 'zh' ? '复制邮箱地址' : 'Copy Email Address')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-micro font-mono text-cream/40 hidden md:block">{content.email}</span>
                  <Mail size={20} className="group-hover:scale-110 transition-transform" />
                </div>
              </div>
              
              {/* 移动端底部导航栏占位 */}
              <div className="h-12 md:hidden bg-cream" />
            </div>
          </div>
        )
      default:
        return (
          <>
            <HeroSection 
              onNavigate={handleNavigateToPortfolio} 
              onCategorySelect={handleHeroNavigation}
              language={language}
              onOpenAiChat={() => setIsAiChatOpen(true)}
              onToggleLanguage={toggleLanguage}
            />
            <PortfolioSection 
              language={language} 
              externalFilter={portfolioCategory}
              onOpenAiChat={() => setIsAiChatOpen(true)}
              onToggleLanguage={toggleLanguage}
            />
          </>
        );
    }
  };

  const aiChat = (
    <AiChat
        isOpen={isAiChatOpen}
        visualStyle={visualStyle}
        onClose={() => setIsAiChatOpen(false)}
        language={language}
        onNavigateToPortfolio={() => {
          setPortfolioCategory('All');
          setActiveTab('portfolio');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToProject={(projectId) => {
          setPortfolioCategory('All');
          const project = PROJECTS[language].find(item => item.id === projectId);
          if (project) navigate(projectPath(project));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
  );

  if (visualStyle === 'handwritten') {
    return <MobileStyleContext.Provider value={{ language, onSwitch: handleLogoClick }}>
      <HandwrittenSite
        language={language}
        activeTab={activeTab}
        onLogoClick={handleLogoClick}
        onToggleLanguage={toggleLanguage}
        onOpenAiChat={() => setIsAiChatOpen(true)}
        editorMode={editorMode}
      />
      {aiChat}
    </MobileStyleContext.Provider>;
  }

  return (
    <MobileStyleContext.Provider value={{ language, onSwitch: handleLogoClick }}>
    <div className="min-h-full bg-cream text-primary font-sans selection:bg-primary selection:text-cream">
      
      {/* Dynamic Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(tab) => startViewTransition(() => setActiveTab(tab))} 
        language={language}
        toggleLanguage={toggleLanguage}
        onNewProject={handleNewProject}
        onOpenAiChat={() => setIsAiChatOpen(true)}
        editorMode={editorMode}
        onLogoClick={handleLogoClick}
      />

      {aiChat}

      {/* 固定背景层 - 防止Portal渲染时闪烁 */}
      {(activeTab === 'portfolio' || location.pathname.startsWith('/articles')) && (
        <>
          {/* 侧边栏背景 */}
          <div 
            className="hidden md:block fixed bg-cream border-r border-primary/10"
            style={{ top: 0, bottom: 0, left: 56, width: 176, zIndex: 30 }}
          />
          {/* 面包屑背景 */}
          <div 
            className="hidden md:block fixed top-0 right-0 bg-cream border-b border-primary/10"
            style={{ left: 232, height: 57, zIndex: 15 }}
          />
        </>
      )}

      {/* Main Content Area - Offset for narrow left sidebar on desktop */}
      <main className="w-full md:pl-14 vt-page relative">
         
         <div key={activeTab}>
           {renderContent()}
         </div>
      </main>

      {/* 首次访问引导：紧凑提示，指向侧栏底部的 AI / 中英按钮，6 秒后自动消失 */}
      {showGuide && (
        <button
          type="button"
          onClick={dismissGuide}
          className="hidden md:flex fixed z-[60] items-center animate-fade-in"
          style={{ left: 60, bottom: 80 }}
          aria-label={language === 'zh' ? '关闭提示' : 'Dismiss tip'}
        >
          <span className="w-0 h-0 border-y-[6px] border-y-transparent border-r-[6px] border-r-accent" />
          <span className="bg-accent text-cream text-micro font-bold tracking-widest uppercase px-3 py-1.5 whitespace-nowrap">
            {language === 'zh' ? 'AI 助手 / 中英切换' : 'AI Assistant / 中 EN'}
            <span className="ml-2 opacity-60">×</span>
          </span>
        </button>
      )}
    </div>
    </MobileStyleContext.Provider>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/portfolio/project/loose-connections" element={<Navigate to={connectionPath} replace />} />
        <Route path="/about" element={<Navigate to="/home" replace />} />
        <Route path="/*" element={<AppContent />} />
      </Routes>
    </HashRouter>
  );
}
