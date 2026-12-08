import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3, Quaternion } from 'three';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { ORIGINAL } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const { createHangingRig } = await server.ssrLoadModule('/projects/loose-connections/hanging-space.ts');
const { CordInteraction } = await server.ssrLoadModule('/projects/loose-connections/hanging/CordInteraction.ts');
const { createVariation, HANGING_VARIATIONS } = await server.ssrLoadModule('/projects/loose-connections/hanging/variations.ts');
const { DEFAULT_PHYSICS, normalizePhysics, supportForce } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const position = object => object.getWorldPosition(new Vector3());
function advance(study, until, from = 0) {
  for (let time = from; time < until - 1e-9;) {
    const dt = Math.min(1 / 60, until - time); time += dt;
    study.update(time, dt, 0, 'breeze', 0, 0);
  }
}
function offsets(study) {
  study.group.updateMatrixWorld(true);
  return study.rig.pivots.map(pivot => position(pivot).x - position(study.mounts[0]).x);
}
function snapshot(study) {
  study.group.updateMatrixWorld(true);
  const values = [];
  study.group.traverse(object => values.push(...object.position.toArray(), ...object.quaternion.toArray(), ...object.scale.toArray()));
  return values;
}

test('a strong swing passes the former angle boundary smoothly and returns under gravity', () => {
  for (const axis of ['pitch', 'roll']) for (const sign of [-1, 1]) {
    const cord = new CordInteraction([100], [1], 756), velocity = `${axis}V`;
    cord.pluck(0, axis === 'pitch' ? 5 * sign : 0, axis === 'roll' ? 5 * sign : 0);
    let peak = 0, largestVelocityChange = 0;
    for (let frame = 1; frame <= 7200; frame++) {
      const before = cord[velocity][0];
      cord.step(1 / 240);
      peak = Math.max(peak, Math.abs(cord[axis][0]));
      largestVelocityChange = Math.max(largestVelocityChange, Math.abs(cord[velocity][0] - before));
    }
    assert.ok(peak > 1.1, 'a strong swing must continue beyond 49 degrees');
    assert.ok(largestVelocityChange < .1, 'velocity must change continuously instead of reversing at an invisible stop');
    assert.ok(Math.abs(cord[axis][0]) < 1e-5 && Math.abs(cord[velocity][0]) < 1e-5, 'gravity and damping settle the swing without a collision');
  }
});

test('another pluck preserves existing momentum instead of clipping every moving link', () => {
  const cord = new CordInteraction([100, 100], [1, 1], 756);
  cord.pluck(0, 0, 10); cord.pluck(0, 0, 10);
  const momentum = cord.rollV.slice();
  assert.ok(momentum[0] > 6, 'repeated pulls must accumulate momentum smoothly');
  cord.pluck(1, 0, .05);
  assert.equal(cord.rollV[0], momentum[0], 'a new gesture on another link must not truncate this link’s velocity');
  assert.ok(cord.rollV[1] > momentum[1] && cord.rollV[1] < momentum[1] + .051, 'a small gesture adds a small impulse even during a strong swing');
  const after = cord.rollV.slice();
  cord.pluck(0, 0, 0);
  assert.deepEqual(cord.rollV, after, 'zero input must leave every link’s momentum unchanged');
});

test('00 top dragging leaves the lower forms behind, rebounds after braking, then settles and rewinds', () => {
  for (const format of ['portrait', 'landscape']) {
    const study = createVariation('playground', format, ORIGINAL, 0);
    study.reset(); const rest = snapshot(study), anchor = position(study.mounts[0]);
    const pull = () => study.dragAnchor(anchor.clone().add(new Vector3(240, 0, 0)));
    pull(); advance(study, .2);
    const lag = offsets(study);
    assert.ok(position(study.mounts[0]).x > 100, 'the top handle follows the pointer');
    assert.ok(lag[0] < -1 && lag.at(-1) < lag[0] * 1.1, 'the lower end lags further behind the moving top');
    const directions = study.rig.pivots.map(pivot => position(pivot).sub(position(pivot.parent)).normalize());
    assert.ok(directions.some(direction => direction.distanceTo(directions[0]) > .15), 'adjacent links must bend differently instead of forming a rigid rod');
    const moving = snapshot(study);
    study.update(.2, 0, 0, 'breeze', 0, 0);
    assert.deepEqual(snapshot(study), moving, 'paused physics must hold still');
    advance(study, 1, .2);
    assert.ok(offsets(study).at(-1) > 40, 'the lower forms swing past the stopped support');
    advance(study, 40, 1);
    assert.ok(Math.abs(position(study.mounts[0]).x - 240) < .001, 'release leaves the anchor where it was placed');
    assert.ok(offsets(study).every(value => Math.abs(value) < .01), 'the hanging chain settles vertically');
    study.reset(); assert.deepEqual(snapshot(study), rest, 'replay recenters and clears all momentum');
    pull(); advance(study, .2); assert.deepEqual(snapshot(study), moving, 'the same pull has a reproducible response');
  }
});

