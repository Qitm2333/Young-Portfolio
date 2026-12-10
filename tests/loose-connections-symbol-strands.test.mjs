import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { SYMBOL_STUDIES } = await server.ssrLoadModule('/projects/loose-connections/strands/studies.ts');
const { STUDIES } = await server.ssrLoadModule('/projects/loose-connections/studies.ts');

test('03 retains only the former phrase study, renumbered 01', () => {
  assert.deepEqual(STUDIES.find(study => study.id === 'network'), { id: 'network', number: '03', zh: '符号长串', en: 'Symbol strands' });
  assert.equal(SYMBOL_STUDIES.length, 1);
  assert.equal(SYMBOL_STUDIES[0].id, 'phrase');
  assert.equal(SYMBOL_STUDIES[0].number, '01');
  assert.equal(SYMBOL_STUDIES[0].zh, '图形短句');
});

test('03 always renders the retained artwork and canonicalizes old subtype links', async () => {
  const source = await readFile(new URL('../projects/loose-connections/main.tsx', import.meta.url), 'utf8');
  assert.match(source, /study === 'network' \? <PhraseStrandArtwork/);
  assert.match(source, /url\.searchParams\.set\('strand', 'phrase'\)/);
  assert.doesNotMatch(source, /SymbolStrandsArtwork|symbolStudy|setSymbolStudy/);
});
