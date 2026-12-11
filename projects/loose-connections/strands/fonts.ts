import type { CSSProperties } from 'react';

export const STRAND_FONTS = [
  { id: 'cormorant', name: 'Cormorant · 细衬线斜体', en: 'Cormorant · fine italic', family: 'LC Serif', style: 'italic', weight: 300 },
  { id: 'bodoni', name: 'Bodoni Moda · 高对比斜体', en: 'Bodoni Moda · contrast italic', family: 'LC Bodoni', style: 'italic', weight: 400 },
  { id: 'literata', name: 'Literata · 书刊斜体', en: 'Literata · book italic', family: 'LC Literata', style: 'italic', weight: 400 },
  { id: 'allura', name: 'Allura · 连笔花体', en: 'Allura · flowing script', family: 'LC Allura', style: 'normal', weight: 400 },
  { id: 'caveat', name: 'Caveat · 手写', en: 'Caveat · handwriting', family: 'LC Caveat', style: 'normal', weight: 400 },
  { id: 'inter', name: 'Inter Tight · 无衬线斜体', en: 'Inter Tight · sans italic', family: 'LC Strand Sans', style: 'italic', weight: 300 },
  { id: 'mono', name: 'IBM Plex Mono · 等宽斜体', en: 'IBM Plex Mono · mono italic', family: 'LC Strand Mono', style: 'italic', weight: 300 },
] as const;
export const STRAND_ACCENTS = [
  { id: 'allura', name: 'Allura · 柔和连笔', en: 'Allura · flowing', family: 'LC Allura' },
  { id: 'pinyon', name: 'Pinyon · 花体', en: 'Pinyon · calligraphic', family: 'LC Script' },
  { id: 'caveat', name: 'Caveat · 手写', en: 'Caveat · handwritten', family: 'LC Caveat' },
  { id: 'none', name: '不混排', en: 'One typeface', family: '' },
] as const;
export type StrandFont = typeof STRAND_FONTS[number]['id'];
export type StrandAccent = typeof STRAND_ACCENTS[number]['id'];
export function initialFont(value: string | null): StrandFont { return STRAND_FONTS.find(font => font.id === value)?.id ?? 'cormorant'; }
export function initialAccent(value: string | null): StrandAccent { return STRAND_ACCENTS.find(font => font.id === value)?.id ?? 'allura'; }

export function strandTextStyle(word: { text: string; script: boolean }, size: number, font: StrandFont, accent: StrandAccent): CSSProperties {
  const main = STRAND_FONTS.find(item => item.id === font)!;
  const alternate = STRAND_ACCENTS.find(item => item.id === accent)!;
  const cjk = /[\u3400-\u9fff]/u.test(word.text);
  const mixed = word.script && accent !== 'none' && !cjk;
  return {
    fontFamily: cjk ? '"Songti SC", "Noto Serif CJK SC", serif' : `"${mixed ? alternate.family : main.family}", serif`,
    fontStyle: cjk || mixed ? 'normal' : main.style,
    fontWeight: mixed || cjk ? 400 : main.weight,
    fontSize: size * (mixed || ['allura', 'caveat'].includes(font) ? 1.12 : 1),
  };
}
