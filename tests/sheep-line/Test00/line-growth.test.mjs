import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { extensionProgress, GROWTH_CYCLE_SECONDS, GROWTH_STATES, growthPath, sceneAt, sceneIndexAt, SHEEP_ANCHOR, SHEEP_PATH } = await server.ssrLoadModule('/projects/sheep-line/Test00/lineGrowth.ts');

function startsAtAnchor(d) {
  const match = d.match(/^M\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/);
  return match && Number(match[1]) === SHEEP_ANCHOR.x && Number(match[2]) === SHEEP_ANCHOR.y;
}

function endsAtAnchor(d) {
  return d.trimEnd().endsWith(` ${SHEEP_ANCHOR.x} ${SHEEP_ANCHOR.y}`);
}

test('the sheep is one continuous closed contour whose muzzle is the growth anchor', () => {
  assert.equal((SHEEP_PATH.match(/M/g) ?? []).length, 1);
  assert.equal((SHEEP_PATH.match(/Z/g) ?? []).length, 0);
  assert.match(SHEEP_PATH, /^M620 700/);
  assert.ok(endsAtAnchor(SHEEP_PATH));
});

test('all content extensions begin at the exact sheep anchor and remain finite', () => {
  assert.equal(GROWTH_STATES.length, 3);
  for (const scene of GROWTH_STATES) {
    const path = growthPath(scene.id);
    assert.ok(startsAtAnchor(path), `${scene.id} begins at the sheep muzzle`);
    assert.equal((path.match(/M/g) ?? []).length, 1);
    assert.ok((path.match(/C/g) ?? []).length >= 5);
    assert.ok([...path.matchAll(/-?\d+(?:\.\d+)?/g)].every(match => Number.isFinite(Number(match[0]))));
  }
});

test('scene timing cycles in order and the extension grows, pauses, then retracts', () => {
  assert.equal(GROWTH_CYCLE_SECONDS, 9);
  assert.equal(sceneAt(0).id, 'stretch');
  assert.equal(sceneAt(3).id, 'loop');
  assert.equal(sceneAt(6).id, 'bounce');
  assert.equal(sceneIndexAt(9), 0);
  assert.equal(extensionProgress(0), 0);
  assert.ok(extensionProgress(.8) > .5);
  assert.equal(extensionProgress(1.8), 1);
  assert.ok(extensionProgress(2.7) < .5);
  assert.equal(extensionProgress(3), 0);
});
