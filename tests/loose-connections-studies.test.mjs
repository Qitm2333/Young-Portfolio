import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { ORIGINAL } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const { HANGING_VARIATIONS, BIRTHS, createVariation, initialVariation } = await server.ssrLoadModule('/projects/loose-connections/hanging/variations.ts');
const { FacingSpring } = await server.ssrLoadModule('/projects/loose-connections/hanging/FacingSpring.ts');
const { Group, Quaternion } = await import('three');
const ids = HANGING_VARIATIONS.filter(item => item.id !== 'original').map(item => item.id);
const position = object => object.getWorldPosition(new Vector3());
function advance(study, until, wind = 100, from = 0, rotation = 1) {
  let time = from;
  while (time < until - 1e-9) {
    const dt = Math.min(1 / 60, until - time); time += dt;
    study.update(time, dt, wind, 'breeze', 0, rotation);
  }
}
function snapshot(study) {
  study.group.updateMatrixWorld(true);
  const result = [];
  study.group.traverse(object => result.push(...object.position.toArray(), ...object.quaternion.toArray(), ...object.scale.toArray(), Number(object.visible)));
  return result;
}

test('removed experiments fall back safely and the oblique view keeps its own identity', () => {
  assert.equal(initialVariation('curtain'), 'original');
  assert.equal(initialVariation('align'), 'original');
  assert.equal(initialVariation('oblique'), 'oblique');
  assert.equal(HANGING_VARIATIONS.find(item => item.id === 'oblique').number, '03-2');
});

test('every spatial study rewinds reproducibly, including birth impulses and flexible tails', () => {
  for (const id of ids) {
    const study = createVariation(id, 'portrait', ORIGINAL, 0);
    study.reset(); advance(study, 15);
    const first = snapshot(study);
    advance(study, 22, 100, 15);
    study.reset(); advance(study, 15);
    const replay = snapshot(study);
    assert.equal(first.length, replay.length);
    first.forEach((value, i) => assert.ok(Math.abs(value - replay[i]) < 1e-8, `${id}, transform ${i}`));
    study.update(15, 0, 100, 'breeze', 0);
    snapshot(study).forEach((value, i) => assert.ok(Math.abs(value - replay[i]) < 1e-8, `${id} changes while paused, transform ${i}`));
  }
});

test('the orbit remains in its original plane and suspension gravity stays vertical throughout a turn', () => {
  const study = createVariation('depth', 'portrait', ORIGINAL, 0);
  study.reset();
  study.group.updateMatrixWorld(true);
  const headings = study.mounts.map(mount => mount.getWorldQuaternion(new Quaternion()));
  const axis = new Vector3(0, 1, -.24).normalize();
  for (let frame = 1; frame <= 1800; frame++) {
    study.update(frame / 60, 1 / 60, 0, 'breeze', 0, 3);
    assert.ok(axis.clone().applyQuaternion(study.group.quaternion).distanceTo(axis) < 1e-10);
    if (frame % 120 === 0) {
      study.group.updateMatrixWorld(true);
      for (const [i, mount] of study.mounts.entries()) {
        const down = mount.localToWorld(new Vector3(0, -10, 0)).sub(position(mount)).normalize();
        assert.ok(down.distanceTo(new Vector3(0, -1, 0)) < 1e-10);
        assert.ok(mount.getWorldQuaternion(new Quaternion()).angleTo(headings[i]) < 1e-7,
          'moving the suspension around the ring must not force a full twist into the cord');
      }
    }
  }
});

test('02 keeps readable silhouettes through a full orbit with weak camera tendency and strong wind', () => {
  for (const format of ['portrait', 'landscape']) {
    const height = format === 'portrait' ? 1440 : 1080;
    const distance = height / (2 * Math.tan(12 * Math.PI / 180));
    const camera = new Vector3(0, distance * Math.sin(17 * Math.PI / 180), distance * Math.cos(17 * Math.PI / 180));
    const study = createVariation('depth', format, ORIGINAL, 0);
    study.reset(); study.group.updateMatrixWorld(true);
    const springs = study.rig.faces.map(face => new FacingSpring(face));
    springs.forEach(spring => spring.reset(camera, 25));
    const initial = springs.map(spring => spring.artwork.getWorldQuaternion(new Quaternion()));
    let motion = 0;
    for (let frame = 1; frame <= 3600; frame++) {
      study.update(frame / 60, 1 / 60, 100, 'breeze', 0, 3);
      study.group.updateMatrixWorld(true);
      springs.forEach(spring => spring.step(camera, 1 / 60, 25));
      if (frame % 30) continue;
      springs.forEach((spring, i) => {
        const direction = camera.clone().sub(position(spring.artwork)).normalize();
        const normal = new Vector3(0, 0, 1).transformDirection(spring.artwork.matrixWorld);
        assert.ok(Math.abs(normal.dot(direction)) > .75,
          `${format}, ${frame / 60}s, card ${i}: the projected face must not collapse into a sliver`);
        motion = Math.max(motion, spring.artwork.getWorldQuaternion(new Quaternion()).angleTo(initial[i]));
      });
    }
    assert.ok(motion > .1, 'wind still turns the paper in three dimensions');
  }
});

