import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { PROJECTS } from '../../constants';
import { Category, Language, Project, VideoSection } from '../../types';
import { NAV_ITEMS, TAB_PATHS } from '../../src/data/navigation';
import { HANDWRITTEN_HOME_DATA, homeCharacterTargets, type HomeStoryPart } from '../../src/data/handwrittenHome';
import { createCharacterCast, type HandCharacterCast } from '../../src/data/handwrittenCharacters';
import { CONTACT_DATA, CONTACT_LINKS } from '../../src/data/contact';
import { PORTFOLIO_PAGE_DATA } from '../../src/data/portfolioPage';
import { FILTER_ITEMS, parsePortfolioLocation, portfolioListPath, projectPath } from '../../src/data/portfolioNavigation';
import { matchesProjectFilter, projectTagLabels } from '../../src/data/projectTags';
import { PRACTICE_ITEMS } from '../../src/data/practice';
import { getArticles, getCategories } from '../../src/utils/articleLoader';
import { toJsDelivr } from '../../src/utils/cdn';
import { HandIcon, NAV_ICONS } from './HandDrawnArt';
import { ProjectDoodle, WorkDoodle } from './HandProjectDoodle';
import { HandDrawnMotion } from './HandDrawnMotion';
import { ProjectEmbed } from '../project-content/ProjectEmbed';
import { WorkCollection } from '../WorkCollection';
import { connectionPath } from '../../src/data/connection';
import { ExplorationCollection } from '../ExplorationSection';
import { CollectionFilters } from '../CollectionFilters';
import { MobilePageTitle } from '../layout/MobilePageTitle';
import { ProjectContents } from '../project-content/ProjectContents';
import { projectSectionId } from '../../src/data/projectChapters';
import { ProjectSection } from '../project-content/ProjectSection';
import { ProjectResources } from '../project-content/ProjectResources';
import { HANDWRITTEN_VARIABLES } from '../../src/data/handwrittenDesign';
import { HandDrawnPanorama } from './HandDrawnPanorama';
import { HomeStoryWidgets } from './HomeStoryWidgets';
import { HomeProductCollage } from './HomeProductCollage';
import { HandDisplayText } from './HandDisplayText';
import '../../src/styles/handwritten.css';

interface Props {
  language: Language;
  activeTab: string;
  onLogoClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleLanguage: () => void;
  onOpenAiChat: () => void;
  editorMode: boolean;
}

