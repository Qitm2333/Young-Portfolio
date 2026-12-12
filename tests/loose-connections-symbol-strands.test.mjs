import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { SYMBOL_STUDIES, initialSymbolStudy } = await server.ssrLoadModule('/projects/loose-connections/strands/studies.ts');
const { STUDIES } = await server.ssrLoadModule('/projects/loose-connections/studies.ts');
test('symbol strands keep phrase, spool and the line experiment', () => {
  assert.deepEqual(STUDIES.filter(item => !item.preview).map(item => item.number), ['A', 'B', 'C', 'D', 'E']);
  assert.deepEqual(SYMBOL_STUDIES.map(({id,number}) => [id,number]), [['phrase','01'],['spool','02'],['slack','03']]);
  assert.equal(initialSymbolStudy('spool'), 'spool');
  assert.equal(initialSymbolStudy('slack'), 'slack');
  assert.equal(initialSymbolStudy('pile'), 'phrase');
  for (const old of ['willow','loop','typeset',null]) assert.equal(initialSymbolStudy(old), 'phrase');
});
