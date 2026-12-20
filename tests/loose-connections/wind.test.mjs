import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { sampleWind, addRadialWind } = await server.ssrLoadModule('/projects/loose-connections/hanging/WindField.ts');
const { SurfaceSwipe } = await server.ssrLoadModule('/projects/loose-connections/hanging/SurfaceSwipe.ts');
const { DEFAULT_PHYSICS, normalizePhysics } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const { createVariation } = await server.ssrLoadModule('/projects/loose-connections/hanging/variations.ts');
const { ORIGINAL } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const sample = (point, time, settings = {}, strength = 1) => sampleWind(point, time, 1080, strength, 'breeze', { ...DEFAULT_PHYSICS, ...settings }, new Vector3());

test('radial air points outward on both sides, scales with speed, and never adds lift or flips when reversing', () => {
  const center = new Vector3(30, 400, -50), point = center.clone().add(new Vector3(200, -300, 100));
  const radial = (point, speed, strength = 1) => addRadialWind(point, center, 1080, speed, strength, 1, new Vector3());
  const air = radial(point, .3);
  assert.equal(air.y, 0);
  assert.ok(air.dot(point.clone().sub(center)) > 0);
  assert.ok(radial(center.clone().multiplyScalar(2).sub(point), .3).add(air).length() < 1e-9);
  assert.deepEqual(radial(point, -.3).toArray(), air.toArray());
  assert.ok(radial(point, .6).distanceTo(air.clone().multiplyScalar(2)) < 1e-9);
  assert.deepEqual(radial(point, 0).toArray(), [0, 0, 0]);
  assert.deepEqual(radial(point, .3, 0).toArray(), [0, 0, 0]);
  assert.deepEqual(radial(center, .3).toArray(), [0, 0, 0]);
  assert.ok(radial(center.clone().add(new Vector3(.001, -500, 0)), .3).length() < .01, 'flow stays continuous at the center');
});

test('03 radial air opens both rings through drag while preserving rigid forms, then settles after braking', () => {
  const simulate = (gain, spin, wind = 100) => {
    const physics = { ...DEFAULT_PHYSICS, windRadial: gain, windTurbulence: 0, windDirect: 0 };
    const study = createVariation('below', 'portrait', ORIGINAL, 0, () => physics); study.reset();
    for (let f = 1; f <= 600; f++) study.update(f / 60, 1 / 60, wind, 'breeze', 0, spin);
    return study;
  };
  const spread = study => study.rig.ropes.map(rope => {
    const anchor = rope.particles[0].position, radial = new Vector3(anchor.x, 0, anchor.z).normalize();
    return rope.particles[rope.bodies.at(-1).bottom].position.clone().sub(anchor).dot(radial);
  });
  const natural = spread(simulate(0, 10)), outward = simulate(100, 10), reverse = spread(simulate(100, -10));
  spread(outward).forEach((value, i) => {
    assert.ok(value > natural[i] + 25, `strand ${i}: air opens inner and outer rings beyond natural centrifugal motion`);
    assert.ok(Math.abs(value - reverse[i]) < .001, 'reverse rotation still blows outward');
  });
  assert.ok(outward.rig.states.every(state => Math.abs(state.yaw) < 1e-10), 'steady centerline radial air must not invent a once-per-orbit self-twist');
  for (const rope of outward.rig.ropes) for (const body of rope.bodies) {
    const span = rope.constraints.find(c => c.kind === 'paper' && c.a === body.top);
    assert.ok(Math.abs(rope.particles[body.top].position.distanceTo(rope.particles[body.bottom].position) - span.length) < .01);
  }
  // Keep the wind on: stopping the support must itself fade radial air away.
  for (let f = 601; f <= 3000; f++) outward.update(f / 60, 1 / 60, 100, 'breeze', 0, 0);
  assert.ok(spread(outward).every(value => Math.abs(value) < .1), 'cords return to hanging vertically without disabling the wind');
  assert.ok(outward.rig.ropes.every(rope => rope.particles.every(p => p.velocity.length() < .1)));
});

test('directional air is steady and follows horizontal, depth and elevation controls', () => {
  for (const angle of [0, 90, 180, -90]) for (const elevation of [-60, 0, 60]) {
    const settings = { windTurbulence: 0, windDirect: 65, windAzimuth: angle, windElevation: elevation };
    const expected = new Vector3(Math.cos(angle * Math.PI / 180) * Math.cos(elevation * Math.PI / 180), Math.sin(elevation * Math.PI / 180), Math.sin(angle * Math.PI / 180) * Math.cos(elevation * Math.PI / 180)).multiplyScalar(1080 * 2 * .65);
    assert.ok(sample(new Vector3(10, 200, -400), 50, settings).distanceTo(expected) < 1e-7);
    assert.deepEqual(sample(new Vector3(), 0, settings).toArray(), sample(new Vector3(100, -700, 800), 123, settings).toArray());
  }
});

