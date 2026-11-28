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
import { HandIcon, NAV_ICONS, type HandIconName } from './HandDrawnArt';
import { HandDrawnMotion } from './HandDrawnMotion';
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

function WorkDoodle({ project }: { project: Project }) {
  const icon: HandIconName = project.category === Category.VIDEO ? 'camera'
    : project.category === Category.UI ? 'notebook'
    : project.category === Category.GRAPHIC ? 'flower'
    : project.category === Category.PHOTO ? 'compass'
    : 'work';
  const doodles: Record<string, React.ReactNode> = {
    v1: <><path d="M17 27 L42 19 L53 25 L78 20 L79 50 L56 56 L43 50 L18 57Z"/><path d="M17 27 L43 34 L53 25 M43 34 L43 50 M53 25 L56 56 M25 23 L31 29 M34 21 L40 27"/><path d="M59 32 L59 43 L69 37Z" fill="#89b541" stroke="#89b541"/></>,
    v2: <><circle cx="48" cy="38" r="22"/><circle cx="48" cy="38" r="11"/><path d="M48 16 C58 20 68 30 70 40 M26 45 C30 56 39 61 48 60"/><circle cx="48" cy="38" r="3" fill="#89b541"/><path d="M18 16 L22 12 M76 58 L80 54"/></>,
    v3: <><circle cx="48" cy="37" r="23"/><path d="M30 39 C39 33 45 42 53 36 C59 31 64 33 68 30 M35 49 C42 43 49 52 61 45"/><path d="M48 14 C44 7 49 5 52 11 M75 27 L82 25 M18 48 L12 51"/><path d="M48 59 L48 68 M39 68 L57 68"/></>,
    v4: <><path d="M15 48 L20 39 L33 35 L41 24 L64 26 L72 37 L81 40 L83 49 L78 54 L20 54Z"/><circle cx="31" cy="53" r="7"/><circle cx="69" cy="53" r="7"/><path d="M38 36 L45 28 L61 29 L68 38Z"/><path d="M18 31 L22 27 M77 27 L81 31" stroke="#89b541"/></>,
    v5: <><path d="M27 30 L25 18 L37 24 C44 20 52 20 59 24 L71 18 L68 32 C75 42 67 56 51 57 C35 59 23 47 27 30Z"/><path d="M38 39 L39 40 M56 39 L57 40 M44 47 C48 50 52 50 56 47"/><path d="M20 63 C29 58 34 61 38 66 M62 65 C68 59 75 59 80 63"/><path d="M48 15 L48 9" stroke="#89b541"/></>,
    v6: <><path d="M15 58 L34 27 L46 45 L58 20 L82 58Z"/><path d="M27 58 C32 51 37 51 42 58 M52 58 C58 49 65 50 71 58"/><circle cx="70" cy="19" r="7"/><path d="M16 65 L81 65"/><path d="M33 30 L37 32 M57 25 L62 29" stroke="#89b541"/></>,
    v7: <><path d="M45 16 C39 23 42 30 48 37 C54 44 56 49 51 57 C47 64 37 63 34 57 C30 50 37 45 40 39 C44 32 34 26 38 19Z"/><path d="M54 18 C60 25 58 31 54 36 M29 31 L21 28 M61 49 L70 53"/><circle cx="48" cy="38" r="3" fill="#89b541"/></>,
    v8: <><path d="M48 17 L70 29 L48 41 L26 29Z M26 29 L26 53 L48 66 L48 41 M70 29 L70 53 L48 66"/><path d="M38 28 C39 23 49 23 51 28 C53 33 45 35 43 39 C41 42 45 45 49 44"/><circle cx="50" cy="50" r="2" fill="#89b541"/></>,
    ux1: <><rect x="19" y="18" width="54" height="43" rx="3"/><path d="M19 28 L73 28 M28 23 L29 23 M35 23 L36 23 M29 38 L42 38 L42 51 L29 51Z M49 39 L64 39 M49 46 L61 46 M49 53 L59 53"/><path d="M33 44 L37 48 L45 39" stroke="#89b541"/></>,
    ux2: <><circle cx="49" cy="23" r="6"/><path d="M48 30 C40 33 39 43 43 48 L35 57 M47 37 L59 43 L69 40 M43 48 L51 57 L47 68 M51 57 L63 61 L68 68"/><path d="M19 28 C22 18 28 15 35 18 M75 17 L77 12 M79 21 L84 21" stroke="#89b541"/><path d="M24 65 L70 65"/></>,
    dev1: <><rect x="24" y="14" width="48" height="51" rx="4"/><path d="M35 29 L40 34 L48 25 M53 30 L63 30 M35 46 L40 51 L48 42 M53 47 L63 47"/><path d="M42 14 L42 10 L55 10 L55 14"/><path d="M76 24 L81 20 M78 33 L84 33" stroke="#89b541"/></>,
    dev2: <><path d="M48 16 C38 16 36 25 38 38 C39 49 58 50 59 38 C60 26 57 16 48 16Z"/><path d="M31 33 L31 40 C31 62 64 62 65 40 L65 33 M48 57 L48 68 M37 68 L59 68"/><path d="M28 27 C25 31 25 40 28 44 M68 27 C71 31 71 40 68 44" stroke="#89b541"/></>,
    p5: <><path d="M17 63 L17 44 L27 44 L27 34 L40 34 L40 46 L50 46 L50 28 L62 28 L62 39 L77 39 L77 63Z"/><path d="M23 50 L23 54 M34 42 L34 47 M55 35 L55 39 M69 46 L69 51 M13 63 L82 63"/><path d="M30 21 C35 16 40 16 45 20 M62 15 L65 11" stroke="#89b541"/></>,
    p6: <><path d="M17 62 C27 55 31 51 29 45 C27 38 21 35 26 27 C30 20 42 19 44 12 M49 64 C48 55 55 51 59 45 C64 37 55 30 60 23 C64 17 72 16 78 12"/><path d="M33 62 C36 54 43 52 45 45 C47 39 42 35 45 30 C48 24 55 24 58 18"/><path d="M16 68 L82 68" stroke="#89b541"/></>,
    p7: <><path d="M17 60 L31 42 L39 45 L49 29 L58 34 L69 19 L79 23 L81 60Z"/><path d="M18 53 C32 50 39 55 49 51 C60 46 68 51 81 47 M21 60 L78 60"/><path d="M61 23 L61 13 L69 17 L69 23 M58 14 L72 14" stroke="#89b541"/></>,
    g1: <><path d="M48 17 C38 10 34 20 41 28 C30 17 22 25 34 34 C19 28 15 39 31 42 C18 47 24 57 39 50 C33 65 45 69 49 53 C54 67 65 61 57 49 C74 56 80 45 63 40 C79 34 70 23 57 31 C62 17 51 11 48 25Z"/><circle cx="48" cy="39" r="5"/><path d="M48 44 L48 68 M35 58 L28 65 M60 57 L68 65" stroke="#89b541"/></>,
    g2: <><path d="M18 56 C31 47 35 24 48 17 C56 27 61 46 79 56 M24 54 C38 58 58 58 74 53"/><circle cx="29" cy="37" r="5"/><circle cx="47" cy="27" r="4"/><circle cx="64" cy="39" r="6"/><path d="M47 32 L47 53 M43 49 C47 45 51 47 54 50" stroke="#89b541"/><path d="M20 63 L78 63"/></>,
    p1: <><circle cx="65" cy="25" r="10"/><path d="M15 57 C29 49 38 53 48 45 C58 38 68 42 81 34 M17 64 L80 64"/><path d="M18 48 L18 44 M27 42 L27 39 M76 54 L76 49" stroke="#89b541"/></>,
    p2: <><path d="M21 42 C18 36 23 30 30 31 C31 22 44 20 49 29 C60 24 70 31 68 40 C76 43 72 53 65 53 L29 53 C21 53 17 48 21 42Z"/><path d="M30 61 L30 66 M48 59 L48 67 M65 59 L65 65"/><path d="M17 26 L12 22 M78 27 L83 23" stroke="#89b541"/></>,
    p3: <><path d="M47 65 C48 51 47 37 48 20 M48 42 L32 29 M48 49 L66 34 M48 32 L61 21 M31 29 L26 23 M32 29 L29 36 M66 34 L73 30 M61 21 L61 14"/><path d="M16 66 L81 66"/><path d="M48 55 C41 50 35 53 34 60 C41 62 45 60 48 55Z" stroke="#89b541"/></>,
    p4: <><path d="M17 58 C19 44 28 34 39 32 C49 29 59 35 64 42 C68 48 71 53 79 58 M17 58 C35 63 59 63 79 58"/><path d="M24 52 C31 43 37 40 45 41 C54 42 59 49 66 55 M18 67 L81 67"/><path d="M28 30 L25 25 M71 34 L76 29" stroke="#89b541"/></>,
  };
  return <span className="hand-work-doodle" aria-hidden="true">
    {doodles[project.id] ? <svg className="hand-project-drawing" viewBox="0 0 96 76" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{doodles[project.id]}</svg> : <HandIcon name={icon} />}
    {project.image && <img className="hand-work-cover" src={toJsDelivr(project.image)} alt="" loading="lazy" referrerPolicy="no-referrer" />}
    <span className="hand-work-spark">✳</span>
  </span>;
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
      ].filter(([url]) => url).map(([url, label]) => <a key={url} href={url} target="_blank" rel="noreferrer">{label}<HandIcon name="arrow" /></a>)}
      {project.articleCategory && <Link to={`/articles/${project.articleCategory.toLowerCase()}`}>{zh ? '开发日志' : 'Development journal'}<HandIcon name="arrow" /></Link>}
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
    <header className="hand-page-heading hand-heading-with-doodle"><div><h1>{PORTFOLIO_PAGE_DATA[language].title}</h1><p>{PORTFOLIO_PAGE_DATA[language].description}</p></div><HandDrawnMotion name="camera" className="hand-heading-doodle" /></header>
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
        <span className="hand-work-copy"><h2>{project.title}<HandIcon name="arrow" /></h2>
          <p>{project.subtitle || project.description}</p>
          <span className="hand-item-category">{CATEGORY_LABELS[language][project.category]}</span></span>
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
    <header className="hand-page-heading hand-heading-with-doodle"><h1>{label}</h1><HandDrawnMotion name="tea" className="hand-heading-doodle" /></header>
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
    <header className="hand-page-heading hand-heading-with-doodle"><div><h1>{content.title}</h1><p>{content.about}</p></div><HandDrawnMotion name="person" className="hand-heading-doodle" /></header>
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
    <div className="hand-contact-intro"><div>
      <header className="hand-page-heading"><h1>{content.contactLabel}</h1><p>{content.intro}</p></header>
      <a className="hand-email" href={`mailto:${content.email}`}>{content.email}</a>
    </div><HandDrawnMotion name="a-little-letter" className="hand-illustration" /></div>
    <div className="hand-socials">{CONTACT_LINKS.map(item => <a key={item.id} href={item.url} target="_blank" rel="noreferrer"><span>{language === 'zh' ? item.labelZh : item.labelEn}</span><span>{item.handle}<HandIcon name="arrow" /></span></a>)}</div>
  </div>;
}

