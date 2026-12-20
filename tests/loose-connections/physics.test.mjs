import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { RopeSimulation } = await server.ssrLoadModule('/projects/loose-connections/hanging/RopeSimulation.ts');
const { DEFAULT_PHYSICS, normalizePhysics } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const { ORIGINAL } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const { createVariation } = await server.ssrLoadModule('/projects/loose-connections/hanging/variations.ts');
const zero = new Vector3(), position = object => object.getWorldPosition(new Vector3());
// Analytical pendulum checks use a fixed drag coefficient independently of the artwork preset.
const options = (physics = {}) => ({ gravity: 756, wind: zero, physics: { ...DEFAULT_PHYSICS, damping: .5, ...physics } });
function pendulum(mass = 1) {
  const rope = new RopeSimulation(1080);
  rope.addParticle(zero, 0, 0); rope.addParticle(new Vector3(0, -100, 0), mass, 0, true);
  rope.connect(0, 1, 100, 'cord'); rope.reset(zero); return rope;
}
function advance(study, until, from = 0, dt = 1 / 60) {
  for (let time = from; time < until - 1e-9;) {
    const h = Math.min(dt, until - time); time += h; study.update(time, h, 0, 'breeze', 0, 0);
  }
}
function validate(rope, tolerance = .03) {
  for (const p of rope.particles) assert.ok([...p.position.toArray(), ...p.velocity.toArray()].every(Number.isFinite));
  for (const c of rope.constraints) {
    const distance = rope.particles[c.a].position.distanceTo(rope.particles[c.b].position);
    if (c.kind === 'paper') assert.ok(Math.abs(distance - c.length) < tolerance, 'paper keeps its rigid span');
    if (c.kind === 'cord') assert.ok(distance <= c.length + tolerance, `taut cord ${c.a}-${c.b} length ${distance}, rest ${c.length}`);
  }
}

test('a strong 3D pendulum crosses ninety degrees without an angular stop or energy gain', () => {
  for (const direction of [new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(.6, 0, .8)]) {
    const rope = pendulum(), bob = rope.particles[1];
    rope.impulse(1, direction.clone().multiplyScalar(500), DEFAULT_PHYSICS);
    let peak = 0, energy = .5 * bob.velocity.lengthSq(), previousVelocity = bob.velocity.clone();
    for (let frame = 1; frame <= 2400; frame++) {
      const wasTaut = rope.constraints[0].lambda < 0;
      rope.step(1 / 240, zero, options());
      peak = Math.max(peak, Math.acos(Math.max(-1, Math.min(1, -bob.position.y / 100))));
      const nextEnergy = .5 * bob.velocity.lengthSq() + 756 * (bob.position.y + 100);
      assert.ok(nextEnergy <= energy + .1, 'a stationary support and drag must not add mechanical energy');
      // Retensioning a slack cord can legitimately apply an impulse.
      if (wasTaut && frame < 120) assert.ok(bob.velocity.distanceTo(previousVelocity) < 13, 'a taut swing changes velocity continuously through large angles');
      energy = nextEnergy; previousVelocity.copy(bob.velocity); validate(rope);
    }
    assert.ok(peak > Math.PI / 2, 'a sufficiently strong throw passes through ninety degrees');
    assert.ok(energy < 2000, 'air damping dissipates the swing');
  }
});

test('a descending support permits slack instead of pushing the suspended mass', () => {
  const rope = pendulum(), bob = rope.particles[1];
  for (let frame = 1; frame <= 24; frame++) rope.step(1 / 240, new Vector3(0, -frame * 1.25, 0), options({ stiffness: 0 }));
  assert.ok(bob.position.distanceTo(rope.particles[0].position) < 80);
  assert.ok(Math.abs(bob.velocity.y + 75.6) < 2, 'a slack bob falls freely under gravity');
  assert.equal(rope.constraints[0].lambda, 0, 'slack cord exerts no compression');
  for (let frame = 1; frame <= 480; frame++) { rope.step(1 / 240, new Vector3(0, -30, 0), options()); validate(rope); }
});

test('compliance stretches according to weight while zero compliance remains inextensible', () => {
  const lengths = [];
  for (const mass of [1, 2]) for (const elasticity of [0, 10]) {
    const rope = pendulum(mass);
    for (let frame = 1; frame <= 1200; frame++) rope.step(1 / 120, zero, options({ elasticity, damping: 1.5 }));
    const extension = rope.particles[1].position.length() - 100;
    assert.ok(Math.abs(extension - (elasticity ? mass * 10 : 0)) < .15);
    lengths.push(extension);
  }
  assert.ok(lengths[3] > lengths[1] * 1.9);
});