test('turbulence is continuous, spatially varying and deterministically replayable', () => {
  const point = new Vector3(150, 320, -50), wind = sample(point, 5);
  assert.deepEqual(sample(point, 5).toArray(), wind.toArray());
  assert.ok(wind.distanceTo(sample(point.clone().addScalar(.01), 5.00001)) < .5, 'nearby samples must not jump randomly');
  assert.ok(wind.distanceTo(sample(point.clone().add(new Vector3(350, -200, 150)), 5)) > 50, 'different parts of the rope see different air');
  assert.ok(wind.distanceTo(sample(point, 9)) > 50, 'the field changes over time');
  assert.ok(wind.distanceTo(sample(point, 5, { windScale: .25 })) > 50);
  assert.ok(wind.distanceTo(sample(point, 5, { windRate: 1 })) > 50);
});

test('the coherent eddy field is divergence free, including when directional wind advects it', () => {
  const settings = { windDirect: 80, windAzimuth: 45, windElevation: 30 }, h = .01;
  for (let i = 0; i < 12; i++) {
    const point = new Vector3(i * 73, 320 - i * 54, -i * 40); let divergence = 0;
    for (const axis of ['x', 'y', 'z']) {
      const before = point.clone(), after = point.clone(); before[axis] -= h; after[axis] += h;
      divergence += (sample(after, i * .7, settings)[axis] - sample(before, i * .7, settings)[axis]) / (2 * h);
    }
    assert.ok(Math.abs(divergence) < 1e-6, 'eddies must not systematically inflate every hanging cord outward');
  }
});

test('zero wind clears all flow and reducing strength scales both components together', () => {
  const settings = { windDirect: 70, windTurbulence: 55 }, point = new Vector3(300, -50, 90);
  assert.deepEqual(sample(point, 4, settings, 0).toArray(), [0, 0, 0]);
  assert.ok(sample(point, 4, settings, .5).distanceTo(sample(point, 4, settings).multiplyScalar(.5)) < 1e-9);
  const target = new Vector3(100, 200, 300);
  sampleWind(point, 10, 1080, 1, 'breeze', { ...DEFAULT_PHYSICS, windDirect: 0, windTurbulence: 0 }, target);
  assert.deepEqual(target.toArray(), [0, 0, 0]);
  assert.equal(normalizePhysics({ windDirect: 200, windScale: -1 }).windDirect, 100);
  assert.equal(normalizePhysics({ windDirect: 200, windScale: -1 }).windScale, .25);
});

test('directed wind drives a real downwind lean, reverses direction and settles after switching off', () => {
  for (const angle of [0, 180]) {
    const settings = { ...DEFAULT_PHYSICS, windTurbulence: 0, windDirect: 65, windAzimuth: angle };
    const study = createVariation('playground', 'portrait', ORIGINAL, 0, () => settings); study.reset();
    const sign = angle ? -1 : 1;
    for (let frame = 1; frame <= 720; frame++) study.update(frame / 60, 1 / 60, 100, 'breeze', 0, 0);
    const rope = study.rig.ropes[0], end = rope.particles[rope.bodies.at(-1).bottom];
    const offset = end.position.clone().sub(rope.particles[0].position);
    assert.ok(Math.atan2(offset.x * sign, -offset.y) > Math.PI / 36,
      'steady flow must lean the hanging chain at least five degrees downwind under the shared default weight and gravity');
    for (let frame = 721; frame <= 3600; frame++) study.update(frame / 60, 1 / 60, 0, 'breeze', 0, 0);
    assert.ok(rope.particles.every(p => p.velocity.length() < .03));
  }
});

test('a swipe beginning on blank canvas hits a small form even between pointer events', () => {
  const hit = (x, y) => x >= 100 && x <= 112 && y >= 45 && y <= 55 ? 3 : undefined, calls = [];
  const swipe = new SurfaceSwipe(0, 50, hit);
  swipe.move(240, 50, hit, (...args) => calls.push(args));
  assert.equal(swipe.index, undefined); assert.equal(swipe.moved, true);
  assert.equal(calls.length, 1); assert.equal(calls[0][0], 3);
  assert.ok(calls[0][1] >= 12 && calls[0][1] <= 18, 'impulse follows contact length rather than the entire empty sweep');
});

test('holding a form preserves the established drag response outside its silhouette', () => {
  const hit = x => x < 30 ? 2 : undefined, calls = [], swipe = new SurfaceSwipe(15, 50, hit);
  swipe.move(150, 70, hit, (...args) => calls.push(args));
  assert.deepEqual(calls, [[2, 135, 20]]);
});

test('a path can brush several forms while a click and empty sweep add no impulse', () => {
  const hit = x => x > 40 && x < 70 ? 1 : x > 120 && x < 150 ? 2 : undefined;
  const calls = [], swipe = new SurfaceSwipe(0, 20, hit);
  swipe.move(200, 20, hit, (...args) => calls.push(args));
  assert.deepEqual(calls.map(call => call[0]), [1, 2]);
  const click = new SurfaceSwipe(50, 20, hit);
  click.move(52, 21, hit, () => assert.fail('a click must not impart a swipe')); assert.equal(click.moved, false);
  new SurfaceSwipe(250, 20, hit).move(500, 20, hit, () => assert.fail('empty space must not impart a force'));
});
