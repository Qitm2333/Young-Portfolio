import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { CATEGORY_LABELS, PROJECTS } from '../../constants';
import { Category, Language, Project, VideoSection } from '../../types';
import { NAV_ITEMS, TAB_PATHS } from '../../src/data/navigation';
import { HOME_DATA } from '../../src/data/home';
import { CONTACT_DATA, CONTACT_LINKS } from '../../src/data/contact';
import { EDUCATION_DATA } from '../../src/data/education';
import { PORTFOLIO_PAGE_DATA } from '../../src/data/portfolioPage';
import { FILTER_ITEMS, URL_TO_CATEGORY, projectPath } from '../../src/data/portfolioNavigation';
import { PRACTICE_ITEMS } from '../../src/data/practice';
import { getArticles, getCategories } from '../../src/utils/articleLoader';
import { toJsDelivr } from '../../src/utils/cdn';
import { useEducation } from '../../src/hooks/useEducation';
import '../../src/styles/handwritten.css';

interface Props {
  language: Language;
  activeTab: string;
  onLogoClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleLanguage: () => void;
  onOpenAiChat: () => void;
  editorMode: boolean;
}

function Media({ media, title }: { media: Partial<VideoSection>; title: string }) {
  if (media.videoUrl) return <video className="hand-video" src={toJsDelivr(media.videoUrl)} controls preload="none" />;
  const source = media.youtubeId ? `https://www.youtube.com/embed/${media.youtubeId}`
    : media.bilibiliId ? `https://player.bilibili.com/player.html?bvid=${media.bilibiliId}&page=1&danmaku=0&autoplay=0` : null;
  return source ? <iframe className="hand-video" title={title} src={source} loading="lazy" allowFullScreen /> : null;
}

function Picture({ src, alt = '', onOpen }: { src: string; alt?: string; onOpen?: () => void }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const picture = failed
    ? <span className="hand-image-error">{alt || 'Image'} · <span aria-hidden="true">↗</span></span>
    : <img src={toJsDelivr(src)} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
  return onOpen ? <button type="button" className="hand-picture" onClick={onOpen} aria-label={alt || 'View image'}>{picture}</button>
    : <div className="hand-picture">{picture}</div>;
}