function PageHeading({ title, icon, compactOnMobile = false }: { title: string; icon: React.ComponentProps<typeof HandDrawnMotion>['name']; compactOnMobile?: boolean }) {
  return <header className={`hand-page-heading hand-heading-with-doodle${compactOnMobile ? ' hand-page-heading--compact' : ''}`}>
    <h1><HandDisplayText text={title} /></h1><HandDrawnMotion name={icon} className="hand-heading-doodle" />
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
  const externalLinks = [
    [project.websiteUrl, zh ? '访问项目' : 'Visit website'], [project.githubUrl, 'GitHub'],
    [project.figmaUrl, 'Figma'], [project.videoLinkUrl, zh ? '观看视频' : 'Watch video'],
    [project.externalLink, zh ? '更多' : 'More'],
  ].filter(([url]) => url);
  useEffect(() => {
    if (largeImage) dialog.current?.showModal();
  }, [largeImage]);
  const closeImage = () => { dialog.current?.close(); setLargeImage(null); };
  return <article className="hand-project-detail">
    <Link className="hand-back" to={backPath}>← {PORTFOLIO_PAGE_DATA[language].title}</Link>
    <header className="hand-project-heading">
      <h1>{project.title}</h1>
      {project.subtitle && <p className="hand-subtitle">{project.subtitle}</p>}
    </header>
    <p className="hand-description">{project.description}</p>
    <dl className="hand-project-meta">
      {project.role && <div><dt>{zh ? '参与' : 'Role'}</dt><dd>{project.role}</dd></div>}
      {project.date && <div><dt>{zh ? '时间' : 'Date'}</dt><dd>{project.date}</dd></div>}
      {!!project.tags?.length && <div><dt>{zh ? '标签' : 'Tags'}</dt><dd>{project.tags.join(' / ')}</dd></div>}
    </dl>
    {!!project.awards?.length && <ul className="hand-awards">{project.awards.map(award => <li key={award}>{award}</li>)}</ul>}
    {(externalLinks.length > 0 || project.articleCategory) && <div className="hand-external-links">
      {externalLinks.map(([url, label]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}<HandIcon name="arrow" /></a>)}
      {project.articleCategory && <Link to={`/articles/${project.articleCategory.toLowerCase()}`}>{zh ? '开发日志' : 'Development journal'}<HandIcon name="arrow" /></Link>}
    </div>}
    <ProjectResources project={project} language={language} theme="handwritten" />
    {project.concept && <section className="hand-section"><h2>{zh ? '设计理念' : 'Concept'}</h2><p>{project.concept}</p></section>}
    {(project.videoUrl || project.youtubeId || project.bilibiliId) && <section className="hand-section"><h2>{zh ? '作品视频' : 'Video'}</h2><Media media={project} title={project.title} /></section>}
    <ProjectContents projectId={project.id} sections={project.sections} language={language} />
    <div className="project-sections project-sections--handwritten">
    {project.sections?.map((section, index) => <ProjectSection id={projectSectionId(project.id, index)} section={section} key={`${project.id}-${index}`}>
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
  </article>;
}

function Work({ language }: { language: Language }) {
  const { pathname, state } = useLocation();
  const { filter: category, projectId } = parsePortfolioLocation(pathname, state);
  const projects = PROJECTS[language];
  const selected = projects.find(project => project.id === projectId);
  if (selected) return <ProjectDetail key={selected.id} project={selected} language={language} />;
  if (projectId) return <><h1>{language === 'zh' ? '没有找到这个作品' : 'Project not found'}</h1><Link to="/portfolio">← {PORTFOLIO_PAGE_DATA[language].title}</Link></>;
  return <>
    <PageHeading title={PORTFOLIO_PAGE_DATA[language].title} icon="camera" compactOnMobile />
    <CollectionFilters label={language === 'zh' ? '设计方向' : 'Disciplines'}>
      {FILTER_ITEMS.map(item =>
        <Link key={item.id} data-portfolio-filter={item.id} to={item.id === 'All' ? '/portfolio' : `/portfolio/${item.urlPath}`} aria-current={category === item.id ? 'page' : undefined}>{language === 'zh' ? item.labelZh : item.labelEn}</Link>)}
    </CollectionFilters>
    {category === Category.PRACTICE ? <div className="hand-practice">
      {PRACTICE_ITEMS.map(item => item.type === 'video'
        ? <video key={item.id} src={toJsDelivr(item.url)} controls preload="none" />
        : <Picture key={item.id} src={item.url} />)}
    </div> : category === Category.ALL ? <WorkCollection projects={projects} language={language} /> : <div className="hand-work-list">{projects.filter(project => matchesProjectFilter(project, category)).map(project =>
      <Link key={project.id} data-project-id={project.id} to={projectPath(project)} state={{ portfolioFilter: category }} className="hand-work-item">
        <span className="hand-work-copy"><h2>{project.title}<HandIcon name="arrow" /></h2>
          {project.subtitle && <p>{project.subtitle}</p>}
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
  const label = language === 'zh' ? '项目日志' : 'Project journal';
  if (selected) return <>
    <Link className="hand-back" to={`/articles/${selected.category}`}>← {label}</Link>
    <header className="hand-page-heading"><p className="hand-eyebrow">{selected.date} · {categories.find(item => item.id === category)?.label}</p><h1><HandDisplayText text={selected.title} /></h1></header>
    <div className="hand-markdown"><ReactMarkdown>{selected.content}</ReactMarkdown></div>
  </>;
  return <>
    <Link className="hand-back" to="/explore">← {language === 'zh' ? '探索' : 'Explore'}</Link>
    <PageHeading title={label} icon="tea" />
    <nav className="hand-filters" aria-label={language === 'zh' ? '文章分类' : 'Article categories'}>
      <Link to="/articles" aria-current={!category ? 'page' : undefined}>{language === 'zh' ? '全部' : 'All'}</Link>
      {categories.map(item => <Link key={item.id} to={`/articles/${item.id}`} aria-current={category === item.id ? 'page' : undefined}>{item.label}</Link>)}
    </nav>
    <div className="hand-article-list">{articles.filter(article => !category || article.category === category).map(article => <Link className="hand-article-item" key={`${article.category}-${article.id}`} to={`/articles/${article.category}/${article.id}`}>
      <time dateTime={article.date}>{article.date}</time><h2><HandDisplayText text={article.title} /></h2><p>{categories.find(item => item.id === article.category)?.label}</p>
    </Link>)}</div>
  </>;
}

function Contact({ language }: { language: Language }) {
  const content = CONTACT_DATA[language];
  return <div className="hand-contact">
    <PageHeading title={content.contactLabel} icon="envelope" compactOnMobile />
    <div className="hand-socials">
      <a href={`mailto:${content.email}`}><span><HandDisplayText text={language === 'zh' ? '邮箱' : 'Email'} /></span><span>{content.email}<HandIcon name="arrow" /></span></a>
      {CONTACT_LINKS.map(item => <a key={item.id} href={item.url} target="_blank" rel="noreferrer"><span><HandDisplayText text={language === 'zh' ? item.labelZh : item.labelEn} /></span><span>{item.handle}<HandIcon name="arrow" /></span></a>)}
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
  // Keep the drawing with the first word when a sentence wraps on narrow screens.
  const [, firstWord, rest] = part.label.match(/^(\S+)([\s\S]*)$/) ?? ['', part.label, ''];
  return target
    ? <Link key={key} className="hand-story-project-link" to={projectPath(target)}><span className="hand-story-project-start"><ProjectDoodle project={target} className="hand-story-project-icon" compact />{firstWord}</span>{rest}</Link>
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
    return createCharacterCast(homeCharacterTargets(content), Math.random, previous);
  });
  useEffect(() => {
    try { sessionStorage.setItem('young-home-character-cast', JSON.stringify(cast)); }
    catch { /* The artwork works without browser storage. */ }
  }, [cast]);
  return <div className="hand-home hand-home-story">
    <section className="hand-home-lead" aria-labelledby="hand-home-title">
      <div className="hand-home-lead-copy">
        <h1 id="hand-home-title"><HandDisplayText text={content.headline} /></h1>
        <p className="hand-home-subheadline">{content.subheadline}</p>
        <p className="hand-home-introduction">{content.introduction}</p>
        <HomeProductCollage products={content.products} cast={cast} label={language === 'zh' ? 'TORRAS 产品' : 'Products at TORRAS'} />
      </div>
    </section>

    <div className="hand-home-chapters">
      {content.chapters.map(chapter => <section className="hand-home-chapter" key={chapter.id} data-home-chapter={chapter.id} aria-labelledby={`home-${chapter.id}`}>
        <div className="hand-home-chapter-copy">
          <h2 id={`home-${chapter.id}`}><HandDisplayText text={chapter.title} /></h2>
          {chapter.paragraphs.map((paragraph, paragraphIndex) => <p key={`${chapter.id}-${paragraphIndex}`}>
            {paragraph.map((part, partIndex) => renderStoryPart(part, language, `${chapter.id}-${paragraphIndex}-${partIndex}`))}
          </p>)}
        </div>
        {chapter.widgets?.map((widget, index) => <HomeStoryWidgets key={`${chapter.id}-${index}`} widget={widget} language={language} title={chapter.title} cast={cast} />)}
      </section>)}
    </div>

    <Link className="hand-home-work" to="/portfolio"><HandDisplayText text={content.closing} /><HandIcon name="arrow" /></Link>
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
  }}><HandIcon name="arrow" /><span><HandDisplayText text={language === 'zh' ? '回顶部' : 'Top'} /></span></button>;
}

export function HandwrittenSite({ language, activeTab, onLogoClick, onToggleLanguage, onOpenAiChat, editorMode }: Props) {
  const { pathname } = useLocation();
  const pageLabel = NAV_ITEMS[language].find(item => item.id === activeTab)?.label ?? '';
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <div className="hand-site" style={HANDWRITTEN_VARIABLES} lang={language === 'zh' ? 'zh-CN' : 'en'}>
    <div className="hand-shell">
      <aside className="hand-sidebar">
        <button className="hand-wordmark" type="button" data-style-toggle onClick={onLogoClick} title={language === 'zh' ? '点击切换原风格；Option / Alt + 点击编辑' : 'Switch to original style; Alt + click to edit'} aria-label={language === 'zh' ? 'Young，切换到原风格' : 'Young, switch to original style'}>Young</button>
        <MobilePageTitle key={activeTab} className="hand-mobile-page-label" label={pageLabel}><HandDisplayText text={pageLabel} /></MobilePageTitle>
        <nav className="hand-nav" aria-label={language === 'zh' ? '主导航' : 'Main navigation'}>{NAV_ITEMS[language].map(item => <Link key={item.id} to={TAB_PATHS[item.id]} aria-current={activeTab === item.id ? 'page' : undefined}><HandIcon name={NAV_ICONS[item.id]} /><span><HandDisplayText text={item.label} /></span></Link>)}</nav>
        <div className="hand-controls"><button type="button" onClick={onToggleLanguage} aria-label={language === 'zh' ? 'Switch to English' : '切换为中文'}>{language === 'zh' ? 'EN / 中' : '中 / EN'}</button><button type="button" onClick={onOpenAiChat}><HandIcon name="chat" />{language === 'zh' ? '聊聊' : 'Ask AI'}</button>{editorMode && <span>{language === 'zh' ? '编辑已开启' : 'Editor enabled'}</span>}</div>
      </aside>
      <main className={`hand-content hand-page-${activeTab}`} id="hand-main" key={activeTab}>
        <HandDrawnPanorama page={activeTab} language={language} />
        {activeTab === 'portfolio' ? <Work language={language} /> : activeTab === 'explore' ? pathname.startsWith('/articles') ? <Articles language={language} /> : <>{pathname !== connectionPath && <PageHeading title={language === 'zh' ? '探索' : 'Explore'} icon="flower" compactOnMobile />}<ExplorationCollection language={language} /></> : activeTab === 'contact' ? <Contact language={language} /> : <Home language={language} />}
      </main>
    </div>
    <BackToTop language={language} />
  </div>;
}
