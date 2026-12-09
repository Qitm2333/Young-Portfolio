import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { ORIGINAL, pieceHeight } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const { createVariation, initialVariation, HANGING_VARIATIONS } = await server.ssrLoadModule('/projects/loose-connections/hanging/variations.ts');
const { DEFAULT_PHYSICS } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const { defaultStudyWind, WILLOW_ENDPOINT_MASS } = await server.ssrLoadModule('/projects/loose-connections/hanging/settings.ts');
const { createWillowWind } = await server.ssrLoadModule('/projects/loose-connections/hanging/WillowWind.ts');
const { sampleWind } = await server.ssrLoadModule('/projects/loose-connections/hanging/WindField.ts');
const advance = (s, end, start = 0, wind = 100) => {
  for (let t = start; t < end - 1e-9;) {
    const dt = Math.min(1 / 60, end - t); t += dt;
    s.update(t, dt, wind, 'breeze', 0);
  }
};
const snapshot = s => s.rig.ropes.flatMap(r => r.particles.flatMap(p => [...p.position.toArray(), ...p.velocity.toArray()]));

test('10 Willow uses long varied strands with shared shapes, small cards and continuous cord gaps', () => {
  assert.equal(initialVariation('willow'), 'willow');
  assert.equal(HANGING_VARIATIONS.find(v => v.id === 'willow').number, '10');
  for (const format of ['portrait', 'landscape']) {
    const study = createVariation('willow', format, ORIGINAL, 0);
    study.reset();
    assert.equal(study.strands.length, 9);
    assert.ok(study.rig.cards.length >= 180);
    assert.ok(study.strands.every(s => s.pieces.length >= 17));
    assert.ok(study.rig.cards.every(c => c.piece.size < .62));
    for (const [i, rope] of study.rig.ropes.entries()) {
      const cards = study.rig.cards.filter(c => c.strandIndex === i);
      const gaps = rope.constraints.filter(c => c.kind === 'cord');
      assert.ok(gaps.length > cards.length * 2);
      for (const [j, body] of rope.bodies.entries()) {
        const length = rope.particles[body.top].position.distanceTo(rope.particles[body.bottom].position);
        assert.ok(Math.abs(length - pieceHeight(cards[j].piece) * study.scaleOf(i)) < 1e-6);
      }
    }
  }
});

test('long branches respond to shared wind, preserve paper spans and replay without drift', () => {
  const physics = { ...DEFAULT_PHYSICS, ...defaultStudyWind('willow'), endMass: WILLOW_ENDPOINT_MASS };
  const study = createVariation('willow', 'portrait', ORIGINAL, 0, () => physics);
  study.reset();
  const resting = snapshot(study);
  advance(study, 4);
  const moved = snapshot(study);
  assert.notDeepEqual(moved, resting);
  for (const rope of study.rig.ropes) {
    for (const p of rope.particles) assert.ok(p.position.toArray().every(Number.isFinite));
    for (const c of rope.constraints.filter(c => c.kind === 'paper')) {
      assert.ok(Math.abs(rope.particles[c.a].position.distanceTo(rope.particles[c.b].position) - c.length) < .01);
    }
    const upper = rope.particles[rope.bodies[0].top], lower = rope.particles[rope.bodies.at(-1).bottom];
    assert.ok(lower.position.y < upper.position.y);
    assert.ok(Math.abs(lower.position.x - upper.position.x) > 5);
  }
  study.reset(); advance(study, 4);
  assert.deepEqual(snapshot(study), moved);
  study.update(4, 0, 100, 'breeze', 0);
  assert.deepEqual(snapshot(study), moved);
  physics.windDirect = physics.windTurbulence = 0;
  advance(study, 5, 4, 0);
  assert.ok(study.rig.ropes.every(r => r.particles.every(p => p.position.distanceTo(new Vector3()) < 5000)));
});

test('Willow eddies vary locally and continuously, retaining directional-only and still-air behavior', () => {
  const physics = { ...DEFAULT_PHYSICS, ...defaultStudyWind('willow') };
  const local = createWillowWind(1080);
  const sample = (p, t, strength = 1, settings = physics) => {
    const wind = sampleWind(p, t, 1080, strength, 'breeze', settings, new Vector3());
    return local(p, t, strength, 'breeze', settings, wind);
  };
  const a = new Vector3(-200, 100, 40), b = a.clone().add(new Vector3(100, 0, 0));
  let variance = 0;
  for (let t = 0; t < 8; t += .13) {
    const first = sample(a, t), second = sample(b, t);
    variance += first.distanceToSquared(second);
    assert.ok(first.distanceTo(sample(a, t + 1e-5)) < 1, 'no discontinuous time jumps');
    assert.ok(first.distanceTo(sample(a.clone().addScalar(1e-5), t)) < 1, 'continuous spatial field');
    assert.deepEqual(first, sample(a, t), 'deterministic without advancing a random generator');
  }
  assert.ok(Math.sqrt(variance / 62) > 300, 'neighboring branches feel distinct local gusts');
  assert.equal(sample(a, 4, 0).lengthSq(), 0);
  const directed = { ...physics, windTurbulence: 0 };
  assert.deepEqual(sample(a, 4, 1, directed), sampleWind(a, 4, 1080, 1, 'breeze', directed, new Vector3()));
});

test('Willow opens with prewarmed rope momentum, replays deterministically, and other studies do not prewarm', () => {
  const physics = { ...DEFAULT_PHYSICS, ...defaultStudyWind('willow'), endMass: WILLOW_ENDPOINT_MASS };
  const study = createVariation('willow', 'portrait', ORIGINAL, 0, () => physics);
  study.reset(); const cold = snapshot(study);
  study.warmup(100, 'breeze'); const warm = snapshot(study);
  assert.notDeepEqual(warm, cold);
  const before = study.rig.ropes.flatMap(r => r.particles.map(p => p.position.clone()));
  assert.ok(study.rig.ropes.every(r => r.particles.some(p => p.velocity.length() > 5)), 'every branch already has momentum');
  study.update(1 / 60, 1 / 60, 100, 'breeze', 0);
  study.rig.ropes.flatMap(r => r.particles).forEach((p, i) => {
    assert.ok(p.position.distanceTo(before[i]) < 20, 'pre-roll joins the first playback frame continuously');
  });
  study.reset(); study.warmup(100, 'breeze');
  assert.deepEqual(snapshot(study), warm);
  for (const id of HANGING_VARIATIONS.map(v => v.id).filter(id => id !== 'willow' && id !== 'original')) {
    const other = createVariation(id, 'portrait', ORIGINAL, 0);
    other.reset(); const initial = snapshot(other);
    other.warmup(100, 'breeze');
    assert.deepEqual(snapshot(other), initial, `${id} keeps its original initial state`);
  }
});