function ProjectDetail({ project, language }: { project: Project; language: Language }) {
  const [largeImage, setLargeImage] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const zh = language === 'zh';
  useEffect(() => {
    if (largeImage) dialog.current?.showModal();
  }, [largeImage]);
  const closeImage = () => { dialog.current?.close(); setLargeImage(null); };
  return <>
    <Link className="hand-back" to="/portfolio">← {PORTFOLIO_PAGE_DATA[language].title}</Link>
    <header className="hand-page-heading">
      <p className="hand-eyebrow">{CATEGORY_LABELS[language][project.category]}</p>
      <h1>{project.title}</h1>
      {project.subtitle && <p className="hand-subtitle">{project.subtitle}</p>}
    </header>
    {project.image && <Picture src={project.image} alt={project.title} onOpen={() => setLargeImage(project.image)} />}
    <p className="hand-description">{project.description}</p>
    <dl className="hand-project-meta">
      {project.role && <div><dt>{zh ? '参与' : 'Role'}</dt><dd>{project.role}</dd></div>}
      {project.date && <div><dt>{zh ? '时间' : 'Date'}</dt><dd>{project.date}</dd></div>}
      {!!project.tags?.length && <div><dt>{zh ? '标签' : 'Tags'}</dt><dd>{project.tags.join(' / ')}</dd></div>}
    </dl>
    {!!project.awards?.length && <ul className="hand-awards">{project.awards.map(award => <li key={award}>{award}</li>)}</ul>}
    <div className="hand-external-links">
      {[
        [project.websiteUrl, zh ? '访问项目' : 'Visit website'], [project.githubUrl, 'GitHub'],
        [project.figmaUrl, 'Figma'], [project.videoLinkUrl, zh ? '观看视频' : 'Watch video'],
        [project.externalLink, zh ? '更多' : 'More'],
      ].filter(([url]) => url).map(([url, label]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label} ↗</a>)}
      {project.articleCategory && <Link to={`/articles/${project.articleCategory.toLowerCase()}`}>{zh ? '开发日志' : 'Development journal'} ↗</Link>}
    </div>
    {project.concept && <section className="hand-section"><h2>{zh ? '设计理念' : 'Concept'}</h2><p>{project.concept}</p></section>}
    {(project.videoUrl || project.youtubeId || project.bilibiliId) && <section className="hand-section"><h2>{zh ? '作品视频' : 'Video'}</h2><Media media={project} title={project.title} /></section>}
    {project.sections?.map((section, index) => <section className="hand-section" key={`${project.id}-${index}`}>
      {!section.hideTitle && <h2>{section.title}</h2>}
      {section.type === 'text' && <p>{section.content}</p>}
      {section.type === 'gallery' && <div className={`hand-gallery ${section.layout === 'full' ? 'hand-gallery-full' : ''}`}>
        {section.images.map((src, imageIndex) => <Picture key={`${src}-${imageIndex}`} src={src} alt={`${section.title} ${imageIndex + 1}`} onOpen={() => setLargeImage(src)} />)}
      </div>}
      {section.type === 'video' && <Media media={section} title={section.title} />}
    </section>)}
    {!!project.gallery?.length && <section className="hand-section"><h2>{zh ? '作品图库' : 'Gallery'}</h2><div className="hand-gallery">
      {project.gallery.map((src, index) => <Picture key={`${src}-${index}`} src={src} alt={`${project.title} ${index + 1}`} onOpen={() => setLargeImage(src)} />)}
    </div></section>}
    {project.notes && <p className="hand-notes">{project.notes}</p>}
    <Link className="hand-back hand-bottom-back" to="/portfolio">← {zh ? '回到作品' : 'Back to work'}</Link>
    <dialog ref={dialog} className="hand-image-dialog" onClose={() => setLargeImage(null)} onClick={event => { if (event.target === event.currentTarget) closeImage(); }} aria-label={zh ? '图片预览' : 'Image preview'}>
      <button type="button" onClick={closeImage}>{zh ? '关闭' : 'Close'} ×</button>
      {largeImage && <img src={toJsDelivr(largeImage)} alt={project.title} referrerPolicy="no-referrer" />}
    </dialog>
  </>;
}

function Work({ language }: { language: Language }) {
  const { pathname } = useLocation();
  const [, categorySlug, projectId] = pathname.split('/').filter(Boolean);
  const category = URL_TO_CATEGORY[categorySlug] || 'All';
  const projects = PROJECTS[language];
  const selected = projects.find(project => project.id === projectId);
  if (selected) return <ProjectDetail key={selected.id} project={selected} language={language} />;
  if (projectId) return <><h1>{language === 'zh' ? '没有找到这个作品' : 'Project not found'}</h1><Link to="/portfolio">← {PORTFOLIO_PAGE_DATA[language].title}</Link></>;
  return <>
    <header className="hand-page-heading"><h1>{PORTFOLIO_PAGE_DATA[language].title}</h1><p>{PORTFOLIO_PAGE_DATA[language].description}</p></header>
    <nav className="hand-filters" aria-label={language === 'zh' ? '作品分类' : 'Work categories'}>
      {[...FILTER_ITEMS, { id: Category.PRACTICE, labelZh: '日常练习', labelEn: 'Practice', urlPath: 'practice' }].map(item =>
        <Link key={item.id} to={item.id === 'All' ? '/portfolio' : `/portfolio/${item.urlPath}`} aria-current={category === item.id ? 'page' : undefined}>{language === 'zh' ? item.labelZh : item.labelEn}</Link>)}
    </nav>
    {category === Category.PRACTICE ? <div className="hand-practice">
      {PRACTICE_ITEMS.map(item => item.type === 'video'
        ? <video key={item.id} src={toJsDelivr(item.url)} controls preload="none" />
        : <Picture key={item.id} src={item.url} />)}
    </div> : <div className="hand-work-list">{projects.filter(project => category === 'All' || project.category === category).map(project =>
      <Link key={project.id} to={projectPath(project)} className="hand-work-item">
        <h2>{project.title}<span aria-hidden="true">↗</span></h2>
        <p>{project.subtitle || project.description}</p>
        <span className="hand-item-category">{CATEGORY_LABELS[language][project.category]}</span>
      </Link>)}
    </div>}
  </>;
}

