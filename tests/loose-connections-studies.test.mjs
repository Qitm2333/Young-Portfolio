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

test('02 transfers orbital acceleration to still-air cords, reverses on braking and settles', () => {
  const axis = new Vector3(0, 1, -.24).normalize();
  for (const format of ['portrait', 'landscape']) for (const speed of [-10, 10]) {
    const study = createVariation('depth', format, ORIGINAL, 0);
    study.reset();
    const indices = study.rig.cards.flatMap((card, i) => card.strandIndex === 0 ? [i] : []);
    function offsets() {
      study.group.updateMatrixWorld(true);
      const anchor = position(study.mounts[0]);
      const radius = anchor.clone().sub(study.group.position);
      const tangent = new Vector3().crossVectors(axis, radius); tangent.y = 0; tangent.normalize();
      radius.y = 0; radius.normalize();
      const first = position(study.rig.pivots[indices[0]]).sub(anchor);
      const last = position(study.rig.pivots[indices.at(-1)]).sub(anchor);
      return { first: first.dot(tangent), last: last.dot(tangent), radial: last.dot(radius), distance: Math.hypot(last.x, last.z) };
    }
    study.update(1, 0, 0, 'breeze', 0, speed);
    assert.equal(offsets().distance, 0, 'paused input changes must not move the chain');
    advance(study, 1, 0, 0, speed);
    let offset = offsets();
    assert.ok(offset.first * speed < -10, `${format}/${speed}: the first form must lag behind the accelerating support`);
    assert.ok(offset.last * speed < offset.first * speed * 2, 'lower forms must have greater displacement');
    advance(study, 10, 0, 1, speed);
    assert.ok(offsets().radial > 20, 'sustained rotation must spread the cord outward even without wind');
    const spinning = snapshot(study);
    study.update(10, 0, 0, 'breeze', 0, 0);
    assert.deepEqual(snapshot(study), spinning, 'turning the control to zero while paused must preserve the pose');
    advance(study, 11, 0, 10, 0);
    offset = offsets();
    assert.ok(offset.last * speed > 50, 'braking must carry the lower forms forward');
    study.rig.pivots.forEach((pivot, i) => {
      const card = study.rig.cards[i];
      assert.ok(Math.abs(position(pivot).distanceTo(position(pivot.parent)) - card.linkLength * study.mounts[card.strandIndex].scale.x) < 1e-8);
    });
    advance(study, 40, 0, 11, 0);
    assert.ok(offsets().distance < .05, 'motion must decay back to vertical after stopping');
    study.reset(); advance(study, 10, 0, 0, speed);
    snapshot(study).forEach((value, i) => assert.ok(Math.abs(value - spinning[i]) < 1e-8, 'rewinding must reproduce orbital inertia'));
    study.reset(); advance(study, 5, 0, 0, 0);
    assert.equal(offsets().distance, 0, 'zero wind and zero rotation must rest');
  }
});

