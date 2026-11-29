import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Send, Bot, User, Sparkles } from 'lucide-react';
import { Language } from '../types';
import { HandIcon } from './handwritten/HandDrawnArt';
import { HandDisplayText } from './handwritten/HandDisplayText';
import { CONTACT_DATA } from '../src/data/contact';
import { AI_FEATURED_PROJECT_IDS } from '../src/data/publicProfile';
import { PROJECTS } from '../constants';
import { ProfileWidget } from './widgets/ProfileWidget';
import { ProjectsWidget } from './widgets/ProjectsWidget';
import { ContactWidget } from './widgets/ContactWidget';
import { SkillsWidget } from './widgets/SkillsWidget';
import { ProjectDetailWidget } from './widgets/ProjectDetailWidget';
import { detectWidget, detectProjectDetail, shouldShowWidget, WidgetType } from './widgets/widgetDetector';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  widget?: WidgetType;
  projectId?: string; // 用于项目详情 widget
}

interface AiChatProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  visualStyle?: 'original' | 'handwritten';
  onNavigateToPortfolio?: () => void;
  onNavigateToProject?: (projectId: string) => void;
}

// The public endpoint never contains provider credentials.
const AI_CHAT_ENDPOINT = import.meta.env.VITE_AI_CHAT_ENDPOINT || `${import.meta.env.BASE_URL}api/chat`;

// 预设的快捷问题
const QUICK_QUESTIONS = {
  zh: [
    '你是谁？',
    '你擅长什么？',
    '有什么代表作品？',
    '怎么联系你？',
  ],
  en: [
    'Who are you?',
    'What are your skills?',
    'Featured projects?',
    'How to contact?',
  ],
};

// Only conversation history is sent by the browser; the server supplies public facts.
const callChatAPI = async (
  messages: { role: string; content: string }[],
  language: Language,
): Promise<string> => {
  const zh = language === 'zh';
  try {
    const response = await fetch(AI_CHAT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, language }),
      signal: AbortSignal.timeout(40_000),
    });
    if (response.status === 429) return zh ? '聊得有点快，稍等一分钟再试试。' : 'A little too fast. Please try again in a minute.';
    const json = response.headers.get('content-type')?.includes('application/json');
    if (response.status === 404 || response.status === 503 || (response.ok && !json)) {
      return zh
        ? `聊天服务暂未连接，可以直接写信给 Young：${CONTACT_DATA[language].email}`
        : `Chat is not connected yet. Reach Young at ${CONTACT_DATA[language].email}`;
    }
    if (!response.ok || !json) throw new Error('Chat is unavailable');
    const data = await response.json();
    if (typeof data.content !== 'string' || !data.content.trim()) throw new Error('Empty response');
    return data.content;
  } catch {
    return zh ? '暂时没有连上，稍后再试试，也可以从联系页找到 Young。' : 'Unable to connect. Please try again later or visit Contact.';
  }
};

