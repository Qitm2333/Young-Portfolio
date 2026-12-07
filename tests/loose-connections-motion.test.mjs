import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { FORMATS, hangingBaseY, waveY, hangingSway } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const modes = ['breeze', 'wave', 'breathe'];

test('hanging height variation remains composed when the wind is off', () => {
  const { width, height } = FORMATS.landscape;
  for (const rise of [0, 62, 100]) for (const u of [0, .2, .5, .8, 1]) {
    const resting = hangingBaseY(u * width, width, height, rise);
    for (const mode of modes) for (const t of [0, 3, 10, 30]) {
      assert.equal(waveY(u * width, width, height, t, rise, 0, mode), resting);
      assert.equal(Math.abs(hangingSway(t, u * width, width, .3, 0, 2, 0, mode)), 0);
    }
  }
  assert.notEqual(hangingBaseY(.2 * width, width, height, 100), hangingBaseY(.5 * width, width, height, 100));
});

test('wind still moves a flat hanging line, independently of height variation', () => {
  const { width, height } = FORMATS.landscape;
  for (const mode of modes) {
    const x = width * .2, t = 3;
    const flatDisplacement = waveY(x, width, height, t, 0, 62, mode) - hangingBaseY(x, width, height, 0);
    const curvedDisplacement = waveY(x, width, height, t, 100, 62, mode) - hangingBaseY(x, width, height, 100);
    assert.ok(Math.abs(flatDisplacement) > .01, mode);
    assert.ok(Math.abs(flatDisplacement - curvedDisplacement) < 1e-10, mode);
    assert.ok(Math.abs(hangingSway(t, x, width, .3, 0, 2, 62, mode)) > .01, mode);
  }
});
