import React, { useEffect, useRef, useState } from 'react';
import type { EmbedSection, Language } from '../../types';
import { getProjectEmbed, projectEmbedUrl } from '../../src/data/projectEmbeds';
import './project-content.css';

/** Only registered, first-party documents can be rendered as project modules. */
export function ProjectEmbed({ section, language }: { section: EmbedSection; language: Language }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const readinessTimer = useRef<number | undefined>(undefined);
  const receivedMeasure = useRef(false);
  const definition = getProjectEmbed(section.embedId);
  const [height, setHeight] = useState<number>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const theme = document.documentElement.dataset.visualStyle || 'handwritten';
  const src = projectEmbedUrl(section.embedId, language, theme);

  useEffect(() => {
    setHeight(undefined);
    setStatus('loading');
    receivedMeasure.current = false;
    const resize = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || data.type !== 'young:embed-size' || data.embedId !== section.embedId || !Number.isFinite(data.height)) return;
      receivedMeasure.current = true;
      window.clearTimeout(readinessTimer.current);
      setHeight(Math.min(4000, Math.max(80, Math.ceil(data.height))));
      setStatus('ready');
    };
    window.addEventListener('message', resize);
    return () => { window.removeEventListener('message', resize); window.clearTimeout(readinessTimer.current); };
  }, [src, section.embedId]);

  if (!definition || !src) return <p className="project-embed-unavailable" role="status">{language === 'zh' ? '这份演示暂未收录。' : 'This study is not available yet.'}</p>;

  return <figure className="project-embed" data-status={status} style={{ '--embed-height': `${height ?? definition.height.desktop}px`, '--embed-mobile-height': `${height ?? definition.height.mobile}px` } as React.CSSProperties}>
    {status === 'failed' ? <img className="project-embed-preview" src={`${import.meta.env.BASE_URL}${definition.preview}`} alt={definition.title[language]} /> : <iframe
      ref={frame} src={src} title={definition.title[language]} loading="lazy" scrolling="no"
      sandbox={`allow-scripts allow-same-origin${definition.allowDownloads ? ' allow-downloads' : ''}`} referrerPolicy="same-origin"
      onError={() => setStatus('failed')}
      onLoad={() => {
        frame.current?.contentWindow?.postMessage({ type: 'young:embed-measure' }, window.location.origin);
        window.clearTimeout(readinessTimer.current);
        readinessTimer.current = window.setTimeout(() => {
          if (!receivedMeasure.current) setStatus('failed');
        }, 8000);
      }}
    />}
    <figcaption>
      {section.caption && <span>{section.caption}</span>}
      <a href={src} target="_blank" rel="noopener noreferrer">{language === 'zh' ? '单独查看' : 'Open study'} <span aria-hidden="true">↗</span></a>
    </figcaption>
  </figure>;
}