test('both overhead rings are populated and all fourteen cords hang under gravity', () => {
  const study = createVariation('below', 'portrait', ORIGINAL, 0);
  study.reset(); advance(study, 4, 0, 0, 0);
  assert.equal(study.supports.filter(support => support.closed).length, 2);
  assert.equal(study.mounts.length, 14);
  assert.ok(study.strands.every(strand => strand.pieces.length >= 4));
  study.group.updateMatrixWorld(true);
  study.rig.pivots.forEach((pivot, i) => {
    const delta = position(pivot).sub(position(pivot.parent));
    assert.ok(Math.abs(delta.x) < 1e-8 && Math.abs(delta.z) < 1e-8 && delta.y < 0, `joint ${i} must drop vertically`);
  });
});

test('03-2 carries suspension points around without forcing the paper to spin edge-on', () => {
  for (const format of ['portrait', 'landscape']) {
    const height = format === 'portrait' ? 1440 : 1080;
    const camera = new Vector3(0, -972, height / (2 * Math.tan(12 * Math.PI / 180)) * .85);
    const study = createVariation('oblique', format, ORIGINAL, 0);
    study.reset(); study.group.updateMatrixWorld(true);
    const headings = study.mounts.map(mount => mount.getWorldQuaternion(new Quaternion()));
    advance(study, 18, 0, 0, 3);
    study.mounts.forEach((mount, i) => assert.ok(mount.getWorldQuaternion(new Quaternion()).angleTo(headings[i]) < 1e-7,
      'orbiting the support must leave each cord free to turn independently'));
    study.reset(); study.group.updateMatrixWorld(true);
    const springs = study.rig.faces.map(face => new FacingSpring(face));
    springs.forEach(spring => spring.reset(camera, 25));
    for (let frame = 1; frame <= 3600; frame++) {
      study.update(frame / 60, 1 / 60, 100, 'breeze', 0, 3);
      study.group.updateMatrixWorld(true);
      springs.forEach(spring => spring.step(camera, 1 / 60, 25));
      if (frame % 30) continue;
      springs.forEach((spring, i) => {
        const direction = camera.clone().sub(position(spring.artwork)).normalize();
        const normal = new Vector3(0, 0, 1).transformDirection(spring.artwork.matrixWorld);
        assert.ok(Math.abs(normal.dot(direction)) > .3,
          `${format}, ${frame / 60}s, card ${i}: oblique silhouettes must stay readable through a full orbit`);
      });
    }
  }
});

test('camera tendency has angular lag, preserves its attachment and releases back to rest', () => {
  const face = new Group(), spring = new FacingSpring(face);
  const front = new Vector3(0, 0, 1000), side = new Vector3(1000, 0, 0);
  spring.reset(front, 70);
  const rest = spring.artwork.quaternion.clone();
  spring.step(side, 0, 70);
  assert.ok(rest.equals(spring.artwork.quaternion));
  spring.step(side, 1 / 60, 70);
  const first = spring.artwork.quaternion.angleTo(rest);
  assert.ok(first > 0 && first < .01, 'no instantaneous camera lock');
  for (let i = 0; i < 300; i++) spring.step(side, 1 / 60, 70);
  const normal = new Vector3(0, 0, 1).applyQuaternion(spring.artwork.quaternion);
  assert.ok(normal.x > .9 && normal.z > .05, 'faces toward camera but retains an oblique angle');
  assert.deepEqual(face.position.toArray(), [0, 0, 0]);
  for (let i = 0; i < 900; i++) spring.step(side, 1 / 60, 0);
  assert.ok(spring.artwork.quaternion.angleTo(new Quaternion()) < .01);
});

test('rotating camera springs stay finite, rewind deterministically and leave gravity links unchanged', () => {
  for (const id of ['depth', 'below', 'oblique']) {
    const study = createVariation(id, 'portrait', ORIGINAL, 0);
    const camera = id === 'below' ? new Vector3(0, -918, 0) : new Vector3(0, -300, 3000);
    const springs = study.rig.faces.map(face => new FacingSpring(face));
    function run() {
      study.reset(); study.group.updateMatrixWorld(true);
      springs.forEach(spring => spring.reset(camera, 70));
      for (let frame = 1; frame <= 1800; frame++) {
        study.update(frame / 60, 1 / 60, 100, 'breeze', 0, 3);
        study.group.updateMatrixWorld(true);
        const before = study.rig.pivots.map(position);
        springs.forEach(spring => spring.step(camera, 1 / 60, 70));
        study.rig.pivots.forEach((pivot, i) => assert.ok(position(pivot).distanceTo(before[i]) < 1e-9));
      }
      return springs.flatMap(spring => spring.artwork.quaternion.toArray());
    }
    const first = run(), second = run();
    assert.ok(first.every(Number.isFinite));
    first.forEach((value, i) => assert.ok(Math.abs(value - second[i]) < 1e-9));
  }
});