test('03 and 03-2 spread under rotation in still air, lag on startup and overshoot on braking', () => {
  for (const id of ['below', 'oblique']) for (const format of ['portrait', 'landscape']) for (const speed of [-10, 10]) {
    const study = createVariation(id, format, ORIGINAL, 0);
    study.reset();
    function offsets(strand) {
      const anchor = position(study.mounts[strand]);
      const radial = anchor.clone().sub(position(study.group)); radial.y = 0; radial.normalize();
      const tangent = new Vector3().crossVectors(new Vector3(0, 1, 0), radial);
      const indices = study.rig.cards.flatMap((card, i) => card.strandIndex === strand ? [i] : []);
      const first = position(study.rig.pivots[indices[0]]).sub(anchor);
      const last = position(study.rig.pivots[indices.at(-1)]).sub(anchor);
      return { first: first.dot(tangent), last: last.dot(tangent), radial: last.dot(radial), spread: Math.hypot(last.x, last.z) };
    }
    study.update(1, 0, 0, 'breeze', 0, speed);
    assert.equal(offsets(0).spread, 0, 'paused rotation input must not move the cord');
    advance(study, 1, 0, 0, speed);
    for (const strand of id === 'below' ? [0, 8] : [0]) {
      const offset = offsets(strand);
      assert.ok(offset.first * speed < -5, `${id}/${format}: upper forms must lag behind the support`);
      assert.ok(offset.last * speed < offset.first * speed * 2, 'bottom forms must lag farther');
    }
    advance(study, 10, 0, 1, speed);
    const spinning = snapshot(study);
    for (let strand = 0; strand < study.mounts.length; strand++) {
      assert.ok(offsets(strand).radial > 8, `${id}/${format}/${speed}, strand ${strand}: rotating cords must spread outward without wind`);
    }
    if (id === 'below') assert.ok(offsets(0).radial > offsets(8).radial * 1.5, 'the larger outer ring must throw its cords farther out');
    study.update(10, 0, 0, 'breeze', 0, 0);
    assert.deepEqual(snapshot(study), spinning, 'pausing must preserve the inertia pose');
    advance(study, 11, 0, 10, 0);
    for (const strand of id === 'below' ? [0, 8] : [0]) assert.ok(offsets(strand).last * speed > 30, 'braking must carry the lower forms forward');
    study.rig.pivots.forEach((pivot, i) => {
      const card = study.rig.cards[i];
      assert.ok(Math.abs(position(pivot).distanceTo(position(pivot.parent)) - card.linkLength * study.mounts[card.strandIndex].scale.x) < 1e-8);
    });
    advance(study, 45, 0, 11, 0);
    for (let strand = 0; strand < study.mounts.length; strand++) assert.ok(offsets(strand).spread < .01, 'stopping rotation must settle back to vertical');
    study.reset(); advance(study, 10, 0, 0, speed);
    snapshot(study).forEach((value, i) => assert.ok(Math.abs(value - spinning[i]) < 1e-8, 'rewind must reproduce rotation inertia'));
  }
});

test('03 outward spread is adjustable independently of wind and startup inertia', () => {
  for (const format of ['portrait', 'landscape']) {
    const results = [];
    for (const spread of [0, 50, 100, 200]) {
      const study = createVariation('below', format, ORIGINAL, 0); study.reset();
      const index = study.rig.cards.findLastIndex(card => card.strandIndex === 0);
      function offsets() {
        const anchor = position(study.mounts[0]), radial = anchor.clone().sub(position(study.group));
        radial.y = 0; radial.normalize();
        const tangent = new Vector3().crossVectors(new Vector3(0, 1, 0), radial);
        const delta = position(study.rig.pivots[index]).sub(anchor);
        return { radial: delta.dot(radial), tangent: delta.dot(tangent) };
      }
      for (let frame = 1; frame <= 600; frame++) {
        study.update(frame / 60, 1 / 60, 0, 'breeze', 0, 10, spread);
        if (frame === 60) assert.ok(offsets().tangent < -10, 'startup inertia remains even with outward spread disabled');
      }
      results.push(offsets().radial);
      const paused = snapshot(study);
      study.update(10, 0, 0, 'breeze', 0, 10, 0);
      assert.deepEqual(snapshot(study), paused, 'adjusting spread while paused must preserve the pose');
      for (let frame = 601; frame <= 2400; frame++) study.update(frame / 60, 1 / 60, 0, 'breeze', 0, 10, 0);
      assert.ok(Math.abs(offsets().radial) < .01, 'disabling outward spread must let the cord relax while it keeps turning');
    }
    assert.ok(Math.abs(results[0]) < 1e-8, 'zero spread must not impose outward tilt in still air');
    assert.ok(results[1] > 5 && results[2] > results[1] * 1.8 && results[3] > results[2] * 1.8, 'the slider must progressively increase outward spread');
  }
});