export const AiChat: React.FC<AiChatProps> = ({ 
  isOpen, 
  onClose, 
  language,
  visualStyle = 'original',
  onNavigateToPortfolio,
  onNavigateToProject,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const isHandwritten = visualStyle === 'handwritten';

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Keep focus and scrolling inside the dialog; follow the mobile keyboard viewport.
  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      (window.innerWidth < 768 ? dialogRef.current : inputRef.current)?.focus();
    }, 100);
    const updateViewport = () => {
      const viewport = window.visualViewport;
      overlayRef.current?.style.setProperty('--ai-viewport-height', `${viewport?.height ?? window.innerHeight}px`);
      overlayRef.current?.style.setProperty('--ai-viewport-top', `${viewport?.offsetTop ?? 0}px`);
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
      if (event.key !== 'Tab') return;
      const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]'
      ) ?? []).filter(element => element.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [isOpen, onClose]);

  // 发送消息
  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const projects = PROJECTS[language];

    // 检测是否询问特定项目
    const projectId = detectProjectDetail(content, projects);
    
    // 检测是否应该显示通用 widget
    const detectedWidget = detectWidget(content, language);
    const recentWidgets = messages.map(m => m.widget || null);
    const widgetToShow = shouldShowWidget(detectedWidget, recentWidgets) ? detectedWidget : null;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      // 构建对话历史（只保留最近10条消息以节省 token）
      const chatHistory = newMessages.slice(-10).map(m => ({
        role: m.role,
        content: m.content,
      }));
      
      const response = await callChatAPI(chatHistory, language);
      const assistantMessage: Message = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: response,
        timestamp: new Date(),
        widget: projectId ? null : (widgetToShow || undefined),
        projectId: projectId || undefined,
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('AI response error:', error);
    } finally {
      setIsLoading(false);
      // 发送完成后重新聚焦输入框（仅桌面端）
      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        setTimeout(() => inputRef.current?.focus(), 100);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  // 复制邮箱
  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_DATA[language].email);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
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

  // 渲染 Widget
  const renderWidget = (widgetType: WidgetType, projectId?: string) => {
    const projects = PROJECTS[language];

    // 如果有 projectId，显示项目详情
    if (projectId) {
      const project = projects.find(p => p.id === projectId);
      if (project) {
        return (
          <ProjectDetailWidget
            language={language}
            project={project}
            onViewProject={() => {
              onNavigateToProject?.(projectId);
              onClose();
            }}
          />
        );
      }
    }

    // 否则显示通用 widget
    if (!widgetType) return null;

    const featuredProjects = AI_FEATURED_PROJECT_IDS.flatMap(id => projects.filter(project => project.id === id));

    switch (widgetType) {
      case 'profile':
        return <ProfileWidget language={language} onCopyEmail={handleCopyEmail} />;
      case 'projects':
        return (
          <ProjectsWidget 
            language={language} 
            projects={featuredProjects}
            onProjectClick={(id) => {
              onNavigateToProject?.(id);
              onClose();
            }}
            onViewAll={() => {
              onNavigateToPortfolio?.();
              onClose();
            }}
          />
        );
      case 'contact':
        return <ContactWidget language={language} onCopyEmail={handleCopyEmail} />;
      case 'skills':
        return <SkillsWidget language={language} />;
      default:
        return null;
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div ref={overlayRef} className="ai-chat-overlay fixed inset-0 z-[100] flex items-center justify-center">
      {/* 背景遮罩 */}
      <div 
        className="ai-chat-backdrop absolute inset-0 bg-black/60"
        aria-hidden="true"
        onClick={onClose}
      />
      
      {/* 聊天窗口 */}
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="ai-chat-title" tabIndex={-1} className="ai-chat-dialog relative w-full max-w-lg mx-4 bg-cream border-2 border-primary shadow-2xl animate-fade-in flex flex-col"
           style={{ maxHeight: 'calc(var(--ai-viewport-height, 100dvh) - 32px)', height: '600px' }}>
        
        {/* 头部 */}
        <div className="ai-chat-header flex items-center justify-between px-5 py-4 border-b-2 border-primary">
          <div className="flex items-center gap-3">
            <div className="ai-chat-avatar ai-chat-header-avatar w-10 h-10 bg-primary flex items-center justify-center">
              {isHandwritten ? <HandIcon name="chat" /> : <Bot size={20} className="text-cream" />}
            </div>
            <div>
              <h3 id="ai-chat-title" className="ai-chat-title font-black text-primary text-sm uppercase tracking-wide">
                {isHandwritten ? 'Ask AI' : (language === 'zh' ? 'AI 助手' : 'AI Assistant')}
              </h3>
              <p className="ai-chat-credit text-micro text-primary/50 font-mono">
                {language === 'zh' ? '由 DeepSeek 驱动' : 'Powered by DeepSeek'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={language === 'zh' ? '关闭对话' : 'Close chat'}
            className="ai-chat-close w-8 h-8 flex items-center justify-center text-primary/40 hover:text-primary hover:bg-primary/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 消息区域 */}
        <div className="ai-chat-messages flex-1 min-h-0 overflow-y-auto p-4 space-y-4 scrollbar-thin" role="log" aria-live="polite" aria-relevant="additions text">
          {/* 欢迎消息 */}
          {messages.length === 0 && (
            <div className="ai-chat-welcome text-center py-8">
              <div className="ai-chat-welcome-doodle w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                {isHandwritten ? <HandIcon name="chat" /> : <Sparkles size={28} className="text-primary/60" />}
              </div>
              <h4 className="ai-chat-greeting font-bold text-primary mb-2">
                {isHandwritten ? <HandDisplayText text={language === 'zh' ? '随便聊聊？' : 'What are you curious about?'} /> : (language === 'zh' ? '你好！有什么想问的？' : 'Hi! What would you like to know?')}
              </h4>
              <p className="ai-chat-intro text-xs text-primary/50 mb-6">
                {language === 'zh' 
                  ? '我可以回答关于 Young 的作品、技能和经历的问题'
                  : "I can answer questions about Young's work, skills, and experience"}
              </p>
              
              {/* 快捷问题 */}
              <div className="ai-chat-questions flex flex-wrap gap-2 justify-center">
                {QUICK_QUESTIONS[language].map((q, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(q)}
                    className="ai-chat-question px-3 py-1.5 text-xs border border-primary/20 text-primary/70 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 消息列表 */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`ai-chat-message flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              {/* 头像 */}
              <div className={`ai-chat-avatar w-8 h-8 flex-shrink-0 flex items-center justify-center ${
                msg.role === 'user' 
                  ? 'bg-accent'
                  : 'bg-primary'
              }`}>
                {msg.role === 'user' 
                  ? (isHandwritten ? <HandIcon name="person" /> : <User size={14} className="text-cream" />)
                  : (isHandwritten ? <HandIcon name="chat" /> : <Bot size={14} className="text-cream" />)
                }
              </div>
              
              {/* 消息内容 */}
              <div className={`ai-chat-message-content min-w-0 max-w-[75%] ${msg.role === 'user' ? 'text-right' : ''}`}>
                <div className={`ai-chat-bubble ${msg.role === 'user' ? 'ai-chat-bubble-user' : 'ai-chat-bubble-assistant'} inline-block px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-accent text-cream'
                    : 'bg-primary/10 text-primary'
                }`}>
                  {msg.content}
                </div>
                
                {/* Widget - 只在 AI 回复时显示 */}
                {msg.role === 'assistant' && (msg.widget || msg.projectId) && (
                  <div className="ai-chat-widget mt-2">
                    {renderWidget(msg.widget || null, msg.projectId)}
                  </div>
                )}
                
                <div className="ai-chat-timestamp text-micro text-primary/30 mt-1 font-mono">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}

          {/* 加载状态 */}
          {isLoading && (
            <div className="ai-chat-loading flex gap-3" role="status" aria-label={language === 'zh' ? '正在思考' : 'Thinking'}>
              <div className="ai-chat-avatar w-8 h-8 bg-primary flex items-center justify-center">
                {isHandwritten ? <HandIcon name="chat" /> : <Bot size={14} className="text-cream" />}
              </div>
              <div className="ai-chat-loading-dots bg-primary/10 px-4 py-3 flex items-center gap-1">
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* 输入区域 */}
        <form onSubmit={handleSubmit} className="ai-chat-composer shrink-0 border-t-2 border-primary p-4">
          <div className="ai-chat-input-row flex gap-2">
            <input
              ref={inputRef}
              type="text"
              aria-label={language === 'zh' ? '你的问题' : 'Your question'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={language === 'zh' ? '输入你的问题...' : 'Type your question...'}
              className="ai-chat-input min-w-0 flex-1 px-4 py-3 bg-primary/5 border-2 border-transparent focus:border-primary text-sm text-primary placeholder:text-primary/40 outline-none transition-colors"
            />
            <button
              type="submit"
              aria-label={language === 'zh' ? '发送消息' : 'Send message'}
              disabled={!input.trim() || isLoading}
              className="ai-chat-send shrink-0 w-12 h-12 bg-primary text-cream flex items-center justify-center hover:bg-accent disabled:opacity-40 disabled:hover:bg-primary transition-colors"
            >
              {isHandwritten ? <HandIcon name="arrow" /> : <Send size={18} />}
            </button>
          </div>
          <p className="ai-chat-note text-micro text-primary/30 mt-2 text-center font-mono">
            {language === 'zh' ? 'AI 回复仅供参考' : 'AI responses are for reference only'}
          </p>
        </form>
      </div>
    </div>,
    document.body
  );
};
