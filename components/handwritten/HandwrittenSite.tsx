import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { PROJECTS } from '../../constants';
import { Category, Language, Project, VideoSection } from '../../types';
import { NAV_ITEMS, TAB_PATHS } from '../../src/data/navigation';
import { HANDWRITTEN_HOME_DATA, type HomeStoryPart } from '../../src/data/handwrittenHome';
import { createCharacterCast, type HandCharacterCast } from '../../src/data/handwrittenCharacters';
import { CONTACT_DATA, CONTACT_LINKS } from '../../src/data/contact';
import { EDUCATION_DATA } from '../../src/data/education';
import { PORTFOLIO_PAGE_DATA } from '../../src/data/portfolioPage';
import { FILTER_ITEMS, PRACTICE_FILTER, parsePortfolioLocation, portfolioListPath, projectPath } from '../../src/data/portfolioNavigation';
import { matchesProjectFilter, projectTagLabels } from '../../src/data/projectTags';
import { PRACTICE_ITEMS } from '../../src/data/practice';
import { getArticles, getCategories } from '../../src/utils/articleLoader';
import { toJsDelivr } from '../../src/utils/cdn';
import { useEducation } from '../../src/hooks/useEducation';
import { HandIcon, NAV_ICONS } from './HandDrawnArt';
import { WorkDoodle } from './HandProjectDoodle';
import { HandDrawnMotion } from './HandDrawnMotion';
import { ProjectEmbed } from '../project-content/ProjectEmbed';
import { ProjectSection } from '../project-content/ProjectSection';
import { HANDWRITTEN_VARIABLES } from '../../src/data/handwrittenDesign';
import { HandDrawnPanorama } from './HandDrawnPanorama';
import { HomeStoryWidgets } from './HomeStoryWidgets';
import '../../src/styles/handwritten.css';

interface Props {
  language: Language;
  activeTab: string;
  onLogoClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleLanguage: () => void;
  onOpenAiChat: () => void;
  editorMode: boolean;
}

function PageHeading({ title, icon }: { title: string; icon: React.ComponentProps<typeof HandDrawnMotion>['name'] }) {
  return <header className="hand-page-heading hand-heading-with-doodle">
    <h1>{title}</h1><HandDrawnMotion name={icon} className="hand-heading-doodle" />
  </header>;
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
  const location = useLocation();
  const { filter } = parsePortfolioLocation(location.pathname, location.state);
  const backPath = portfolioListPath(filter);
  const [largeImage, setLargeImage] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const zh = language === 'zh';
  useEffect(() => {
    if (largeImage) dialog.current?.showModal();
  }, [largeImage]);
  const closeImage = () => { dialog.current?.close(); setLargeImage(null); };
  return <>
    <Link className="hand-back" to={backPath}>← {PORTFOLIO_PAGE_DATA[language].title}</Link>
    <header className="hand-page-heading">
      <p className="hand-eyebrow">{projectTagLabels(project, language, 'direction').join(' / ')}</p>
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
      ].filter(([url]) => url).map(([url, label]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}<HandIcon name="arrow" /></a>)}
      {project.articleCategory && <Link to={`/articles/${project.articleCategory.toLowerCase()}`}>{zh ? '开发日志' : 'Development journal'}<HandIcon name="arrow" /></Link>}
    </div>
    {project.concept && <section className="hand-section"><h2>{zh ? '设计理念' : 'Concept'}</h2><p>{project.concept}</p></section>}
    {(project.videoUrl || project.youtubeId || project.bilibiliId) && <section className="hand-section"><h2>{zh ? '作品视频' : 'Video'}</h2><Media media={project} title={project.title} /></section>}
    <div className="project-sections project-sections--handwritten">
    {project.sections?.map((section, index) => <ProjectSection section={section} key={`${project.id}-${index}`}>
      {section.type === 'text' && <p className="project-content-copy">{section.content}</p>}
      {section.type === 'gallery' && <div className={`hand-gallery hand-gallery-${section.layout || 'grid-4'}`}>
        {section.images.map((src, imageIndex) => <Picture key={`${src}-${imageIndex}`} src={src} alt={`${section.title} ${imageIndex + 1}`} onOpen={() => setLargeImage(src)} />)}
      </div>}
      {section.type === 'video' && <Media media={section} title={section.title} />}
      {section.type === 'embed' && <ProjectEmbed section={section} language={language} />}
    </ProjectSection>)}
    </div>
    {!!project.gallery?.length && <section className="hand-section"><h2>{zh ? '作品图库' : 'Gallery'}</h2><div className="hand-gallery">
      {project.gallery.map((src, index) => <Picture key={`${src}-${index}`} src={src} alt={`${project.title} ${index + 1}`} onOpen={() => setLargeImage(src)} />)}
    </div></section>}
    {project.notes && <p className="hand-notes">{project.notes}</p>}
    <Link className="hand-back hand-bottom-back" to={backPath}>← {zh ? '回到作品' : 'Back to work'}</Link>
    <dialog ref={dialog} className="hand-image-dialog" onClose={() => setLargeImage(null)} onClick={event => { if (event.target === event.currentTarget) closeImage(); }} aria-label={zh ? '图片预览' : 'Image preview'}>
      <button type="button" onClick={closeImage}>{zh ? '关闭' : 'Close'} ×</button>
      {largeImage && <img src={toJsDelivr(largeImage)} alt={project.title} referrerPolicy="no-referrer" />}
    </dialog>
  </>;
}

