import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { prepareCrown } = await server.ssrLoadModule('/projects/torras-little-ice/christmas-edition/Night.tsx');

function fixture(tree = false) {
  const element = classes => ({
    style: { opacity: '', transform: '' },
    classList: { contains: name => classes.includes(name) },
  });
  const top = element(tree ? ['tree-skylight'] : []);
  const bottom = element(tree ? ['tree-reflection'] : []);
  const stage = {
    querySelector: selector => selector === '.pine-skylight' ? top : selector === '.bottom-reflection' ? bottom : null,
    querySelectorAll: () => [],
  };
  return { top, bottom, draw: prepareCrown(stage, 85, 10500) };
}

test('A, B and C lower reflections share the crown timing at the same subtle brightness', () => {
  for (const tree of [false, true]) {
    const { top, bottom, draw } = fixture(tree);
    for (const close of [5200, 6300, 7800]) {
      for (let age = 0; age <= 10500; age += 7) {
        draw(age, 500, close, false);
        const upperEnergy = (Number(top.style.opacity) - .52) / .48;
        assert.ok(Math.abs(Number(bottom.style.opacity) - .2 * upperEnergy) < .0001);
        assert.ok(Number(bottom.style.opacity) >= 0 && Number(bottom.style.opacity) <= .2);
      }
    }
    draw(5000, 500, 6300, true);
    assert.equal(top.style.opacity, '1.0000');
    assert.equal(bottom.style.opacity, '0.2000');
  }
});

test('reflection brightness stays continuous through repeated crown cycles and seeking', () => {
  const { top, bottom, draw } = fixture();
  let previous = 0;
  for (let t = 0; t < 10500 * 6; t += 8) {
    draw(t % 10500, 500, 6300, false);
    const opacity = Number(bottom.style.opacity);
    if (t) assert.ok(Math.abs(opacity - previous) < .004);
    const upperEnergy = (Number(top.style.opacity) - .52) / .48;
    assert.ok(Math.abs(opacity - .2 * upperEnergy) < .0001);
    previous = opacity;
  }
  draw(3200, 500, 6300, false);
  const expected = bottom.style.opacity;
  draw(9100, 500, 6300, false);
  draw(3200, 500, 6300, false);
  assert.equal(bottom.style.opacity, expected);
});
