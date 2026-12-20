import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { GrowthSimulation, DEFAULT_GROWTH, MAX_FORMS } = await server.ssrLoadModule('/projects/loose-connections/free/GrowthSimulation.ts');
const advance = (simulation, seconds, settings = DEFAULT_GROWTH) => {
  for (let i = 0; i < Math.round(seconds * 120); i++) simulation.step(1 / 120, settings);
};
const snapshot = simulation => simulation.bodies.map(body => ({ ...body, piece: { ...body.piece } }));

test('one centered form scales in before the first reproduction', () => {
  const s = new GrowthSimulation('portrait');
  assert.equal(s.bodies.length, 1);
  assert.equal(s.bodies[0].size, 0);
  assert.equal(s.bodies[0].x, s.width / 2);
  advance(s, .05);
  assert.ok(s.bodies[0].size > 0 && s.bodies[0].size < 1);
  advance(s, .75);
  assert.ok(Math.abs(s.bodies[0].size - 1) < .005);
  assert.equal(s.bodies.length, 1);
  advance(s, .3);
  assert.equal(s.bodies.length, 2);
  const child = s.bodies[1], parent = s.bodies[child.parent];
  const initialDistance = Math.hypot(child.x - parent.x, child.y - parent.y);
  assert.ok(child.size > 0 && child.size < 1);
  advance(s, .25);
  assert.ok(child.size > .98);
  assert.ok(Math.hypot(child.x - parent.x, child.y - parent.y) > initialDistance);
});

test('replay and different display frame rates reproduce the same colony', () => {
  const a = new GrowthSimulation('landscape', 4), b = new GrowthSimulation('landscape', 4);
  advance(a, 9);
  for (let i = 0; i < 9 * 30; i++) b.step(1 / 30, DEFAULT_GROWTH);
  assert.deepEqual(snapshot(a), snapshot(b));
  const before = snapshot(a);
  a.reset(); advance(a, 9);
  assert.deepEqual(snapshot(a), before);
  a.step(0, DEFAULT_GROWTH);
  assert.deepEqual(snapshot(a), before);
});

test('rate changes reproduction and attraction brings a displaced colony back inward', () => {
  const slow = new GrowthSimulation('portrait'), fast = new GrowthSimulation('portrait');
  advance(slow, 6, { ...DEFAULT_GROWTH, rate: .2 });
  advance(fast, 6, { ...DEFAULT_GROWTH, rate: 3 });
  assert.ok(fast.bodies.length > slow.bodies.length * 3);
  const calm = new GrowthSimulation('portrait'), pulled = new GrowthSimulation('portrait');
  calm.bodies[0].x += 100; pulled.bodies[0].x += 100;
  advance(calm, .5, { ...DEFAULT_GROWTH, attraction: 0 });
  advance(pulled, .5, { ...DEFAULT_GROWTH, attraction: 100 });
  assert.equal(calm.bodies[0].x, calm.width / 2 + 100);
  assert.ok(pulled.bodies[0].x < calm.bodies[0].x - 5);
});

test('growth fills both formats, remains bounded and responds to a surface swipe', () => {
  for (const format of ['portrait', 'landscape']) {
    const s = new GrowthSimulation(format);
    for (let i = 0; i < 80 * 120 && s.phase === 'growing'; i++) s.step(1 / 120, DEFAULT_GROWTH);
    assert.ok(s.bodies.length > 90 && s.bodies.length <= MAX_FORMS);
    assert.ok(Math.max(...s.bodies.map(b => b.x)) - Math.min(...s.bodies.map(b => b.x)) > s.width * .65);
    assert.ok(Math.max(...s.bodies.map(b => b.y)) - Math.min(...s.bodies.map(b => b.y)) > s.height * .65);
    for (const body of s.bodies) {
      for (const key of ['x', 'y', 'vx', 'vy', 'angle', 'size', 'squashX', 'squashY']) assert.ok(Number.isFinite(body[key]), key);
      assert.ok(body.x > s.bounds.inset * .7 && body.x < s.width - s.bounds.inset * .7);
      assert.ok(body.y > s.bounds.inset * .7 && body.y < s.height - s.bounds.inset * .7);
      assert.ok(Math.abs(body.squashX) < .3 && Math.abs(body.squashY) < .3);
    }
    const body = s.bodies[Math.floor(s.bodies.length / 2)], vx = body.vx;
    s.stir(body.x, body.y, 20, 0);
    assert.ok(body.vx > vx + 50);
    advance(s, 2);
    assert.ok(s.bodies.every(b => Number.isFinite(b.x) && Number.isFinite(b.y)));
  }
});

