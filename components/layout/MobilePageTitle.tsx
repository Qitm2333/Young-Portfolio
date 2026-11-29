import React, { createContext, useContext, useRef } from 'react';
import type { Language } from '../../types';
import './mobile-page-title.css';

export const MobileStyleContext = createContext<{
  language: Language;
  onSwitch: (event: React.MouseEvent<HTMLButtonElement>) => void;
} | null>(null);

/** Touch double tap changes editions; keyboard and assistive activation work once. */
export function MobilePageTitle({ children, className = '', label }: { children: React.ReactNode; className?: string; label?: string }) {
  const context = useContext(MobileStyleContext);
  const lastTap = useRef<number | null>(null);
  if (!context) return <span className={className}>{children}</span>;
  const description = context.language === 'zh' ? '连续点击两次切换风格' : 'Double tap to switch style';
  return <span className={className}>
    <button type="button" className="mobile-page-title-button" data-style-toggle data-mobile-style-toggle
      aria-label={`${label ?? children} · ${description}`} onClick={event => {
        const now = performance.now();
        if (event.detail === 0 || (lastTap.current !== null && now - lastTap.current < 380)) {
          lastTap.current = null;
          context.onSwitch(event);
        } else lastTap.current = now;
      }}>{children}</button>
    <span className="desktop-page-title-text">{children}</span>
  </span>;
}
