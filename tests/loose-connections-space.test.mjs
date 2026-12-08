import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Group, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { ORIGINAL } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const { createHangingRig } = await server.ssrLoadModule('/projects/loose-connections/hanging-space.ts');
const { DEFAULT_PHYSICS } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const position = object => object.getWorldPosition(new Vector3());
function check(rig, tolerance = .03) {
  for (const rope of rig.ropes) for (const c of rope.constraints) {
    const distance = rope.particles[c.a].position.distanceTo(rope.particles[c.b].position);
    if (c.kind === 'paper') assert.ok(Math.abs(distance - c.length) < tolerance);
    if (c.kind === 'cord') assert.ok(distance < c.length + tolerance);
  }
}

test('zero wind preserves the original five-strand composition, with no numerical sag', () => {
  for (const format of ['portrait', 'landscape']) {
    const rig = createHangingRig(format, ORIGINAL, 10), rest = rig.pivots.map(position);
    for (let frame = 1; frame <= 120; frame++) rig.step(frame / 60, 1 / 60, 0, 'breeze');
    rig.pivots.forEach((pivot, i) => assert.ok(position(pivot).distanceTo(rest[i]) < 1e-7)); check(rig);
  }
});

test('wind leaves anchors fixed and produces greater accumulated movement at the bottom', () => {
  for (const format of ['portrait', 'landscape']) for (const mode of ['breeze', 'wave', 'breathe']) {
    const rig = createHangingRig(format, ORIGINAL, 10), anchors = rig.roots.map(position), rest = rig.pivots.map(position);
    const travel = rest.map(() => 0);
    for (let frame = 1; frame <= 900; frame++) {
      rig.step(frame / 60, 1 / 60, 70, mode);
      rig.pivots.forEach((pivot, i) => { travel[i] += position(pivot).distanceToSquared(rest[i]); });
      if (frame % 60 === 0) check(rig);
    }
    rig.roots.forEach((root, i) => assert.ok(position(root).distanceTo(anchors[i]) < 1e-9));
    for (let strand = 0; strand < ORIGINAL.length; strand++) {
      const indices = rig.cards.flatMap((card, i) => card.strandIndex === strand ? [i] : []);
      assert.ok(travel[indices.at(-1)] > travel[indices[0]] * 2);
    }
  }
});

test('a camera-relative pluck bends locally from front, below and oblique views', () => {
  for (const view of [new Vector3(0, 0, 1000), new Vector3(0, -1000, 0), new Vector3(0, -600, 1000)]) {
    const rig = createHangingRig('portrait', ORIGINAL, 0), mount = new Group();
    mount.rotation.y = 1.2; mount.add(rig.roots[0]); rig.step(0, 0, 0, 'breeze');
    const camera = new PerspectiveCamera(); camera.position.copy(view); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
    const indices = rig.cards.flatMap((card, i) => card.strandIndex === 0 ? [i] : []), picked = indices[1], before = rig.pivots.map(position);
    rig.pluckFromView(picked, 15, 0, camera); rig.step(1 / 120, 1 / 120, 0, 'breeze');
    const offsets = indices.map(i => position(rig.pivots[i]).distanceTo(before[i]));
    assert.ok(offsets[1] > offsets[0] * 4 && offsets[1] > offsets.at(-1) * 4);
    const right = new Vector3(1, 0, 0).applyQuaternion(camera.getWorldQuaternion(new Quaternion()));
    assert.ok(position(rig.pivots[picked]).sub(before[picked]).dot(right) > .1);
    assert.ok(rig.cards.every((card, i) => card.strandIndex === 0 || position(rig.pivots[i]).distanceTo(before[i]) < 1e-8));
    check(rig);
  }
});

test('the endpoint outweighs the light cord and the entire tail settles without perpetual jitter', () => {
  const rig = createHangingRig('portrait', ORIGINAL, 10); rig.step(0, 0, 0, 'breeze');
  for (const rope of rig.ropes) {
    const last = rope.tail.at(-1), tip = rope.particles[last];
    assert.ok(tip.mass > rope.particles[last - 1].mass * 5, 'endpoint is a small weight on a light cord');
    assert.ok(tip.mass < rope.particles[rope.bodies.at(-1).bottom].mass, 'the endpoint is lighter than a paper form');
  }
  for (let frame = 1; frame <= 360; frame++) {
    if (frame < 20) rig.pluck(rig.tassels[0].index, .4, .8);
    rig.step(frame / 60, 1 / 60, 70, 'breeze'); check(rig);
  }
  assert.ok(rig.tassels[0].states.some(state => Math.abs(state.roll - rig.tassels[0].states[0].roll) > .001));
  for (let frame = 361; frame <= 3600; frame++) rig.step(frame / 60, 1 / 60, 0, 'breeze');
  assert.ok(rig.ropes.every(rope => rope.particles.every(p => p.velocity.length() < .005)));
});

test('changing rise moves the support without erasing the rope’s momentum', () => {
  const rig = createHangingRig('landscape', ORIGINAL, 0);
  for (let frame = 1; frame <= 120; frame++) rig.step(frame / 60, 1 / 60, 55, 'wave');
  const anchors = rig.roots.map(position), velocities = rig.ropes.flatMap(r => r.particles.map(p => p.velocity.toArray()));
  rig.place(100);
  assert.ok(rig.roots.some((root, i) => position(root).distanceTo(anchors[i]) > 1));
  assert.deepEqual(rig.ropes.flatMap(r => r.particles.map(p => p.velocity.toArray())), velocities);
});

test('mass changes take effect live while the gravity pendulum remains free to move', () => {
  let physics = { ...DEFAULT_PHYSICS, inertia: 1 };
  const rig = createHangingRig('portrait', ORIGINAL, 0, () => physics); rig.step(0, 0, 0, 'breeze');
  rig.pluck(1, .2, .8);
  const body = rig.ropes[0].bodies[1], velocity = rig.ropes[0].particles[body.top].velocity.clone();
  rig.reset(); physics = { ...physics, inertia: 4 }; rig.step(0, 0, 0, 'breeze'); rig.pluck(1, .2, .8);
  assert.ok(rig.ropes[0].particles[body.top].velocity.distanceTo(velocity.multiplyScalar(.25)) < 1e-8);
  for (let frame = 1; frame <= 600; frame++) { rig.step(frame * .07, .07, 100, 'wave'); check(rig); }
  assert.ok(rig.states.every(state => Object.values(state).every(Number.isFinite)));
});
