import type { CSSProperties } from 'react';

/** Shared, implemented foundations. Illustrations keep their authored accent shades. */
export const HANDWRITTEN_DESIGN = {
  fonts: {
    display: "'JaaamForHeytea', 'FuluHecha', 'FZFWZhuZiHei-L', sans-serif",
    body: "'HeyteaSans', 'FZFWZhuZiHei-L', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
  colors: {
    paper: '#ffffff', ink: '#30302e', bodyText: '#68685f',
    line: '#efefe8', highlight: '#f3e5a1', sprout: '#89b541',
  },
  heading: { desktop: 39, mobile: 35, lineHeight: 1.45 },
  displayStrokeTrim: '.016em',
  /** Signed optical stroke in em: negative trims the ink, positive adds ink. */
  displayGlyphStrokeEm: {
    页: -.006, 是: -.006, 效: -.006, 走: -.006, 点: -.006, 没: -.006,
    有: -.006, 欢: -.006, 镜: -.006, 新: -.006, 方: -.006,
  },
  icons: { viewBox: 64, stroke: 2.4, sizes: [24, 28, 40] },
  motion: { iconFrameDuration: 480, panoramaFrameDuration: 600, performanceDuration: 3000, frames: 3 },
} as const;

export const HANDWRITTEN_VARIABLES = {
  '--hand-display': HANDWRITTEN_DESIGN.fonts.display,
  '--hand-body': HANDWRITTEN_DESIGN.fonts.body,
  '--hand-cjk-trim': HANDWRITTEN_DESIGN.displayStrokeTrim,
  ...Object.fromEntries(Object.entries(HANDWRITTEN_DESIGN.colors).map(([name, color]) => [`--hand-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, color])),
  '--hand-heading-desktop': `${HANDWRITTEN_DESIGN.heading.desktop}px`,
  '--hand-heading-mobile': `${HANDWRITTEN_DESIGN.heading.mobile}px`,
  '--hand-heading-leading': HANDWRITTEN_DESIGN.heading.lineHeight,
  '--hand-icon-ink-duration': `${HANDWRITTEN_DESIGN.motion.iconFrameDuration}ms`,
  '--hand-panorama-ink-duration': `${HANDWRITTEN_DESIGN.motion.panoramaFrameDuration}ms`,
} as CSSProperties;
