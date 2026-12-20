import { useEffect, type RefObject } from 'react';

/** First-party studies report their natural height; the host owns scrolling. */
export function useEmbedSize(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const embedId = new URLSearchParams(location.search).get('embedId');
    let task = 0;
    const measure = () => {
      cancelAnimationFrame(task);
      task = requestAnimationFrame(() => {
        if (window.parent !== window) window.parent.postMessage({
          type: 'young:embed-size', embedId, height: Math.ceil(element.getBoundingClientRect().height),
        }, window.location.origin);
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const request = (event: MessageEvent) => {
      if (event.source === window.parent && event.origin === location.origin && event.data?.type === 'young:embed-measure') measure();
    };
    window.addEventListener('message', request);
    void document.fonts.ready.then(measure);
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(task); window.removeEventListener('message', request); };
  }, [root]);
}