function Work({ language }: { language: Language }) {
  const { pathname, state } = useLocation();
  const { filter: category, projectId } = parsePortfolioLocation(pathname, state);
  const projects = PROJECTS[language];
  const selected = projects.find(project => project.id === projectId);
  if (selected) return <ProjectDetail key={selected.id} project={selected} language={language} />;
  if (projectId) return <><h1>{language === 'zh' ? '没有找到这个作品' : 'Project not found'}</h1><Link to="/portfolio">← {PORTFOLIO_PAGE_DATA[language].title}</Link></>;
  return <>
    <PageHeading title={PORTFOLIO_PAGE_DATA[language].title} icon="camera" />
    <nav className="hand-filters" aria-label={language === 'zh' ? '设计方向' : 'Disciplines'}>
      {[...FILTER_ITEMS, PRACTICE_FILTER].map(item =>
        <Link key={item.id} data-portfolio-filter={item.id} to={item.id === 'All' ? '/portfolio' : `/portfolio/${item.urlPath}`} aria-current={category === item.id ? 'page' : undefined}>{language === 'zh' ? item.labelZh : item.labelEn}</Link>)}
    </nav>
    {category === Category.PRACTICE ? <div className="hand-practice">
      {PRACTICE_ITEMS.map(item => item.type === 'video'
        ? <video key={item.id} src={toJsDelivr(item.url)} controls preload="none" />
        : <Picture key={item.id} src={item.url} />)}
    </div> : <div className="hand-work-list">{projects.filter(project => matchesProjectFilter(project, category)).map(project =>
      <Link key={project.id} data-project-id={project.id} to={projectPath(project)} state={{ portfolioFilter: category }} className="hand-work-item">
        <span className="hand-work-copy"><h2>{project.title}<HandIcon name="arrow" /></h2>
          <p>{project.subtitle || project.description}</p>
          <span className="hand-item-category">{projectTagLabels(project, language, 'direction').join(' / ')}</span></span>
        <WorkDoodle project={project} />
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
    <PageHeading title={label} icon="tea" />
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
    <PageHeading title={content.title} icon="person" />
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
    <PageHeading title={content.contactLabel} icon="envelope" />
    <div className="hand-socials">
      <a href={`mailto:${content.email}`}><span>{language === 'zh' ? '邮箱' : 'Email'}</span><span>{content.email}<HandIcon name="arrow" /></span></a>
      {CONTACT_LINKS.map(item => <a key={item.id} href={item.url} target="_blank" rel="noreferrer"><span>{language === 'zh' ? item.labelZh : item.labelEn}</span><span>{item.handle}<HandIcon name="arrow" /></span></a>)}
    </div>
  </div>;
}

function renderStoryPart(part: HomeStoryPart, language: Language, key: string) {
  if (part.type === 'text') return <React.Fragment key={key}>{part.text}</React.Fragment>;
  if (part.type === 'contact') {
    const contact = CONTACT_LINKS.find(item => item.id === part.contactId);
    return contact ? <a key={key} className="hand-story-project-link" href={contact.url} target="_blank" rel="noreferrer">{part.label}<HandIcon name="arrow" /></a> : <React.Fragment key={key}>{part.label}</React.Fragment>;
  }
  const target = PROJECTS[language].find(item => item.id === part.projectId);
  return target
    ? <Link key={key} className="hand-story-project-link" to={projectPath(target)}>{part.label}<HandIcon name="arrow" /></Link>
    : <React.Fragment key={key}>{part.label}</React.Fragment>;
}

function Home({ language }: { language: Language }) {
  const content = HANDWRITTEN_HOME_DATA[language];
  const [cast] = useState(() => {
    let previous: HandCharacterCast = {};
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem('young-home-character-cast') ?? '{}');
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) previous = saved as HandCharacterCast;
    } catch { /* Storage can be unavailable; the cast still varies without it. */ }
    return createCharacterCast(content.chapters.flatMap(chapter => chapter.widgets?.flatMap(widget => widget.items) ?? []), Math.random, previous);
  });
  useEffect(() => {
    try { sessionStorage.setItem('young-home-character-cast', JSON.stringify(cast)); }
    catch { /* The artwork works without browser storage. */ }
  }, [cast]);
  return <div className="hand-home hand-home-story">
    <section className="hand-home-lead" aria-labelledby="hand-home-title">
      <div className="hand-home-lead-copy">
        <h1 id="hand-home-title">{content.headline}</h1>
        <p className="hand-home-subheadline">{content.subheadline}</p>
        <p className="hand-home-introduction">{content.introduction}</p>
        <div className="hand-home-products">
          {content.products.map(product => <figure key={product.id} className={product.media ? 'has-media' : undefined}>
            {product.media && <img src={toJsDelivr(product.media.src)} alt={product.media.alt} loading="lazy" />}
            <figcaption>{product.label}</figcaption>
          </figure>)}
        </div>
      </div>
    </section>

    <div className="hand-home-chapters">
      {content.chapters.map(chapter => <section className="hand-home-chapter" key={chapter.id} data-home-chapter={chapter.id} aria-labelledby={`home-${chapter.id}`}>
        <div className="hand-home-chapter-copy">
          <h2 id={`home-${chapter.id}`}>{chapter.title}</h2>
          {chapter.paragraphs.map((paragraph, paragraphIndex) => <p key={`${chapter.id}-${paragraphIndex}`}>
            {paragraph.map((part, partIndex) => renderStoryPart(part, language, `${chapter.id}-${paragraphIndex}-${partIndex}`))}
          </p>)}
        </div>
        {chapter.widgets?.map((widget, index) => <HomeStoryWidgets key={`${chapter.id}-${index}`} widget={widget} language={language} title={chapter.title} cast={cast} />)}
      </section>)}
    </div>

    <Link className="hand-home-work" to="/portfolio">{content.closing}<HandIcon name="arrow" /></Link>
  </div>;
}