function Articles({ language }: { language: Language }) {
  const { pathname } = useLocation();
  const [, rawCategory, articleId] = pathname.split('/').filter(Boolean);
  const category = rawCategory?.toLowerCase();
  const articles = getArticles();
  const categories = getCategories();
  const selected = articles.find(article => article.category === category && article.id === articleId);
  const label = NAV_ITEMS[language].find(item => item.id === 'articles')!.label;
  if (selected) return <>
    <Link className="hand-back" to={`/articles/${selected.category}`}>← {label}</Link>
    <header className="hand-page-heading"><p className="hand-eyebrow">{selected.date} · {categories.find(item => item.id === category)?.label}</p><h1>{selected.title}</h1></header>
    <div className="hand-markdown"><ReactMarkdown>{selected.content}</ReactMarkdown></div>
  </>;
  return <>
    <header className="hand-page-heading"><h1>{label}</h1></header>
    <nav className="hand-filters" aria-label={language === 'zh' ? '文章分类' : 'Article categories'}>
      <Link to="/articles" aria-current={!category ? 'page' : undefined}>{language === 'zh' ? '全部' : 'All'}</Link>
      {categories.map(item => <Link key={item.id} to={`/articles/${item.id}`} aria-current={category === item.id ? 'page' : undefined}>{item.label}</Link>)}
    </nav>
    <div className="hand-article-list">{articles.filter(article => !category || article.category === category).slice().reverse().map(article => <Link className="hand-article-item" key={`${article.category}-${article.id}`} to={`/articles/${article.category}/${article.id}`}>
      <time dateTime={article.date}>{article.date}</time><h2>{article.title}</h2><p>{categories.find(item => item.id === article.category)?.label}</p>
    </Link>)}</div>
  </>;
}

function About({ language }: { language: Language }) {
  const content = EDUCATION_DATA[language];
  const { verified, verifyInput, setVerifyInput, verifyError, decrypting, handleVerify, education, workExperiences, academicExperiences } = useEducation(language);
  const zh = language === 'zh';
  return <>
    <header className="hand-page-heading"><h1>{content.title}</h1><p>{content.about}</p></header>
    {!verified ? <form className="hand-verification" onSubmit={event => { event.preventDefault(); handleVerify(); }}>
      <h2>{zh ? '我叫什么？' : "What's my name?"}</h2><p>{zh ? '请输入正确答案以查看详细经历' : 'Enter the correct answer to view details'}</p>
      <label htmlFor="hand-name">{zh ? '你的答案' : 'Your answer'}</label>
      <div><input id="hand-name" value={verifyInput} onChange={event => setVerifyInput(event.target.value)} autoComplete="off" aria-invalid={verifyError} aria-describedby={verifyError ? 'hand-verify-error' : undefined} /><button type="submit">{zh ? '验证' : 'Verify'} →</button></div>
      {verifyError && <p id="hand-verify-error" role="alert">{zh ? '答案不正确，请重试' : 'Incorrect answer, try again'}</p>}
    </form> : decrypting ? <p role="status">{zh ? '加载中…' : 'Loading…'}</p> : <>
      {verifyError && <p role="alert">{zh ? '加载失败，请刷新重试' : 'Unable to load. Please refresh.'}</p>}
      {education && <section className="hand-section"><h2>{zh ? '教育经历' : 'Education'}</h2><div className="hand-experience"><time>{education.period}</time><h3>{zh ? education.school_zh : education.school_en}</h3><p>{zh ? education.major_zh : education.major_en}</p></div></section>}
      <section className="hand-section"><h2>{zh ? '工作经历' : 'All My Work'}</h2>{workExperiences.map((item, index) => <div className="hand-experience" key={index}><time>{item.period}</time><h3>{item.company}</h3><p>{item.role} · {item.type}</p></div>)}</section>
      <section className="hand-section"><h2>{zh ? '学术与工作坊' : 'Academic & Workshop'}</h2>{academicExperiences.map((item, index) => <div className="hand-experience" key={index}><time>{item.period}</time><h3>{item.institution}</h3><p>{item.course}</p></div>)}</section>
    </>}
  </>;
}