test('03 wind sways around rest instead of imposing a persistent outward opening', () => {
  const study = createVariation('below', 'portrait', ORIGINAL, 0); study.reset();
  const groups = study.mounts.map((_, strand) => study.rig.cards.flatMap((card, i) => card.strandIndex === strand ? [i] : []));
  const stats = groups.map(() => ({ min: Infinity, max: -Infinity, sum: 0, squares: 0, n: 0 }));
  for (let frame = 1; frame <= 3600; frame++) {
    study.update(frame / 30, 1 / 30, 100, 'breeze', 0, 0, 0);
    if (frame < 900) continue;
    groups.forEach((indices, strand) => {
      const tilt = indices.reduce((sum, i) => sum + study.rig.states[i].pitch, 0), sample = stats[strand];
      sample.min = Math.min(sample.min, tilt); sample.max = Math.max(sample.max, tilt);
      sample.sum += tilt; sample.squares += tilt * tilt; sample.n++;
    });
  }
  for (const sample of stats) {
    assert.ok(sample.min < -.05 && sample.max > .05, 'every cord must sway in both directions');
    assert.ok(Math.abs(sample.sum / sample.n) < Math.sqrt(sample.squares / sample.n) * .15, 'wind must not hold the cord open with a steady bias');
  }
  advance(study, 150, 0, 120, 0);
  for (const state of study.rig.states) assert.ok(Math.abs(state.pitch) < 1e-6 && Math.abs(state.roll) < 1e-6, 'turning off wind must settle back to rest');
});

test('02 plucks the selected form locally and passes a bending wave along its cord', () => {
  for (const format of ['portrait', 'landscape']) {
    const study = createVariation('depth', format, ORIGINAL, 0);
    const indices = study.rig.cards.flatMap((card, i) => card.strandIndex === 0 ? [i] : []);
    study.reset(); study.group.updateMatrixWorld(true);
    const anchors = study.mounts.map(position), rest = study.rig.pivots.map(position);
    const displacement = () => indices.map(i => position(study.rig.pivots[i]).distanceTo(rest[i]));
    function pluckAndAdvance() {
      study.rig.pluck(indices[2], 0, 1.2);
      study.update(1 / 120, 1 / 120, 0, 'breeze', 0, 0);
    }
    pluckAndAdvance();
    const first = displacement();
    assert.ok(first[2] > .3 && first[2] > first[0] * 20 && first[2] > first.at(-1) * 20,
      'the picked form must move first instead of rotating the entire cord around its top');
    assert.ok(study.rig.pivots[indices[1]].rotation.z * study.rig.pivots[indices[2]].rotation.z < 0,
      'the adjacent links must counter-rotate and form a bend');
    const immediate = snapshot(study);
    study.update(1 / 120, 0, 0, 'breeze', 0, 0);
    assert.deepEqual(snapshot(study), immediate, 'pausing must freeze the bending response');
    advance(study, .6, 0, 1 / 120, 0);
    const propagated = displacement();
    assert.ok(propagated[0] > first[0] + .5 && propagated.at(-1) > first.at(-1) + .5,
      'the disturbance must travel both up and down from the picked form');
    study.mounts.forEach((mount, i) => assert.ok(position(mount).distanceTo(anchors[i]) < 1e-9));
    study.rig.pivots.forEach((pivot, i) => {
      const card = study.rig.cards[i];
      assert.ok(Math.abs(position(pivot).distanceTo(position(pivot.parent)) - card.linkLength * study.mounts[card.strandIndex].scale.x) < 1e-8);
      if (card.strandIndex !== 0) assert.ok(position(pivot).distanceTo(rest[i]) < 1e-9, 'other cords must remain undisturbed');
    });
    advance(study, 20, 0, .6, 0);
    assert.ok(displacement().every(value => value < .01), 'the local pluck must settle without permanent deformation');
    study.reset(); pluckAndAdvance();
    snapshot(study).forEach((value, i) => assert.ok(Math.abs(value - immediate[i]) < 1e-9, 'reset must clear all interaction momentum'));
    for (let frame = 1; frame <= 600; frame++) {
      if (frame < 60) study.rig.pluck(indices[frame % indices.length], .3, frame % 2 ? 1 : -1);
      study.update(frame * .08, .08, 60, 'breeze', 0, 8);
    }
    assert.ok(snapshot(study).every(Number.isFinite), 'repeated plucks must remain stable with wind and rotation');
  }
});

