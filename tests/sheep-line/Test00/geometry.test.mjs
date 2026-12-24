import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { FORMATS, linePath, linePoint, sheepPositions, tangentAngle } = await server.ssrLoadModule('/projects/sheep-line/Test00/geometry.ts');

test('all studies produce finite line geometry in both formats', () => {
  for (const study of ['line', 'herd', 'type', 'knot']) for (const format of ['landscape', 'portrait']) {
    const { width, height } = FORMATS[format];
    const path = linePath(study, 1.5, width, height);
    assert.match(path, /^M/);
    assert.ok(path.length > 100);
    for (const u of [0, .25, .5, .75, 1]) {
      const point = linePoint(study, u, 1.5, width, height);
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
      assert.ok(Number.isFinite(tangentAngle(study, u, 1.5, width, height)));
    }
  }
});

test('sheep positions stay ordered and deterministic', () => {
  for (const study of ['line', 'herd', 'type', 'knot']) {
    const a = sheepPositions(study, 2);
    const b = sheepPositions(study, 2);
    assert.deepEqual(a, b);
    assert.ok(a.every((u, i) => u >= 0 && u <= 1 && (i === 0 || u >= a[i - 1])));
  }
});