test('shared inertia and damping change the drag response without moving the resting anchor', () => {
  const responses = [];
  for (const settings of [{ inertia: 0 }, { damping: .15 }, { damping: .5 }]) {
    const study = createVariation('playground', 'portrait', ORIGINAL, 0, () => ({ ...DEFAULT_PHYSICS, ...settings }));
    study.reset(); study.dragAnchor(position(study.mounts[0]).add(new Vector3(240, 0, 0)));
    advance(study, 3);
    let residualMotion = 0;
    for (let frame = 1; frame <= 240; frame++) {
      study.update(3 + frame / 60, 1 / 60, 0, 'breeze', 0, 0);
      residualMotion += offsets(study).at(-1) ** 2;
    }
    responses.push(Math.sqrt(residualMotion / 240));
    assert.ok(Math.abs(position(study.mounts[0]).x - 240) < .001);
  }
  assert.equal(responses[0], 0, 'zero inertia removes acceleration-induced sway');
  assert.ok(responses[1] > 30 && responses[1] > responses[2] * 1.8, 'lower damping preserves substantially more residual swing');
});

test('one live physics configuration reaches original 01 and every spatial rig without rebuilding them', () => {
  let physics = { ...DEFAULT_PHYSICS, inertia: 0 };
  const original = createHangingRig('portrait', ORIGINAL, 0, () => physics);
  const studies = HANGING_VARIATIONS.filter(item => item.id !== 'original').map(item => createVariation(item.id, 'portrait', ORIGINAL, 0, () => physics));
  const rigs = [original, ...studies.map(study => study.rig)];
  for (const rig of rigs) {
    rig.reset(); rig.pluck(1, .2, .8); rig.step(.1, .1, 0, 'breeze');
    assert.ok(rig.pivots.every(pivot => pivot.quaternion.angleTo(new Quaternion()) < 1e-10), 'all pages read zero inertia');
  }
  physics = { ...DEFAULT_PHYSICS, elasticity: 12, stiffness: .6, gravity: .7, damping: .35 };
  for (const rig of rigs) {
    rig.pluck(1, .2, .8); rig.step(.2, .1, 0, 'breeze');
    assert.ok(rig.pivots.some(pivot => pivot.quaternion.angleTo(new Quaternion()) > .01), 'live inertia changes reach every rig');
    for (let frame = 1; frame <= 1800; frame++) rig.step(.2 + frame / 60, 1 / 60, 0, 'breeze');
    rig.pivots.forEach((pivot, i) => assert.ok(Math.abs(-pivot.position.y / rig.cards[i].linkLength - 1.12) < 1e-7, 'all pages settle at the same configured elastic extension'));
    physics = { ...physics, elasticity: 0 };
    for (let frame = 1; frame <= 1800; frame++) rig.step(31 + frame / 60, 1 / 60, 0, 'breeze');
    rig.pivots.forEach((pivot, i) => assert.ok(Math.abs(-pivot.position.y / rig.cards[i].linkLength - 1) < 1e-7, 'turning stretch off restores resting lengths'));
    physics = { ...physics, elasticity: 12 };
  }
});

test('vertical dragging unloads a cord instead of flipping its first form upward', () => {
  const unloaded = supportForce(new Vector3(0, -20000, 0), new Quaternion(), 1080, DEFAULT_PHYSICS);
  assert.equal(Math.abs(unloaded.pitch), 0); assert.equal(Math.abs(unloaded.roll), 0); assert.equal(unloaded.load, 0);
  const study = createVariation('playground', 'portrait', ORIGINAL, 0);
  study.reset(); study.dragAnchor(new Vector3(0, 1440 * .06, 0)); advance(study, 2);
  study.rig.pivots.forEach(pivot => assert.ok(position(pivot).y < position(pivot.parent).y, 'a straight vertical pull cannot invent sideways rotation'));
});

test('shared control limits keep all studies finite under dragging, plucking, wind and reverse spin', () => {
  const configurations = [
    { inertia: 4, stiffness: .25, damping: .15, gravity: .25, elasticity: 20, tailDamping: .2 },
    { inertia: 4, stiffness: 2, damping: 1.5, gravity: 2, elasticity: 20, tailDamping: 1.2 },
  ];
  for (const physics of configurations) for (const item of HANGING_VARIATIONS.filter(item => item.id !== 'original')) {
    const study = createVariation(item.id, 'portrait', ORIGINAL, 0, () => physics);
    study.reset();
    for (let frame = 1; frame <= 240; frame++) {
      if (frame % 8 === 0) {
        study.dragAnchor(new Vector3(Math.sin(frame) * 10000, Math.cos(frame) * 10000, 0));
        study.rig.pluck(1, .3, -.7);
      }
      study.update(frame * .08, .08, 100, 'wave', 0, -10);
    }
    assert.ok(snapshot(study).every(Number.isFinite), `${item.id}: finite positions at the control extremes`);
    for (const pivot of study.rig.pivots) assert.ok(Math.abs(pivot.position.y) < 2000, 'elastic links stay bounded');
  }
  assert.deepEqual(normalizePhysics({ inertia: Infinity, elasticity: 500, gravity: -10 }), { ...DEFAULT_PHYSICS, elasticity: 20, gravity: .25 });
});
