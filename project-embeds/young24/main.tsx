import React, { useRef, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { Briefcase } from 'lucide-react';
import { YOUNG24_ARCHIVE as archive } from '../../src/data/young24Study';
import { useEmbedSize } from '../shared/useEmbedSize';
import './study.css';

const panel = new URLSearchParams(location.search).get('panel') || 'overview';
const { copy, layout, type } = archive;
const variables = {
  ...Object.fromEntries(archive.colors.map(color => [`--archive-${color.name.toLowerCase()}`, color.value])),
  '--archive-columns': layout.homeColumns, '--archive-identity': layout.identity, '--archive-work': layout.work,
} as CSSProperties;

function Header({ content }: { content: { label: string; title: string; intro?: string } }) {
  return <header className="archive-header"><span className="archive-label">{content.label}</span><h2>{content.title}</h2>{content.intro && <p>{content.intro}</p>}</header>;
}

function Study() {
  const root = useRef<HTMLDivElement>(null);
  useEmbedSize(root);
  return <div ref={root} className={`archive-study archive-${panel}`} style={variables}>
    {panel === 'overview' && <div className="archive-poster">
      <div className="archive-poster-top"><span>{copy.overview.label}</span><span>01 — 24</span></div>
      <div className="archive-poster-main"><div><span className="archive-square" /><h1>YOUNG<span>24</span></h1></div><p>{copy.overview.line}</p></div>
      <div className="archive-poster-bottom"><span>{copy.overview.footer}</span><span>{copy.overview.note}</span></div>
    </div>}
    {panel === 'structure' && <div className="archive-sheet">
      <Header content={copy.structure} />
      <div className="archive-flow">
        <section><h3><b>01</b>{copy.structure.steps[0]}</h3><div className="archive-destinations">{archive.navigation.map(name => <span key={name} data-selected={name === 'Work'}>{name}</span>)}</div></section>
        <div className="archive-flow-arrow" aria-hidden="true">↓</div>
        <section><h3><b>02</b>{copy.structure.steps[1]}</h3><div className="archive-groups">{archive.groups.map((name, index) => <span key={name}><small>0{index + 1}</small>{name}</span>)}</div></section>
        <div className="archive-flow-arrow" aria-hidden="true">↓</div>
        <section><h3><b>03</b>{copy.structure.steps[2]}</h3><div className="archive-project-flow"><strong>{copy.structure.project}<span>↗</span></strong><ol>{copy.structure.blocks.map(name => <li key={name}>{name}</li>)}</ol></div></section>
      </div>
      <p className="archive-note">{copy.structure.note}</p>
    </div>}
    {panel === 'grid' && <div className="archive-sheet">
      <Header content={copy.grid} />
      <div className="archive-layouts">
        <figure className="archive-desktop"><figcaption className="archive-label">{copy.grid.desktop}</figcaption><div className="archive-desktop-frame">
          <div className="archive-rail"><span>Y</span><i /><i /><i /><i /><i /></div>
          <div className="archive-home-frame"><div className="archive-wire-top"><span>HOME</span><span>SELECTED WORK ↗</span></div>
            <div className="archive-wire-identity"><span>01 — MOTION<br />02 — UI/UX<br />03 — DEV</span><strong>YOUNG</strong></div>
            <div className="archive-wire-feature"><span /></div><div className="archive-wire-action">EXPLORE WORKS <span>↓</span></div>
          </div>
        </div><div className="archive-grid-ruler"><span>{layout.identity} / {copy.grid.identity}</span><span>{layout.work} / {copy.grid.feature}</span></div></figure>
        <figure className="archive-mobile"><figcaption className="archive-label">{copy.grid.mobile}</figcaption><div className="archive-phone"><div>HOME <span>EN</span></div><p>01 — MOTION<br />02 — UI/UX<br />03 — DEV</p><strong>YOUNG</strong><div className="archive-phone-cta">EXPLORE WORKS ↓</div><div className="archive-phone-nav">{archive.navigation.map(name => <span key={name}>{name}</span>)}</div></div></figure>
      </div>
      <div className="archive-layout-notes"><p>{copy.grid.desktopNote}</p><p>{copy.grid.mobileNote}</p></div>
    </div>}
    {panel === 'foundations' && <div className="archive-sheet">
      <Header content={copy.foundations} />
      <div className="archive-type"><span className="archive-label">{copy.foundations.typeLabel}</span><p className="archive-display" style={{ fontWeight: type.displayWeight }}>{copy.foundations.line}</p><div className="archive-reading"><span className="archive-label">{copy.foundations.sampleLabel}</span><p>{copy.foundations.body}</p></div><p className="archive-note">{copy.foundations.note}</p></div>
      <div className="archive-colors">{archive.colors.map(color => <figure key={color.name}><div style={{ background: color.value }} /><figcaption><strong>{color.name}</strong><code>{color.value.toUpperCase()}</code><p>{color.role}</p></figcaption></figure>)}</div>
      <div className="archive-states"><span className="archive-label">{copy.foundations.stateTitle}</span><div className="archive-state-grid">{copy.foundations.stateLabels.map((label, index) => <figure key={label}><span className={`archive-nav-state archive-nav-state-${index}`}><Briefcase size={20} strokeWidth={index === 1 ? 2.5 : 2} aria-hidden="true" /><span>Work</span></span><figcaption>{label}</figcaption></figure>)}</div><p className="archive-note">{copy.foundations.stateNote}</p></div>
    </div>}
  </div>;
}
createRoot(document.getElementById('study-root')!).render(<Study />);