function Contact({ language }: { language: Language }) {
  const content = CONTACT_DATA[language];
  return <div className="hand-contact">
    <header className="hand-page-heading"><h1>{content.contactLabel}</h1><p>{content.intro}</p></header>
    <a className="hand-email" href={`mailto:${content.email}`}>{content.email}</a>
    <div className="hand-socials">{CONTACT_LINKS.map(item => <a key={item.id} href={item.url} target="_blank" rel="noreferrer"><span>{language === 'zh' ? item.labelZh : item.labelEn}</span><span>{item.handle} ↗</span></a>)}</div>
  </div>;
}

function Home({ language }: { language: Language }) {
  const content = HOME_DATA[language];
  return <div className="hand-home">
    <header className="hand-page-heading"><h1>{CONTACT_DATA[language].hello}</h1></header>
    <div className="hand-home-intro">{content.intro.split('|').map((line, index) => <p key={index}>{line.trim()}</p>)}</div>
    <div className="hand-interests">{content.heroItems.map(item => item.category ? <Link key={item.text} to={`/portfolio/${FILTER_ITEMS.find(filter => filter.id === item.category)?.urlPath || 'all'}`}><span>{item.text}</span><small>{item.annotation}</small></Link> : <p key={item.text}><span>{item.text}</span><small>{item.annotation}</small></p>)}</div>
    <Link className="hand-home-work" to="/portfolio">{content.selectedWorks} →</Link>
  </div>;
}

export function HandwrittenSite({ language, activeTab, onLogoClick, onToggleLanguage, onOpenAiChat, editorMode }: Props) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <div className="hand-site" lang={language === 'zh' ? 'zh-CN' : 'en'}>
    <div className="hand-shell">
      <aside className="hand-sidebar">
        <button className="hand-wordmark" type="button" data-style-toggle onClick={onLogoClick} title={language === 'zh' ? '点击切换原风格；Option / Alt + 点击编辑' : 'Switch to original style; Alt + click to edit'} aria-label={language === 'zh' ? 'Young，切换到原风格' : 'Young, switch to original style'}>Young</button>
        <nav className="hand-nav" aria-label={language === 'zh' ? '主导航' : 'Main navigation'}>{NAV_ITEMS[language].map(item => <Link key={item.id} to={TAB_PATHS[item.id]} aria-current={activeTab === item.id ? 'page' : undefined}>{item.label}</Link>)}</nav>
        <div className="hand-controls"><button type="button" onClick={onToggleLanguage} aria-label={language === 'zh' ? 'Switch to English' : '切换为中文'}>{language === 'zh' ? 'EN / 中' : '中 / EN'}</button><button type="button" onClick={onOpenAiChat}>{language === 'zh' ? '聊聊' : 'Ask AI'} ↗</button>{editorMode && <span>{language === 'zh' ? '编辑已开启' : 'Editor enabled'}</span>}</div>
      </aside>
      <main className={`hand-content hand-page-${activeTab}`} id="hand-main" key={activeTab}>
        {activeTab === 'portfolio' ? <Work language={language} /> : activeTab === 'articles' ? <Articles language={language} /> : activeTab === 'about' ? <About language={language} /> : activeTab === 'contact' ? <Contact language={language} /> : <Home language={language} />}
      </main>
      <footer className="hand-footer"><span>© {new Date().getFullYear()} Young</span><p>JaaamForHeytea · <a href="https://www.heytea.com/brand" target="_blank" rel="noreferrer">HEYTEA</a> / 寒蝉手拙体 · <a href="https://github.com/Warren2060/ChillShouZhuo" target="_blank" rel="noreferrer">寒蝉字型</a><br />{language === 'zh' ? '本地设计实验' : 'Local design study'}</p></footer>
    </div>
  </div>;
}