function BackToTop({ language }: { language: Language }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > Math.max(400, window.innerHeight * .6));
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  if (!visible) return null;
  const label = language === 'zh' ? '回到顶部' : 'Back to top';
  return <button type="button" className="hand-back-to-top" aria-label={label} onClick={() => {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }}><HandIcon name="arrow" /><span>{language === 'zh' ? '回顶部' : 'Top'}</span></button>;
}

export function HandwrittenSite({ language, activeTab, onLogoClick, onToggleLanguage, onOpenAiChat, editorMode }: Props) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <div className="hand-site" style={HANDWRITTEN_VARIABLES} lang={language === 'zh' ? 'zh-CN' : 'en'}>
    <div className="hand-shell">
      <aside className="hand-sidebar">
        <button className="hand-wordmark" type="button" data-style-toggle onClick={onLogoClick} title={language === 'zh' ? '点击切换原风格；Option / Alt + 点击编辑' : 'Switch to original style; Alt + click to edit'} aria-label={language === 'zh' ? 'Young，切换到原风格' : 'Young, switch to original style'}>Young</button>
        <span className="hand-mobile-page-label">{NAV_ITEMS[language].find(item => item.id === activeTab)?.label}</span>
        <nav className="hand-nav" aria-label={language === 'zh' ? '主导航' : 'Main navigation'}>{NAV_ITEMS[language].map(item => <Link key={item.id} to={TAB_PATHS[item.id]} aria-current={activeTab === item.id ? 'page' : undefined}><HandIcon name={NAV_ICONS[item.id]} /><span>{item.label}</span></Link>)}</nav>
        <div className="hand-controls"><button type="button" onClick={onToggleLanguage} aria-label={language === 'zh' ? 'Switch to English' : '切换为中文'}>{language === 'zh' ? 'EN / 中' : '中 / EN'}</button><button type="button" onClick={onOpenAiChat}><HandIcon name="chat" />{language === 'zh' ? '聊聊' : 'Ask AI'}</button>{editorMode && <span>{language === 'zh' ? '编辑已开启' : 'Editor enabled'}</span>}</div>
      </aside>
      <main className={`hand-content hand-page-${activeTab}`} id="hand-main" key={activeTab}>
        <HandDrawnPanorama page={activeTab} />
        {activeTab === 'portfolio' ? <Work language={language} /> : activeTab === 'articles' ? <Articles language={language} /> : activeTab === 'about' ? <About language={language} /> : activeTab === 'contact' ? <Contact language={language} /> : <Home language={language} />}
      </main>
    </div>
    <BackToTop language={language} />
  </div>;
}
