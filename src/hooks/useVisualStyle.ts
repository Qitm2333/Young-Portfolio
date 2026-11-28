import { useEffect, useState } from 'react';

export type VisualStyle = 'original' | 'handwritten';
const STORAGE_KEY = 'young.visualStyle';

export function useVisualStyle() {
  const [visualStyle, setVisualStyle] = useState<VisualStyle>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'handwritten' ? 'handwritten' : 'original';
    } catch {
      return 'original';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.visualStyle = visualStyle;
    try {
      localStorage.setItem(STORAGE_KEY, visualStyle);
    } catch {
      // Style switching still works when storage is unavailable.
    }
  }, [visualStyle]);

  return { visualStyle, toggleVisualStyle: () => setVisualStyle(style => style === 'original' ? 'handwritten' : 'original') };
}
