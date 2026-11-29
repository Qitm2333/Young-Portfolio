import React from 'react';

export type HandIconName = 'home' | 'work' | 'notebook' | 'sprout' | 'letter' | 'chat' | 'tea' | 'camera' | 'compass' | 'person' | 'arrow' | 'flower';

export const NAV_ICONS: Record<string, HandIconName> = {
  dashboard: 'home', portfolio: 'work', explore: 'compass', articles: 'notebook', about: 'sprout', contact: 'letter',
};

// Public assets also need the configured base when built for GitHub Pages.
const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export function HandIcon({ name, className = '' }: { name: HandIconName; className?: string }) {
  return <img className={`hand-icon ${className}`} src={assetUrl(`icon-studies/little-${name}.svg`)} width="64" height="64" alt="" aria-hidden="true" draggable="false" />;
}

export function HandIllustration({ name, className = '' }: { name: 'closer-look' | 'a-little-letter'; className?: string }) {
  const letter = name === 'a-little-letter';
  return <img className={`hand-illustration ${className}`} src={assetUrl(`illustration-studies/${name}.svg`)} width={letter ? 376 : 640} height={letter ? 440 : 384} alt="" aria-hidden="true" draggable="false" />;
}
