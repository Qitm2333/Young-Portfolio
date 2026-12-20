import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { prepareFold, foldStrokes } = await server.ssrLoadModule('/projects/torras-little-ice/christmas-edition/fold.tsx');
const { createColumnRowScore } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/ColumnEdition.tsx');
const { columnCubeOutline } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/columnCube.ts');
const { createCubeCoast, openingSpin, returnAngularSpeed, CUBE_OPEN_SPIN_DURATION } = await server.ssrLoadModule('/projects/torras-little-ice/playground/cubeSpin.ts');

class Node {
  attributes = new Map();
  getAttribute(key) { return this.attributes.get(key); }
  setAttribute(key, value) { this.attributes.set(key, value); }
}
class Text extends Node {
  constructor(width) { super(); this.width = width; }
  getComputedTextLength() { return this.width; }
}
const previousText = globalThis.SVGTextElement;
globalThis.SVGTextElement = Text;
after(() => {
  if (previousText === undefined) delete globalThis.SVGTextElement;
  else globalThis.SVGTextElement = previousText;
});
function fixture(widths = [250, 280, 300], delay = 160, options = {}) {
  const content = new Node();
  content.children = widths.map(width => new Text(width));
  const nodes = new Map([
    ['.fold-content', content], ['.fold-cube', new Node()], ['.fold-pair', new Node()],
    ['defs path', new Node()], ['rect', new Node()],
  ]);
  const group = { dataset: { delay }, querySelector: selector => nodes.get(selector) ?? null };
  return { paint: prepareFold(group, 10500, 3970, { inertia: 'overprint', ...options }), nodes };
}

test('F preserves its opening beat while adjacent return strokes overlap', () => {
  for (let reading = 0; reading < 3; reading++) {
    const rows = Array.from({ length: 6 }, (_, i) => fixture([200 + i * 18, 310 - i * 11, 270 + i * 9], 160 + i * 390, { closeAt: 6500, returnDuration: 560 }));
    rows.forEach(({ paint }, i) => {
      const cue = paint.timing[reading];
      assert.equal(cue.open, 520 + i * 390);
      assert.equal(cue.close, 6660 + i * 390);
      assert.ok(Math.abs(cue.contact - cue.close - 560) < 1e-9);
      if (i) {
        const previous = rows[i - 1].paint.timing[reading];
        assert.ok(cue.close > previous.close);
        assert.ok(cue.close < previous.contact - 100, 'the next row joins the previous inward stroke');
      }
    });
  }
});

test('retiming retains every spring pose and exposes the same return clock to snow', () => {
  const base = fixture(), extended = fixture(undefined, undefined, { returnDuration: 560 });
  base.paint.timing.forEach((original, i) => {
    const cue = extended.paint.timing[i];
    assert.equal(cue.open, original.open);
    assert.equal(cue.close, original.close);
    for (let p = 0; p <= 1; p += .01) {
      assert.ok(Math.abs(cue.edgeAt('close', p * 560) - original.edgeAt('close', p * (original.contact - original.close))) < 1e-7);
    }
    const wind = foldStrokes(extended.paint.timing)[i];
    assert.equal(wind.close, cue.close);
    assert.ok(Math.abs(wind.inward.at(-1) - cue.edgeAt('close', 560)) < 1e-7);
  });
});

test('F transfers the retimed return velocity into gift coasting and the next opening', () => {
  const width = 280, delay = 160;
  const { paint, nodes } = fixture([width], delay, { returnDuration: 560 });
  const score = createColumnRowScore(width), cue = paint.timing[0], scale = .43;
  const returnScale = 560 / score.sampler.closingContact;
  const travel = score.sampler.frame('open', score.sampler.openDuration).extension * scale;
  const weight = Math.min(1, Math.max(0, travel / 220));
  const speed = returnAngularSpeed(score.sampler.closingSpeed * scale / returnScale, scale);
  const coast = createCubeCoast(speed, .82 - .49 * weight);
  assert.ok(speed < score.coast.speedAt(0), 'a gentler return hands over less angular momentum');
  for (const t of [0, .01, 1, 16, 80, 320]) {
    paint(cue.contact + t, false);
    assert.equal(nodes.get('.fold-pair').getAttribute('visibility'), 'hidden');
    assert.equal(nodes.get('.fold-cube').getAttribute('d'), columnCubeOutline(coast.angleAt(t / 1000)));
  }
  const coastTime = (10500 - (cue.contact - delay)) / 1000;
  const repeat = openingSpin(coast.angleAt(coastTime), coast.speedAt(coastTime), 2 * Math.PI * 4000 / 720, Math.PI / 2);
  for (const t of [0, 1, 40, 160, 359]) {
    paint(10500 + delay + t, false);
    assert.equal(nodes.get('.fold-cube').getAttribute('d'), columnCubeOutline(repeat.angleAt(t / CUBE_OPEN_SPIN_DURATION)));
  }
});

test('other layouts keep the original return duration and measured cues', () => {
  for (const inertia of [undefined, 'overprint', 'inline', 'one-sided']) {
    const { paint } = fixture([220, 320, 410], 160, { inertia });
    [220, 320, 410].forEach((width, i) => {
      const score = createColumnRowScore(width), cue = paint.timing[i];
      assert.equal(cue.close, 160 + score.closeAt + 3970);
      assert.ok(Math.abs(cue.contact - 160 - score.contactAt - 3970) < 1e-9);
      assert.ok(Math.abs(cue.contact - cue.close - score.sampler.closingContact) < 1e-9);
    });
  }
});