test('a full rounded container contracts to zero and starts again from one centered form', () => {
  const s = new GrowthSimulation('portrait');
  const settings = { ...DEFAULT_GROWTH, rate: 3 };
  for (let i = 0; i < 60 * 120 && s.phase !== 'contracting'; i++) s.step(1 / 120, settings);
  assert.equal(s.phase, 'contracting');
  const count = s.bodies.length, start = s.time;
  const radii = s.bodies.map(b => b.radius);
  advance(s, .4, settings);
  assert.ok(s.containerScale < 1 && s.containerScale > .8);
  assert.ok(s.bodies.every(b => Math.abs(b.size - 1) < .01), 'walls move without scaling all forms');
  assert.deepEqual(s.bodies.map(b => b.radius), radii);
  let previous = s.containerScale, minimum = 1;
  while (s.cycle === 0) {
    s.step(1 / 120, settings);
    if (s.cycle === 0) {
      assert.ok(s.containerScale <= previous);
      previous = s.containerScale;
      minimum = Math.min(minimum, previous);
      assert.equal(s.bodies.length, count);
    }
  }
  assert.ok(minimum < .035);
  assert.ok(s.time > start + .85);
  assert.equal(s.bodies.length, 1);
  assert.equal(s.bodies[0].x, s.width / 2);
  assert.equal(s.bodies[0].y, s.height / 2);
  assert.equal(s.bodies[0].size, 0);
  assert.equal(s.containerScale, 1);
  advance(s, .2, settings);
  assert.ok(s.bodies[0].size > .9);
  const snapshotAfterLoop = snapshot(s), elapsed = s.time;
  s.reset(); advance(s, elapsed, settings);
  assert.deepEqual(snapshot(s), snapshotAfterLoop);
});

test('fullness holds for two seconds before an accelerating inward contraction', () => {
  const s = new GrowthSimulation('landscape'), settings = { ...DEFAULT_GROWTH, rate: 3 };
  while (s.phase === 'growing') s.step(1 / 120, settings);
  const fullTime = s.time, count = s.bodies.length;
  advance(s, 1.95, settings);
  assert.equal(s.phase, 'settling');
  assert.equal(s.bodies.length, count);
  assert.equal(s.containerScale, 1);
  while (s.phase === 'settling') s.step(1 / 120, settings);
  assert.ok(s.time - fullTime >= 1.99);
  const scales = [s.containerScale];
  for (let i = 0; i < 4; i++) { advance(s, .2, settings); scales.push(s.containerScale); }
  for (let i = 2; i < scales.length; i++) {
    assert.ok(scales[i - 1] - scales[i] > scales[i - 2] - scales[i - 1]);
  }
});

test('maximum density keeps reproducing well beyond the previous full colony', () => {
  for (const format of ['portrait', 'landscape']) {
    const low = new GrowthSimulation(format), high = new GrowthSimulation(format);
    const settings = { ...DEFAULT_GROWTH, rate: 3, attraction: 100, softness: 100 };
    while (low.phase === 'growing') low.step(1 / 120, { ...settings, density: 0 });
    while (high.phase === 'growing') high.step(1 / 120, { ...settings, density: 100 });
    assert.ok(high.bodies.length >= 170);
    assert.ok(high.bodies.length > low.bodies.length * 2);
  }
});

test('an edge contact settles without a wall kick or repeated rebounds', () => {
  const s = new GrowthSimulation('portrait');
  const body = s.bodies[0], settings = { ...DEFAULT_GROWTH, rate: .2, attraction: 0, softness: 0 };
  advance(s, .8, settings);
  body.angle = body.spin = 0;
  body.x = s.bounds.inset + body.radius * .5;
  body.vx = -100;
  s.step(1 / 120, settings);
  const contactX = body.x;
  assert.ok(body.vx >= -1e-7 && body.vx <= 1e-7, 'outward motion is removed without an inward bounce');
  advance(s, .15, settings);
  assert.ok(Math.abs(body.x - contactX) < .05, 'contact stays still');
});

test('dense moving-wall contacts remain contained throughout contraction', () => {
  for (const format of ['portrait', 'landscape']) {
    const s = new GrowthSimulation(format), settings = { ...DEFAULT_GROWTH, rate: 3, density: 100, attraction: 100, softness: 100 };
    while (s.phase !== 'contracting') s.step(1 / 120, settings);
    for (let frame = 0; frame < 100 && s.cycle === 0; frame++) {
      s.step(1 / 120, settings);
      for (const body of s.bodies) {
        assert.ok(Number.isFinite(body.x) && Number.isFinite(body.vx));
        assert.ok(Math.abs(body.x - s.width / 2) < s.bounds.width * s.containerScale / 2 + .1);
        assert.ok(Math.abs(body.y - s.height / 2) < s.bounds.height * s.containerScale / 2 + .1);
      }
    }
  }
});

test('letter births are sparse, repeatable and reset with the colony', () => {
  const settings = { ...DEFAULT_GROWTH, rate: 3 };
  for (const format of ['portrait', 'landscape']) {
    const colony = new GrowthSimulation(format, 0, true);
    let ticks = 0;
    while (colony.bodies.length < 41 && ticks < 2400) {
      colony.step(1 / 120, settings);
      ticks++;
    }
    const letters = colony.bodies.filter(b => b.accent);
    assert.equal(letters.map(b => b.accent.letter).join(''), 'LOOSE');
    assert.ok(letters.every(b => b.parent >= 0 && b.radius > .075 * colony.unit));
    const first = snapshot(colony);
    colony.reset();
    advance(colony, ticks / 120, settings);
    assert.deepEqual(snapshot(colony), first);
    for (let i = 0; i < 3600 && !colony.cycle; i++) colony.step(1 / 120, settings);
    assert.equal(colony.cycle, 1);
    assert.equal(colony.bodies.length, 1);
    assert.equal(colony.bodies[0].accent, undefined);
  }
});