test('pendulum period follows gravity and length, independently of paper mass or cord stiffness', () => {
  const crossings = [];
  for (const mass of [.25, 4]) for (const stiffness of [0, 2]) {
    const rope = pendulum(mass), bob = rope.particles[1];
    bob.position.set(Math.sin(.1) * 100, -Math.cos(.1) * 100, 0);
    let previous = bob.position.x, crossing;
    for (let frame = 1; frame <= 600; frame++) {
      rope.step(1 / 480, zero, options({ stiffness, damping: .15 }));
      if (previous > 0 && bob.position.x <= 0) { crossing = frame / 480; break; }
      previous = bob.position.x;
    }
    assert.ok(Math.abs(crossing - Math.PI / 2 * Math.sqrt(100 / 756)) < .02);
    crossings.push(crossing);
  }
  assert.ok(Math.max(...crossings) - Math.min(...crossings) < 1 / 480);
});

test('00 dragging bends the chain, preserves slack/tension, then settles and replays', () => {
  for (const format of ['portrait', 'landscape']) {
    const study = createVariation('playground', format, ORIGINAL, 0); study.reset();
    const origin = position(study.mounts[0]);
    const pull = () => study.dragAnchor(origin.clone().add(new Vector3(240, 0, 0)));
    pull(); advance(study, .2);
    const offsets = study.rig.pivots.map(p => position(p).x - position(study.mounts[0]).x);
    assert.ok(offsets[0] < -1 && offsets.at(-1) < offsets[0] * 1.3, 'the lower forms initially lag farther behind');
    const directions = study.rig.ropes[0].bodies.map(body => {
      const r = study.rig.ropes[0]; return r.particles[body.bottom].position.clone().sub(r.particles[body.top].position).normalize();
    });
    assert.ok(directions.some(dir => dir.distanceTo(directions[0]) > .2), 'the chain bends instead of acting as a steel rod');
    const first = study.rig.ropes[0].particles.map(p => p.position.toArray());
    study.update(.2, 0, 0, 'breeze', 0, 0);
    assert.deepEqual(study.rig.ropes[0].particles.map(p => p.position.toArray()), first, 'pause freezes simulation');
    let swingPast = 0;
    for (let f = 13; f <= 240; f++) {
      study.update(f / 60, 1 / 60, 0, 'breeze', 0, 0); validate(study.rig.ropes[0]);
      swingPast = Math.max(swingPast, position(study.rig.pivots.at(-1)).x - position(study.mounts[0]).x);
    }
    assert.ok(swingPast > 40, 'the lower forms overshoot after the support stops');
    advance(study, 55, 4);
    assert.ok(study.rig.ropes[0].particles.every(p => p.velocity.length() < .03), 'including the light cord nodes and endpoint, all motion settles');
    study.reset(); pull(); advance(study, .2);
    assert.deepEqual(study.rig.ropes[0].particles.map(p => p.position.toArray()), first);
  }
});

test('large 00 throws stay stable at the shared parameter extremes and different frame rates', () => {
  const profiles = [
    { inertia: .25, stiffness: 0, damping: .15, gravity: .25, elasticity: 0, endMass: .25, tailDamping: .2 },
    { inertia: 4, stiffness: 20, damping: 1.5, gravity: 2, elasticity: 0, endMass: 10, tailDamping: 1.2 },
    { inertia: 4, stiffness: .5, damping: .15, gravity: 2, elasticity: 20, tailDamping: .2 },
  ];
  for (const physics of profiles) for (const dt of [1 / 120, 1 / 30, .08]) {
    const study = createVariation('playground', 'portrait', ORIGINAL, 0, () => physics); study.reset();
    for (let f = 1; f <= Math.ceil(6 / dt); f++) {
      if (f * dt < 2) study.dragAnchor(new Vector3(Math.sin(f * dt * 9) * 340, 280 + Math.cos(f * dt * 7) * 120, 0));
      study.update(f * dt, dt, 0, 'breeze', 0, 0);
      if (!physics.elasticity) validate(study.rig.ropes[0], .15);
      for (const p of study.rig.ropes[0].particles) assert.ok([...p.position.toArray(), ...p.velocity.toArray()].every(Number.isFinite));
    }
  }
});