test('02 keeps the light endpoint soft without coiling or snapping after repeated bottom plucks', () => {
  for (const format of ['portrait', 'landscape']) for (const dt of [1 / 120, 1 / 60, .08]) for (const rotation of [0, -10, 8]) {
    const study = createVariation('depth', format, ORIGINAL, 0);
    study.reset();
    const tail = study.rig.tassels[0], length = 54 * tail.scale;
    let previous, peakBend = 0;
    for (let frame = 1; frame <= Math.ceil(6 / dt); frame++) {
      if (frame * dt < .35) study.rig.pluck(tail.index, .4, .8);
      study.update(frame * dt, dt, rotation === 0 ? 0 : 60, 'breeze', 0, rotation);
      const tip = tail.base.worldToLocal(position(tail.tip));
      assert.ok(tip.y < -length * .75, 'the endpoint must hang below its attachment instead of flipping upward');
      if (previous) assert.ok(tip.distanceTo(previous) / dt < length * 2.5, 'tail motion relative to its form must stay smooth');
      peakBend = Math.max(peakBend, Math.hypot(tip.x, tip.z));
      previous = tip;
      for (const joint of tail.joints.slice(1)) {
        assert.ok(Math.abs(position(joint).distanceTo(position(joint.parent)) - 9 * tail.scale * study.mounts[0].scale.x) < 1e-8);
      }
    }
    assert.ok(peakBend > length * .05, 'the light tail must still flex independently of the form');
    advance(study, 40, 0, Math.ceil(6 / dt) * dt, 0);
    for (const state of tail.states) for (const value of Object.values(state)) assert.ok(Math.abs(value) < 1e-5, 'the endpoint must settle after releasing');
    study.reset();
    for (const state of tail.states) for (const value of Object.values(state)) assert.equal(value, 0, 'rewind must clear tail momentum');
  }
});

test('every spatial study shares local cord bending and a stable light endpoint', () => {
  for (const id of ids) for (const format of ['portrait', 'landscape']) for (const dt of [1 / 60, .08]) {
    const study = createVariation(id, format, ORIGINAL, 0), control = createVariation(id, format, ORIGINAL, 0);
    study.reset(); control.reset();
    const start = id === 'grow' ? 16 : 0;
    advance(study, start, 0, 0, 0); advance(control, start, 0, 0, 0);
    const indices = study.rig.cards.flatMap((card, i) => card.strandIndex === 0 ? [i] : []);
    const selected = indices[1];
    study.rig.pluck(selected, 0, 1.2);
    study.update(start + 1 / 120, 1 / 120, 0, 'breeze', 0, 0);
    control.update(start + 1 / 120, 1 / 120, 0, 'breeze', 0, 0);
    const offset = indices.map(i => position(study.rig.pivots[i]).distanceTo(position(control.rig.pivots[i])));
    assert.ok(offset[1] > .3 && offset[1] > offset[0] * 20 && offset[1] > offset.at(-1) * 20, `${id}/${format}: a picked form must bend locally`);
    const tail = study.rig.tassels[0], length = 54 * tail.scale;
    let previous, peakBend = 0;
    for (let frame = 1; frame <= Math.ceil(6 / dt); frame++) {
      if (frame * dt < .35) study.rig.pluck(tail.index, .4, .8);
      study.update(start + 1 / 120 + frame * dt, dt, 100, 'breeze', 0, -10);
      const tip = tail.base.worldToLocal(position(tail.tip));
      assert.ok(tip.y < -length * .75, `${id}/${format}: the endpoint must not coil upward`);
      if (previous) assert.ok(tip.distanceTo(previous) / dt < length * 2.5, `${id}/${format}: the endpoint must move smoothly`);
      peakBend = Math.max(peakBend, Math.hypot(tip.x, tip.z)); previous = tip;
    }
    assert.ok(peakBend > length * .05, `${id}/${format}: the tail must retain its own soft motion`);
    const paused = snapshot(study), time = start + 1 / 120 + Math.ceil(6 / dt) * dt;
    study.update(time, 0, 100, 'breeze', 0, -10);
    assert.deepEqual(snapshot(study), paused, `${id}/${format}: pausing must freeze interaction and tail motion`);
    advance(study, time + 35, 0, time, 0);
    for (const state of tail.states) for (const value of Object.values(state)) assert.ok(Math.abs(value) < 1e-5, `${id}/${format}: the tail must settle`);
  }
});

test('the growing bookmark drives its light tail from the last visible form', () => {
  const study = createVariation('grow', 'portrait', ORIGINAL, 0);
  study.reset();
  for (let i = 0; i < BIRTHS.length; i++) {
    const time = BIRTHS[i] + .2;
    advance(study, time, 0, i ? BIRTHS[i - 1] + .2 : 0, 0);
    assert.equal(study.rig.tassels[0].index, i);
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
