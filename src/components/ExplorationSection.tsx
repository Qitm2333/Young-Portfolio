import React, { useState } from 'react';
import { ConnectionGallery } from './ConnectionGallery';
import { connectionPath } from '../data/connection';
import { Link, useLocation } from 'react-router-dom';
import type { Language } from '../types';
import { PROJECTS } from '../constants';
import { EXPLORATIONS, EXPLORATION_KINDS, type ExplorationKind } from '../data/explorations';
import { projectPath } from '../data/portfolioNavigation';
import { sheepLineTest00Entry, sheepLinePath } from '../data/sheepLine';
import { ProjectCover } from './ProjectCover';
import { PracticeMasonry } from './PracticeMasonry';
import { CollectionFilters } from './CollectionFilters';
import { MobileHeaderActions } from './layout/MobileHeaderActions';
import { MobilePageTitle } from './layout/MobilePageTitle';
import './exploration.css';

const FRAGMENTS_LABEL = { zh: '片段', en: 'Fragments' };
type ExplorationFilter = ExplorationKind | 'all' | 'fragments';

export function ExplorationCollection({ language }: { language: Language }) {
  const [kind, setKind] = useState<ExplorationFilter>('all');
  const { pathname } = useLocation();
  if (pathname === connectionPath) return <ConnectionGallery language={language} />;
  const zh = language === 'zh';
  const items = EXPLORATIONS.filter(item => kind === 'all' || item.kind === kind);
  return <div className="exploration-collection">
    <CollectionFilters className="explore-filters" label={zh ? '探索方向' : 'Filter experiments'}>
      <button type="button" aria-pressed={kind === 'all'} onClick={() => setKind('all')}>{zh ? '全部' : 'All'}</button>
      {Object.entries(EXPLORATION_KINDS).map(([id, label]) => <button type="button" key={id} aria-pressed={kind === id} onClick={() => setKind(id as ExplorationKind)}>{label[language]}</button>)}
      <button type="button" aria-pressed={kind === 'fragments'} onClick={() => setKind('fragments')}>{FRAGMENTS_LABEL[language]}</button>
    </CollectionFilters>
    {kind === 'fragments' ? <PracticeMasonry language={language} /> : <div className="explore-grid">{items.map(item => {
      const copy = item.copy[language];
      const { source } = item;
      const project = source.type === 'experiment' ? source : PROJECTS[language].find(p => p.id === source.projectId);
      if (!project) return null;
      const target = source.type === 'experiment' && source.path === sheepLinePath
        ? import.meta.env.BASE_URL + sheepLineTest00Entry
        : source.type === 'experiment' ? source.path : projectPath({ id: source.projectId });
      const TargetLink = ({ children, className, ariaLabel }: { children: React.ReactNode; className?: string; ariaLabel?: string }) => source.type === 'experiment' && source.path === sheepLinePath
        ? <a className={className} href={target} aria-label={ariaLabel}>{children}</a>
        : <Link className={className} to={target} aria-label={ariaLabel}>{children}</Link>;
      return <article className="explore-item" key={item.id} data-exploration-id={item.id}>
        <TargetLink className="explore-image" ariaLabel={copy.title}><ProjectCover project={project} /></TargetLink>
        <div className="explore-caption"><h2><TargetLink>{copy.title}<span aria-hidden="true"> ↗</span></TargetLink></h2><p>{copy.caption}</p></div>
      </article>;
    })}</div>}
  </div>;
}

/** The original edition supplies its own page shell, with the same experiments underneath. */
export function ExplorationSection({ language, onOpenAiChat, onToggleLanguage }: { language: Language; onOpenAiChat?: () => void; onToggleLanguage?: () => void }) {
  return <div className="explore-original">
    <header><h1><MobilePageTitle>{language === 'zh' ? '探索' : 'Explore'}</MobilePageTitle></h1><div className="md:hidden"><MobileHeaderActions onOpenAiChat={onOpenAiChat} onToggleLanguage={onToggleLanguage} /></div></header>
    <div className="explore-original-content"><ExplorationCollection language={language} /></div>
  </div>;
}