test('09 pulls only from its top, with lower-end lag, braking overshoot and decay', () => {
  for (const format of ['portrait', 'landscape']) {
    const study = createVariation('entrance', format, ORIGINAL, 0); study.reset();
    advance(study, 2.4, 0, 0, 0);
    const anchor = position(study.mounts[0]), first = position(study.rig.pivots[0]), last = position(study.rig.pivots.at(-1));
    assert.ok(last.x < first.x && first.x < anchor.x);
    let overshoot = 0;
    for (let frame = 145; frame <= 540; frame++) {
      study.update(frame / 60, 1 / 60, 0, 'breeze', 0, 0);
      overshoot = Math.max(overshoot, position(study.rig.pivots.at(-1)).x - position(study.mounts[0]).x);
    }
    assert.ok(overshoot > 30);
    advance(study, 55, 0, 9, 0);
    assert.ok(study.rig.ropes[0].particles.every(p => p.velocity.length() < .01));
  }
});

test('08 catches each new mass, pulls the old forms down, then rebounds without scaling or fading them', () => {
  const study = createVariation('grow', 'portrait', ORIGINAL, 0); study.reset();
  assert.equal(study.rig.ropes[0].bodies.length, 1);
  advance(study, 3.15, 0);
  const first = study.rig.pivots[0], before = position(first).y;
  let low = before, down = false, rebound = false;
  for (let f = 1; f <= 240; f++) {
    study.update(3.15 + f / 120, 1 / 120, 0, 'breeze', 0, 0);
    const rope = study.rig.ropes[0];
    if (study.growth.count < 2) continue;
    const y = position(first).y;
    low = Math.min(low, y);
    down ||= rope.particles[0].velocity.y < -10;
    rebound ||= y > low + 5 && rope.particles[0].velocity.y > 5;
    assert.ok(study.rig.faces.every(face => face.scale.x === 1 && face.scale.y === 1 && face.scale.z === 1));
    for (const body of rope.bodies) {
      const constraint = rope.constraints.find(c => c.kind === 'paper' && c.a === body.top);
      assert.ok(Math.abs(rope.particles[body.top].position.distanceTo(rope.particles[body.bottom].position) - constraint.length) < .01);
    }
  }
  assert.ok(before - low > 18, 'the new form pulls the existing geometry down clearly before rebounding');
  assert.ok(down && rebound, 'momentum produces a downward pull followed by upward rebound');
  assert.ok(Math.abs(position(first).y - before) < 5, 'the pull settles back near its starting position without chattering');
  assert.equal(study.rig.tassels[0].index, 1);
});

test('08 continues past the old five-form and 24-second limits, follows downward, and replays after recycling', () => {
  const study = createVariation('grow', 'portrait', ORIGINAL, 0); study.reset();
  let largestCameraStep = 0;
  for (let f = 1; f <= 3600; f++) {
    const before = study.growth.cameraY;
    study.update(f / 60, 1 / 60, 0, 'breeze', 0, 0, 3);
    largestCameraStep = Math.max(largestCameraStep, Math.abs(study.growth.cameraY - before));
    assert.ok(study.rig.ropes[0].particles.every(p => p.position.toArray().every(Number.isFinite)));
    assert.ok(study.rig.cards.length <= 20, 'retirement bounds the live section while preserving forms still inside the frame');
  }
  assert.ok(study.growth.count > 40 && study.growth.retired > 20);
  assert.ok(study.growth.cameraY < -3000, 'camera follows a growing bookmark, rather than shrinking it to fit');
  assert.ok(largestCameraStep < 12, 'camera moves continuously, including when offscreen sections retire');
  const rope = study.rig.ropes[0], bottom = rope.particles[rope.bodies.at(-1).bottom].position;
  assert.ok(bottom.y > study.growth.cameraY - 650 && bottom.y < study.growth.cameraY + 500);
  study.reset(); advance(study, 4, 0); const first = snapshot(study);
  study.reset(); advance(study, 4, 0); assert.deepEqual(snapshot(study), first);
  assert.equal(study.growth.count, 2);
});

