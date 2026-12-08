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

test('a top pull leaves the bottom behind during acceleration, then carries it past the anchor on braking', () => {
  for (const format of ['portrait', 'landscape']) {
    const study = createVariation('entrance', format, ORIGINAL, 0);
    study.reset(); advance(study, 2.4, 0);
    let anchor = position(study.mounts[0]);
    assert.ok(study.carrier.position.x < -100, `${format}: support and anchor enter together`);
    assert.ok(position(study.mounts[0]).x < 0, `${format}: the attachment point must still be entering`);
    let first = position(study.rig.pivots[0]), last = position(study.rig.pivots.at(-1));
    assert.ok(last.x < first.x && first.x < anchor.x, `${format}: bottom must lag behind the mount`);
    advance(study, 5.1, 0, 2.4);
    anchor = position(study.mounts[0]); first = position(study.rig.pivots[0]); last = position(study.rig.pivots.at(-1));
    assert.ok(last.x > first.x && first.x > anchor.x, `${format}: braking must carry the bottom forward`);
    study.rig.pivots.forEach((pivot, i) => {
      const expected = study.rig.cards[i].linkLength * study.mounts[0].scale.x;
      assert.ok(Math.abs(position(pivot).distanceTo(position(pivot.parent)) - expected) < 1e-8);
    });
    advance(study, 20, 0, 5.1);
    assert.ok(Math.abs(position(study.rig.pivots.at(-1)).x) < 2, `${format}: residual motion should settle`);
  }
});

test('a new bookmark form pulls the upper link down and gives the chain an impulse even without wind', () => {
  const study = createVariation('grow', 'portrait', ORIGINAL, 0);
  study.reset();
  assert.equal(study.rig.faces.filter(face => face.visible).length, 1);
  const rest = study.rig.pivots[0].position.y;
  advance(study, BIRTHS[1] - .01, 0);
  assert.equal(study.rig.faces.filter(face => face.visible).length, 1);
  advance(study, BIRTHS[1] + .12, 0, BIRTHS[1] - .01);
  assert.equal(study.rig.faces.filter(face => face.visible).length, 2);
  assert.ok(study.rig.pivots[0].position.y < rest - 10, 'a visible downward tug');
  assert.ok(study.rig.states.some(state => Math.abs(state.rollV) > .2), 'attachment gives a real velocity impulse');
  advance(study, 15, 0, BIRTHS[1] + .12);
  assert.equal(study.rig.faces.filter(face => face.visible).length, 5);
  assert.ok(study.rig.faces.every(face => face.userData.reveal === 1));
  assert.ok(position(study.rig.tassels[0].base).y < position(study.rig.faces.at(-1)).y);
});

test('rotation is independent of wind and zero rotation starts stationary', () => {
  for (const id of ['depth', 'below', 'oblique']) {
    const still = createVariation(id, 'portrait', ORIGINAL, 0);
    still.reset(); advance(still, 6, 100, 0, 0);
    assert.equal(still.group.rotation.y, 0);
    const spinning = createVariation(id, 'portrait', ORIGINAL, 0);
    spinning.reset(); advance(spinning, 6, 0, 0, 2);
    assert.ok(spinning.group.rotation.y > .2);
  }
});

test('dragging the balance mobile moves its support beams and releases into damped motion', () => {
  const study = createVariation('balance', 'portrait', ORIGINAL, 0);
  study.reset();
  const rest = position(study.mounts[0]);
  study.interact(60); advance(study, .4, 0);
  assert.ok(position(study.mounts[0]).distanceTo(rest) > 10);
  advance(study, 18, 0, .4);
  assert.ok(position(study.mounts[0]).distanceTo(rest) < .1);
});

test('all remaining studies stay finite at fast tempo in both aspect ratios', () => {
  for (const format of ['portrait', 'landscape']) for (const id of ids) {
    const study = createVariation(id, format, ORIGINAL, 0);
    study.reset();
    for (let frame = 1; frame <= 400; frame++) study.update(frame * .08, .08, 100, 'wave', 0, 3);
    assert.ok(snapshot(study).every(Number.isFinite), `${id}/${format}`);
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
  study.reset(); advance(study, 4, 0);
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
        assert.ok(Math.abs(normal.dot(direction)) > .5,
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
