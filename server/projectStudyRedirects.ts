import type { Connect, Plugin } from 'vite';
import { PROJECT_RESOURCES } from '../src/data/projectResources';

// Historical sketches are available in dev only, not in the production bundle.
const localPreviews = [
  { from: 'design-preview.html', to: 'projects/young-25/design-experiments/design.html' },
  { from: 'font-preview.html', to: 'projects/young-25/design-experiments/fonts.html' },
  { from: 'icon-preview.html', to: 'projects/young-25/design-experiments/icons.html' },
  { from: 'illustration-preview.html', to: 'projects/young-25/design-experiments/illustrations.html' },
];

/** Keep published study links useful while canonical pages live under the case. */
export function projectStudyRedirects(): Plugin {
  let base = '/';
  const redirects = Object.values(PROJECT_RESOURCES).flatMap(resource =>
    resource.legacyEntries.map(from => ({ from, to: resource.entry })),
  );
  const middleware = (entries: typeof redirects): Connect.NextHandleFunction => (req, res, next) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : url.pathname.slice(1);
    const match = entries.find(({ from }) => pathname === from ||
      (from.endsWith('/index.html') && [from.slice(0, -10), from.slice(0, -11)].includes(pathname)));
    if (!match) return next();
    res.writeHead(302, { Location: `${base}${match.to}${url.search}` });
    res.end();
  };
  return {
    name: 'project-study-redirects',
    configResolved(config) { base = config.base; },
    configureServer(server) { server.middlewares.use(middleware([...redirects, ...localPreviews])); },
    configurePreviewServer(server) { server.middlewares.use(middleware(redirects)); },
    generateBundle() {
      for (const { from, to } of redirects) {
        const destination = `${base}${to}`;
        this.emitFile({ type: 'asset', fileName: from, source: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Young 25 · Study moved</title><link rel="canonical" href="${destination}"></head>
<body><a href="${destination}">Open this Young 25 study →</a><script>const next=new URL(${JSON.stringify(destination)},location.origin);next.search=location.search;next.hash=location.hash;location.replace(next.href);</script></body></html>` });
      }
    },
  };
}
