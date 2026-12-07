import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { ORIGINAL } = await server.ssrLoadModule('/projects/loose-connections/score.ts');
const { createHangingRig } = await server.ssrLoadModule('/projects/loose-connections/hanging-space.ts');
const position = object => object.getWorldPosition(new Vector3());

test('wind leaves the anchors fixed and displacement grows down every strand', () => {
  for (const format of ['portrait', 'landscape']) for (const mode of ['breeze', 'wave', 'breathe']) {
    const rig = createHangingRig(format, ORIGINAL, 10);
    const anchors = rig.roots.map(position);
    const rest = rig.pivots.map(position);
    const travel = rest.map(() => 0);
    for (let frame = 1; frame <= 1800; frame++) {
      rig.step(frame / 60, 1 / 60, 55, mode);
      rig.pivots.forEach((pivot, i) => {
        travel[i] += position(pivot).distanceToSquared(rest[i]);
        const parentPosition = position(pivot.parent);
        assert.ok(Math.abs(position(pivot).distanceTo(parentPosition) - rig.cards[i].linkLength) < 1e-8);
      });
    }
    rig.roots.forEach((root, i) => assert.ok(position(root).distanceTo(anchors[i]) < 1e-10));
    for (let strand = 0; strand < 5; strand++) {
      const indices = rig.cards.flatMap((card, i) => card.strandIndex === strand ? [i] : []);
      for (let j = 1; j < indices.length; j++) assert.ok(travel[indices[j]] > travel[indices[j - 1]], `${format}/${mode}, strand ${strand}, joint ${j}`);
    }
  }
});

test('the fine tail bends independently and returns to rest without wind', () => {
  const rig = createHangingRig('portrait', ORIGINAL, 10);
  for (let frame = 1; frame <= 600; frame++) rig.step(frame / 60, 1 / 60, 55, 'breeze');
  for (const tail of rig.tassels) {
    assert.ok(tail.states.some(state => Math.abs(state.roll) > .001));
    assert.notEqual(tail.states[0].roll, tail.states[5].roll);
    for (const joint of tail.joints.slice(1)) assert.ok(Math.abs(position(joint).distanceTo(position(joint.parent)) - 9 * tail.scale) < 1e-8);
  }
  for (let frame = 601; frame <= 2400; frame++) rig.step(frame / 60, 1 / 60, 0, 'breeze');
  for (const state of [...rig.states, ...rig.tassels.flatMap(tail => tail.states)]) {
    for (const value of Object.values(state)) assert.ok(Math.abs(value) < 1e-5);
  }
});

test('hang point variation changes layout while preserving the current motion', () => {
  const rig = createHangingRig('landscape', ORIGINAL, 0);
  for (let frame = 1; frame <= 120; frame++) rig.step(frame / 60, 1 / 60, 55, 'wave');
  const orientations = rig.pivots.map(pivot => pivot.quaternion.clone());
  const anchors = rig.roots.map(position);
  rig.place(100);
  assert.ok(rig.roots.some((root, i) => position(root).distanceTo(anchors[i]) > 1));
  rig.pivots.forEach((pivot, i) => assert.ok(pivot.quaternion.equals(orientations[i])));
});

test('zero wind starts at rest and fast tempo integration stays finite', () => {
  const rig = createHangingRig('portrait', ORIGINAL, 10);
  const rest = rig.pivots.map(position);
  for (let frame = 1; frame <= 120; frame++) rig.step(frame / 60, 1 / 60, 0, 'breeze');
  rig.pivots.forEach((pivot, i) => assert.ok(position(pivot).distanceTo(rest[i]) < 1e-10));
  for (let frame = 1; frame <= 600; frame++) rig.step(frame * .07, .07, 100, 'wave');
  for (const state of [...rig.states, ...rig.tassels.flatMap(tail => tail.states)]) {
    for (const value of Object.values(state)) assert.ok(Number.isFinite(value) && Math.abs(value) < 3);
  }
});
