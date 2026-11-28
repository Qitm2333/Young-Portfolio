import React from 'react';
import { EDUCATION_DATA } from '../src/data/education';
import { Language } from '../types';
import { useEducation } from '../src/hooks/useEducation';
import { MobileHeaderActions } from './layout/MobileHeaderActions';



interface TimelineSectionProps {
  language: Language;
  onOpenAiChat?: () => void;
  onToggleLanguage?: () => void;
}

export const TimelineSection: React.FC<TimelineSectionProps> = ({ 
  language,
  onOpenAiChat,
  onToggleLanguage
}) => {
  const content = EDUCATION_DATA[language];
  
  const { verified, verifyInput, setVerifyInput, verifyError, decrypting, handleVerify, workExperiences, academicExperiences, education } = useEducation(language);

  return (
    <div className="w-full h-[100dvh] bg-cream flex flex-col overflow-hidden">
      
      {/* 顶部信息条 */}
      <div className="border-b-2 border-primary px-4 md:px-6 pt-4 pb-3 md:pt-6 md:pb-4 flex items-center justify-between flex-shrink-0">
        <span className="text-sm font-black text-primary uppercase tracking-tight">
          {language === 'zh' ? '经历' : 'Experience'}
        </span>
        {/* 移动端右侧图标 */}
        <div className="md:hidden flex items-center gap-1 -mr-2">
          <MobileHeaderActions onOpenAiChat={onOpenAiChat} onToggleLanguage={onToggleLanguage} />
        </div>
        <span className="hidden md:block text-micro font-mono text-primary/40 uppercase tracking-widest">
          {language === 'zh' ? '简历' : 'Resume'}
        </span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* 左侧固定区域 */}
        <div className="hidden lg:block w-1/3 border-r-2 border-primary overflow-hidden">
          <div className="p-8 h-full flex flex-col">
            {/* 大标题 */}
            <div className="flex-1 flex flex-col justify-center">
              <h1 
                className="text-6xl xl:text-7xl font-black text-primary leading-[0.9] tracking-tighter mb-6 animate-fade-in"
                style={{ animationDelay: '0.2s' }}
              >
                {content.title}
              </h1>
              <p 
                className="text-primary/50 text-base leading-relaxed mb-8 animate-fade-in"
                style={{ animationDelay: '0.3s' }}
              >
                {content.about}
              </p>
              
              {/* 状态标签 */}
              <div 
                className="inline-flex items-center gap-3 border-2 border-primary px-4 py-3 animate-fade-in"
                style={{ animationDelay: '0.4s' }}
              >
                <div className="w-2 h-2 bg-accent animate-pulse" />
                <span className="text-sm font-bold text-primary uppercase tracking-wide">
                  {content.openToWork}
                </span>
              </div>
            </div>

            {/* 底部信息 */}
            <div className="border-t border-primary/10 pt-4 mt-8">
              <div className="text-micro font-mono text-primary/30 uppercase tracking-widest">
                © 2025 YOUNG
              </div>
            </div>
          </div>
        </div>

        {/* 右侧内容区域 */}
        <div className="flex-1 flex flex-col overflow-auto">
          
          {/* 移动端标题 */}
          <div className="lg:hidden p-6 border-b-2 border-primary">
            <h1 className="text-4xl font-black text-primary leading-tight tracking-tighter mb-4 animate-fade-in">
              {content.title}
            </h1>
            <p className="text-primary/50 text-sm leading-relaxed mb-4 animate-fade-in" style={{ animationDelay: '0.1s' }}>
              {content.about}
            </p>
            <div className="inline-flex items-center gap-2 border border-primary px-3 py-2 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="w-2 h-2 bg-accent animate-pulse" />
              <span className="text-xs font-bold text-primary uppercase">{content.openToWork}</span>
            </div>
          </div>

          {/* 验证界面或内容区域 */}
          {!verified ? (
            <div className="flex-1 flex flex-col justify-center items-center px-8">
              <div className="w-full max-w-sm">
                <div className="mb-8 text-center">
                  <span className="text-micro font-mono text-primary/40 uppercase tracking-widest">Verification Required</span>
                  <h2 className="text-2xl font-black text-primary mt-2">{language === 'zh' ? '我叫什么？' : "What's my name?"}</h2>
                  <p className="text-sm text-primary/50 mt-2">{language === 'zh' ? '请输入正确答案以查看详细经历' : 'Enter the correct answer to view details'}</p>
                </div>
                
                <div className="space-y-4">
                  <input
                    type="text"
                    value={verifyInput}
                    onChange={(e) => setVerifyInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                    placeholder={language === 'zh' ? '输入答案...' : 'Enter answer...'}
                    className={`w-full px-4 py-3 border-2 ${verifyError ? 'border-accent bg-accent/5' : 'border-primary/20 focus:border-primary'} bg-transparent text-primary font-mono text-center text-lg outline-none transition-all`}
                  />
                  <button
                    onClick={handleVerify}
                    className="w-full bg-primary text-cream py-3 font-bold uppercase tracking-wider hover:bg-accent transition-colors cursor-pointer"
                  >
                    {language === 'zh' ? '验证' : 'Verify'}
                  </button>
                  {verifyError && (
                    <p className="text-accent text-sm text-center font-mono animate-pulse">
                      {language === 'zh' ? '答案不正确，请重试' : 'Incorrect answer, try again'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
          /* 内容区域 */
          <div className="flex-1 p-6 lg:p-8 pb-20 md:pb-8 space-y-10 flex flex-col justify-center">
            
            {/* EDUCATION */}
            <section className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xs font-black text-primary uppercase tracking-widest">{language === 'zh' ? '教育经历' : 'Education'}</h2>
                <div className="flex-1 h-px bg-primary/10" />
              </div>
              {education ? (
                <div className="flex items-start justify-between pl-4 border-l-2 border-primary/20">
                  <div>
                    <div className="text-lg font-bold text-primary mb-1">
                      {language === 'zh' ? education.school_zh : education.school_en}
                    </div>
                    <div className="text-sm text-accent font-medium">
                      {language === 'zh' ? education.major_zh : education.major_en}
                    </div>
                  </div>
                  <div className="text-sm font-mono text-primary/50 whitespace-nowrap ml-4">{education.period}</div>
                </div>
              ) : (
                <div className="text-primary/30 text-sm">加载中...</div>
              )}
            </section>

            {/* ALL MY WORK */}
            <section className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xs font-black text-primary uppercase tracking-widest">
                  {language === 'zh' ? '工作经历' : 'All My Work'}
                </h2>
                <div className="flex-1 h-px bg-primary/10" />
              </div>
              <div className="space-y-4">
                {workExperiences.map((exp, index) => (
                  <div key={index} className="flex items-start justify-between pl-4 border-l-2 border-primary/20 hover:border-accent transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-primary">{exp.company}</span>
                        <span className="text-xs font-mono text-primary/30">( {exp.type} )</span>
                      </div>
                      <div className="text-sm text-primary/50">{exp.role}</div>
                    </div>
                    <div className="text-sm font-mono text-primary/50 whitespace-nowrap ml-4">{exp.period}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* Academic & Workshop */}
            <section className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xs font-black text-primary uppercase tracking-widest">
                  {language === 'zh' ? '学术与工作坊' : 'Academic & Workshop'}
                </h2>
                <div className="flex-1 h-px bg-primary/10" />
              </div>
              <div className="space-y-4">
                {academicExperiences.map((exp, index) => (
                  <div key={index} className="flex items-start justify-between pl-4 border-l-2 border-primary/20 hover:border-accent transition-colors">
                    <div>
                      <div className="text-base font-bold text-primary">{exp.institution}</div>
                      <div className="text-sm text-primary/50">{exp.course}</div>
                    </div>
                    <div className="text-sm font-mono text-primary/50 whitespace-nowrap ml-4">{exp.period}</div>
                  </div>
                ))}
              </div>
            </section>



          </div>
          )}
        </div>
      </div>
    </div>
  );
};
