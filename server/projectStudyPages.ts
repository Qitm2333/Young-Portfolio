import { posix } from 'node:path';
import type { Plugin } from 'vite';
import { PROJECT_EMBEDS } from '../src/data/projectEmbeds';
import { PROJECT_RESOURCES } from '../src/data/projectResources';

// Registry entries are published URLs. Only website-owned embeds live under src/.
export const studyPages = new Map(
  [...Object.values(PROJECT_EMBEDS), ...Object.values(PROJECT_RESOURCES)].map(({ entry }) =>
    [entry, entry.replace(/^project-embeds\//, 'src/embeds/')] as const),
);

export function projectStudyPages(): Plugin {
  const embeds = [...studyPages].filter(([entry, source]) => entry !== source);
  return {
    name: 'project-study-pages',
    configureServer(server) {
      const { base } = server.config;
      // A page and its relative module imports must resolve under the same mount.
      const mounts = embeds.map(([entry, source]) => ({
        from: `${base}${posix.dirname(entry)}/`,
        to: `${base}${posix.dirname(source)}/`,
      }));
      server.middlewares.use((req, _res, next) => {
        const url = req.url ?? '';
        const mount = mounts.find(({ from }) => url.startsWith(from));
        if (mount) req.url = mount.to + url.slice(mount.from.length);
        next();
      });
    },
    // Vite names HTML after its source file. Publish the transformed document at
    // its original URL, without a redirect or a second HTML copy in dist/src/.
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const [entry, source] of embeds) {
          const page = bundle[source];
          if (!page || bundle[entry]) this.error(`Cannot publish ${source} as ${entry}`);
          delete bundle[source];
          page.fileName = entry;
          bundle[entry] = page;
        }
      },
    },
  };
}