test('endpoint weight changes live impulse and wind response without resetting the rope or resizing the ball', () => {
  const physics = { ...DEFAULT_PHYSICS, endMass: 1 };
  const study = createVariation('playground', 'portrait', ORIGINAL, 0, () => physics); study.reset();
  const rope = study.rig.ropes[0], index = rope.tail.at(-1), tip = rope.particles[index];
  const size = study.rig.tassels[0].tip.getWorldScale(new Vector3()).toArray();
  const baseMass = tip.mass, impulse = new Vector3(1, 0, 0);
  const positions = rope.particles.map(p => p.position.toArray());
  rope.impulse(index, impulse, physics);
  const initialVelocity = tip.velocity.clone();
  physics.endMass = 4;
  study.update(0, 0, 0, 'breeze', 0, 0);
  assert.equal(study.rig.ropes[0], rope, 'changing mass reuses the active solver');
  assert.deepEqual(rope.particles.map(p => p.position.toArray()), positions);
  assert.deepEqual(tip.velocity.toArray(), initialVelocity.toArray(), 'changing the control does not reset motion');
  rope.impulse(index, impulse, physics);
  assert.ok(tip.velocity.clone().sub(initialVelocity).distanceTo(initialVelocity.clone().multiplyScalar(.25)) < 1e-10);
  assert.equal(tip.mass, baseMass, 'the saved reference mass is not compounded');
  assert.deepEqual(study.rig.tassels[0].tip.getWorldScale(new Vector3()).toArray(), size);
  assert.equal(normalizePhysics({ endMass: -1 }).endMass, .25);
  assert.equal(normalizePhysics({ endMass: 100 }).endMass, 10);
  assert.equal(normalizePhysics({}).endMass, 8, 'missing settings use the approved default weight');

  const speeds = [];
  for (const endMass of [.25, 10]) {
    const isolated = new RopeSimulation(1080);
    isolated.addParticle(zero, 0, 0);
    const endpoint = isolated.addParticle(zero, baseMass, .0015);
    isolated.particles[endpoint].endpoint = true;
    isolated.reset(zero);
    isolated.step(1 / 60, zero, { ...options({ endMass }), gravity: 0, wind: new Vector3(100, 0, 0) });
    speeds.push(isolated.particles[endpoint].velocity.x);
  }
  assert.ok(speeds[0] > speeds[1] * 35, 'the same air force accelerates a heavier endpoint less');
});

test('each hanging study identifies one independently weighted endpoint per active cord', () => {
  for (const id of ['playground', 'depth', 'below', 'oblique', 'balance', 'close', 'grow', 'entrance']) {
    const study = createVariation(id, 'portrait', ORIGINAL, 0); study.reset();
    for (const rope of study.rig.ropes) {
      assert.equal(rope.particles.filter(p => p.endpoint).length, 1, id);
      assert.equal(rope.particles[rope.tail.at(-1)].endpoint, true, id);
      assert.equal(rope.particles[rope.tail.at(-1)].paper, false, id);
    }
  }
});

test('high cord stiffness resists folding at paper attachments, including with heavy paper', () => {
  // Keep load and drag fixed: this isolates bending from changes to the default preset.
  for (const profile of [
    { gravity: 1, damping: .5, tailDamping: .55, endMass: 1 },
    { inertia: 4, gravity: 2, damping: 1.5, tailDamping: 1.2, endMass: 1 },
  ]) {
    const folds = [];
    for (const stiffness of [0, 20]) {
      const physics = { ...DEFAULT_PHYSICS, ...profile, stiffness };
      const study = createVariation('playground', 'portrait', ORIGINAL, 0, () => physics); study.reset();
      const origin = position(study.mounts[0]); let folding = 0;
      for (let frame = 1; frame <= 240; frame++) {
        if (frame < 90) study.dragAnchor(origin.clone().add(new Vector3(Math.sin(frame / 60 * 7) * 250, 0, 0)));
        study.update(frame / 60, 1 / 60, 0, 'breeze', 0, 0);
        const rope = study.rig.ropes[0]; validate(rope);
        const directions = rope.constraints.filter(c => c.kind !== 'bend').map(c => rope.particles[c.b].position.clone().sub(rope.particles[c.a].position).normalize());
        for (let i = 1; i < directions.length; i++) folding += directions[i - 1].angleTo(directions[i]) ** 2;
      }
      folds.push(folding);
    }
    assert.ok(folds[1] < folds[0] * .9, 'the firm setting must noticeably reduce folding under the same support motion');
  }
});

test('the shared particle solver is consistent across 30, 60 and 120 fps', () => {
  const samples = [];
  for (const dt of [1 / 30, 1 / 60, 1 / 120]) {
    const rope = pendulum(); rope.impulse(1, new Vector3(120, 0, 80), DEFAULT_PHYSICS);
    for (let f = 1; f <= Math.round(3 / dt); f++) rope.step(dt, zero, options());
    samples.push(rope.particles[1].position.clone());
  }
  assert.ok(samples.every(p => p.distanceTo(samples[0]) < .01));
  assert.deepEqual(normalizePhysics({ inertia: 0, elasticity: 500, gravity: -10, damping: Infinity }), { ...DEFAULT_PHYSICS, inertia: .25, elasticity: 20, gravity: .25 });
});