test('08 changing growth speed changes future births without resetting the rope, and pause freezes its clock', () => {
  const study = createVariation('grow', 'portrait', ORIGINAL, 0); study.reset();
  study.update(1, 1, 0, 'breeze', 0, 0, 1);
  const original = study.rig.pivots[0];
  study.update(1.8, .8, 0, 'breeze', 0, 0, 3);
  assert.equal(study.growth.count, 2); assert.equal(study.rig.pivots[0], original);
  const age = study.growth.age, camera = study.growth.cameraY;
  study.update(1.8, 0, 100, 'breeze', 0, 0, 3);
  assert.equal(study.growth.age, age); assert.equal(study.growth.cameraY, camera);
});

test('all views share the live rope settings and keep rigid paper spans through wind and reverse spin', async () => {
  const { DEFAULT_PHYSICS } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
  for (const format of ['portrait', 'landscape']) for (const id of ids) {
    let physics = { ...DEFAULT_PHYSICS, inertia: 4, stiffness: 2 };
    const study = createVariation(id, format, ORIGINAL, 0, () => physics); study.reset();
    for (let frame = 1; frame <= 240; frame++) {
      if (frame === 120) physics = { ...physics, inertia: .25, stiffness: 0 };
      if (frame < 20) study.rig.pluck(0, .4, .8);
      study.update(frame * .08, .08, 100, 'wave', 0, -10);
      for (const rope of study.rig.ropes) for (const c of rope.constraints) {
        const distance = rope.particles[c.a].position.distanceTo(rope.particles[c.b].position);
        if (c.kind === 'paper') assert.ok(Math.abs(distance - c.length) < .05, `${id}: rigid paper`);
        if (c.kind === 'cord') assert.ok(distance <= c.length + .05, `${id}: bounded cord`);
      }
    }
    assert.ok(snapshot(study).every(Number.isFinite), `${format}/${id}`);
    const rope = study.rig.ropes[0], body = rope.bodies[0], p = rope.particles[body.top];
    p.velocity.set(0, 0, 0); study.rig.pluck(0, 0, 1); const light = p.velocity.length();
    p.velocity.set(0, 0, 0); physics = { ...physics, inertia: 1 }; study.rig.pluck(0, 0, 1);
    assert.ok(Math.abs(p.velocity.length() * 4 - light) < 1e-7, `${id}: reads live shared mass`);
  }
});

test('rotation in still air produces lag and centrifugal spread without a second scripted sway', () => {
  for (const id of ['depth', 'below', 'oblique']) for (const speed of [-10, 10]) {
    const study = createVariation(id, 'portrait', ORIGINAL, 0); study.reset();
    const axis = new Vector3(0, 1, id === 'depth' ? -.24 : 0).normalize();
    const offset = () => {
      const anchor = position(study.mounts[0]), radius = anchor.clone().sub(position(study.group)); radius.y = 0; radius.normalize();
      const tangent = new Vector3().crossVectors(axis, radius); tangent.y = 0; tangent.normalize();
      const index = study.rig.cards.findLastIndex(card => card.strandIndex === 0), delta = position(study.rig.pivots[index]).sub(anchor);
      return { radial: delta.dot(radius), tangent: delta.dot(tangent) };
    };
    let lag = 0;
    for (let f = 1; f <= 60; f++) {
      study.update(f / 60, 1 / 60, 0, 'breeze', 0, speed);
      lag = Math.min(lag, offset().tangent * speed);
    }
    assert.ok(lag < -10, `${id}/${speed}: starting inertia`);
    advance(study, 10, 0, 1, speed); assert.ok(offset().radial > 5, `${id}/${speed}: centrifugal spread`);
    advance(study, 65, 0, 10, 0);
    assert.ok(study.rig.ropes.every(rope => rope.particles.every(p => p.velocity.length() < .05)), `${id}: settles after braking`);
  }
});

test('03 suspension follows its turning attachment without a periodic world-fixed heading', () => {
  for (const speed of [-10, 10]) {
    const study = createVariation('below', 'portrait', ORIGINAL, 0); study.reset();
    const lags = [];
    for (let f = 1; f <= 1200; f++) {
      study.update(f / 60, 1 / 60, 0, 'breeze', 0, speed);
      if (f >= 600 && f % 60 === 0) {
        const anchor = position(study.mounts[0]);
        const normal = study.rig.faces[0].getWorldDirection(new Vector3());
        const delta = Math.atan2(normal.x, normal.z) - Math.atan2(anchor.x, anchor.z);
        lags.push(Math.atan2(Math.sin(delta), Math.cos(delta)));
      }
    }
    assert.ok(Math.max(...lags) - Math.min(...lags) < .03, 'relative heading settles instead of turning through a whole revolution');
    assert.ok(Math.abs(lags.at(-1)) > .05 && Math.abs(lags.at(-1)) < .6, 'support-following retains torsional lag');
  }
});