function Home({ language }: { language: Language }) {
  const content = HOME_DATA[language];
  return <div className="hand-home">
    <header className="hand-page-heading hand-home-hello"><h1>{CONTACT_DATA[language].hello}</h1><HandDrawnMotion name="flower" className="hand-home-flower" /></header>
    <div className="hand-home-intro">{content.intro.split('|').map((line, index) => <p key={index}>{line.trim()}</p>)}</div>
    <div className="hand-home-exploration">
      <div className="hand-interests">{content.heroItems.map(item => item.category ? <Link key={item.text} to={`/portfolio/${FILTER_ITEMS.find(filter => filter.id === item.category)?.urlPath || 'all'}`}><span>{item.text}</span></Link> : <p key={item.text}><span>{item.text}</span></p>)}</div>
      <HandDrawnMotion name="closer-look" className="hand-illustration" />
    </div>
    <Link className="hand-home-work" to="/portfolio">{content.selectedWorks}<HandIcon name="arrow" /></Link>
  </div>;
}

export function HandwrittenSite({ language, activeTab, onLogoClick, onToggleLanguage, onOpenAiChat, editorMode }: Props) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return <div className="hand-site" lang={language === 'zh' ? 'zh-CN' : 'en'}>
    <div className="hand-shell">
      <aside className="hand-sidebar">
        <button className="hand-wordmark" type="button" data-style-toggle onClick={onLogoClick} title={language === 'zh' ? '点击切换原风格；Option / Alt + 点击编辑' : 'Switch to original style; Alt + click to edit'} aria-label={language === 'zh' ? 'Young，切换到原风格' : 'Young, switch to original style'}>Young</button>
        <nav className="hand-nav" aria-label={language === 'zh' ? '主导航' : 'Main navigation'}>{NAV_ITEMS[language].map(item => <Link key={item.id} to={TAB_PATHS[item.id]} aria-current={activeTab === item.id ? 'page' : undefined}><HandIcon name={NAV_ICONS[item.id]} /><span>{item.label}</span></Link>)}</nav>
        <div className="hand-controls"><button type="button" onClick={onToggleLanguage} aria-label={language === 'zh' ? 'Switch to English' : '切换为中文'}>{language === 'zh' ? 'EN / 中' : '中 / EN'}</button><button type="button" onClick={onOpenAiChat}><HandIcon name="chat" />{language === 'zh' ? '聊聊' : 'Ask AI'}</button>{editorMode && <span>{language === 'zh' ? '编辑已开启' : 'Editor enabled'}</span>}</div>
      </aside>
      <main className={`hand-content hand-page-${activeTab}`} id="hand-main" key={activeTab}>
        {activeTab === 'portfolio' ? <Work language={language} /> : activeTab === 'articles' ? <Articles language={language} /> : activeTab === 'about' ? <About language={language} /> : activeTab === 'contact' ? <Contact language={language} /> : <Home language={language} />}
      </main>
      <footer className="hand-footer"><span>© {new Date().getFullYear()} Young</span><p>JaaamForHeytea · <a href="https://www.heytea.com/brand" target="_blank" rel="noreferrer">HEYTEA</a> / 寒蝉手拙体 · <a href="https://github.com/Warren2060/ChillShouZhuo" target="_blank" rel="noreferrer">寒蝉字型</a><br />{language === 'zh' ? '本地设计实验' : 'Local design study'}</p></footer>
    </div>
  </div>;
}
