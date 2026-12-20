import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createFreeLine, freeWindow, freeCells, createFreeLayout, freeAutoAge, FREE_CUE_INTERVAL, FREE_SHEET_ROWS } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/freeCanvas.ts');
const { createFreeCamera, freeCameraAt, freeReleaseVelocity, FREE_AUTO_SCROLL_SPEED, FREE_INTRO_SWIPES } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/freeCamera.ts');
const { createArrayWave } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/arrayWave.ts');
const { createCurveField, curveAt, onCurve, bendContour, curvedWindow, curvedGestureTime, curvedDrift, pathCoordinates } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/curvedField.ts');
const { createCurvedScore } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/CurvedEdition.tsx');
const { createKineticRows, kineticTiming, kineticStrip, createKineticMotion, KINETIC_PERIOD, KINETIC_SCALE } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/kineticScore.ts');
const { createGrowthMotion, growthCamera, growthBirth, growthWindow, growthFaceIndex, GROWTH_STEP, GROWTH_PITCH, GROWTH_SCALE, GROWTH_RIPPLE_DELAY, GROWTH_FACES } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/growthScore.ts');
const { growthFaceClock } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/growthFaceMotion.ts');
const { faceActionTiming } = await server.ssrLoadModule('/projects/torras-little-ice/playground/Faces.tsx');
const { createRadialScore, radialTime, RADIAL_AXES, RADIAL_BEAT, RADIAL_PERIOD, RADIAL_SCALE, RADIAL_ROOM } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/radialScore.ts');

test('sixty-degree arms share a seed, keep turning in one direction, and loop without an angular seam', () => {
  assert.deepEqual(RADIAL_AXES, [0, 60, 120]);
  let previous = 0;
  for (let time = 0; time < RADIAL_PERIOD; time += 8) {
    const pose = radialTime(time);
    assert.ok(pose.rotation <= previous + 1e-9);
    assert.ok(pose.rotation >= previous - 1.6);
    previous = pose.rotation;
  }
  assert.ok(Math.abs(radialTime(RADIAL_PERIOD - .001).rotation + 3960 - radialTime(RADIAL_PERIOD).rotation) < 1e-5);
  const arms = RADIAL_AXES.map((_, i) => createRadialScore(i));
  for (const [i, arm] of arms.entries()) {
    assert.deepEqual(arm.at(0), arm.rest);
    assert.equal(arm.visible(0), i === 0);
    assert.ok(Math.abs(arm.open.innerEdge * RADIAL_SCALE * 2 - RADIAL_ROOM - 36) < .2);
    assert.deepEqual(arm.open, arms[0].open, 'all six shoulders must settle on the same radius');
    assert.equal(arm.shoulder(arm.open.extension), arms[0].shoulder(arms[0].open.extension));
    assert.equal(arm.visible(arm.contact + 1), i === 0);
    const pose = arm.at(2000);
    arm.at(4500);
    assert.deepEqual(arm.at(2000), pose);
    assert.deepEqual(arm.at(RADIAL_BEAT + 2000), pose);
    assert.deepEqual(arm.at(RADIAL_BEAT - .001), arm.rest);
  }
});

test('radial closing gathers rotation before contact and coasts into the next open beat', () => {
  const arm = createRadialScore(0);
  const speed = time => -(radialTime(time + .5).rotation - radialTime(time - .5).rotation) * 1000;
  const heldSpeed = speed(2000);
  assert.ok(heldSpeed >= 5 && heldSpeed <= 10, 'the open composition should keep drifting gently');
  let peak = { time: 0, speed: 0 };
  for (let time = arm.closeAt; time < arm.closeAt + 1000; time += 2) {
    const velocity = speed(time);
    if (velocity > peak.speed) peak = { time, speed: velocity };
  }
  assert.ok(peak.time > arm.closeAt && peak.time < arm.contact, 'rotation must gather while the arms are pulling inward');
  assert.ok(speed(arm.contact) > heldSpeed * 15, 'the shared seed must inherit the turn at contact');
  assert.ok(speed(arm.contact + 250) < speed(arm.contact));
  let previousSpeed = speed(arm.contact);
  for (let time = arm.contact + 2; time < arm.contact + 1200; time += 2) {
    const nextSpeed = speed(time);
    assert.ok(nextSpeed <= previousSpeed + 1e-7, 'the merged seed must not pick up speed again during its coast');
    previousSpeed = nextSpeed;
  }
  for (const seam of [arm.closeAt, peak.time, arm.contact, 3920, RADIAL_BEAT]) {
    assert.ok(Math.abs(speed(seam - .01) - speed(seam + .01)) < .1, `angular speed jumps at ${seam}ms`);
  }
  assert.ok(Math.abs(speed(RADIAL_BEAT - 10) - speed(RADIAL_BEAT + 10)) < 1e-6);
});

test('A opens with a faster turn, then slows continuously to its held rotation speed', () => {
  const arm = createRadialScore(0);
  const speed = time => -(radialTime(time + .1).rotation - radialTime(time - .1).rotation) * 5000;
  const peakAt = arm.entry + 80;
  assert.ok(speed(peakAt) > 30 && speed(peakAt) < 50);
  let previous = speed(peakAt);
  for (let time = peakAt + 2; time <= 1800; time += 2) {
    const next = speed(time);
    assert.ok(next <= previous + 1e-7 && next >= 8 - 1e-7);
    previous = next;
  }
  assert.ok(Math.abs(speed(1800) - 8) < 1e-7);
  for (const seam of [arm.entry, peakAt, arm.entry + 1280, arm.beatDuration]) {
    assert.ok(Math.abs(speed(seam - .01) - speed(seam + .01)) < .1);
  }
});

test('the piston edition keeps its open contour through three partial returns before the final fold', () => {
  const arms = RADIAL_AXES.map((_, i) => createRadialScore(i, 'piston'));
  const arm = arms[0];
  let previousExtension = arm.at(arm.pistonStart).extension, previousDirection = 0, reversals = 0;
  for (let time = arm.pistonStart; time < arm.closeAt; time += 8) {
    const pose = arm.at(time);
    assert.equal(pose.openness, 1, 'a partial return must not regrow the contour');
    assert.ok(pose.extension >= arm.open.extension * .65 && pose.extension <= arm.open.extension + .01);
    assert.ok(pose.innerEdge * RADIAL_SCALE > 150, 'keep the central contents clear');
    assert.ok(Math.abs(pose.extension - previousExtension) < 6, 'the piston must move without a width jump');
    for (const other of arms.slice(1)) assert.deepEqual(other.at(time), pose);
    const direction = Math.sign(pose.extension - previousExtension);
    if (direction && previousDirection && direction !== previousDirection) reversals++;
    if (direction) previousDirection = direction;
    previousExtension = pose.extension;
  }
  assert.equal(reversals, 5, 'three inward strokes alternate with three outward strokes');
  assert.ok(arm.at(arm.pistonStart + 32).extension < arm.at(arm.pistonStart).extension - 1,
    'the first inward stroke must start directly from the opening peak');
  assert.ok(Math.abs(arm.at(arm.pistonStart + 1).extension - arm.at(arm.pistonStart - 1).extension) < .1,
    'the opening peak must hand off without a width jump');
  assert.ok(Math.abs(arm.at(arm.closeAt).extension - arm.open.extension) < .01);
  assert.ok(Math.abs(arm.at(arm.closeAt - 1).extension - arm.open.extension) < .1);
  assert.ok(arm.at(arm.closeAt + 32).extension < arm.open.extension);
  assert.equal(arm.at(arm.contact + 1).openness, 0);
  assert.deepEqual(arm.at(arm.beatDuration - 1), arm.rest);
  const loopEnd = arm.beatDuration * 30;
  assert.ok(Math.abs(radialTime(loopEnd - .001, 'piston').rotation + 2880) < 1e-5);
  assert.ok(Math.abs(radialTime(loopEnd, 'piston').rotation) < 1e-9);
  const drift = -(radialTime(2000, 'piston').rotation - radialTime(1000, 'piston').rotation);
  assert.ok(drift > 0 && drift < 6);
  const sought = arm.at(2300);
  arm.at(10000);
  assert.deepEqual(arm.at(2300), sought);
});

test('the piston seed inherits A’s angular impulse and damping without changing its open drift', () => {
  const a = createRadialScore(0, 'spin'), b = createRadialScore(0, 'piston');
  const speed = (time, study) => -(radialTime(time + .1, study).rotation - radialTime(time - .1, study).rotation) * 5000;
  assert.ok(Math.abs(speed(2000, 'piston') - 4) < 1e-7);
  for (let offset = -300; offset <= 1200; offset += 8) {
    const aImpulse = speed(a.contact + offset, 'spin') - 8;
    const bImpulse = speed(b.contact + offset, 'piston') - 4;
    assert.ok(Math.abs(aImpulse - bImpulse) < 1e-6, `piston momentum differs from A at contact ${offset}ms`);
  }
  // Six captions can repeat before the complete rotational loop does. Neither
  // that boundary nor the following opening may reset the hexagon's angle.
  for (const seam of [b.contact, b.contact + 1100, b.beatDuration, b.beatDuration * 6]) {
    const before = radialTime(seam - .01, 'piston'), after = radialTime(seam + .01, 'piston');
    assert.ok(after.rotation <= before.rotation && before.rotation - after.rotation < .01);
    assert.ok(Math.abs(speed(seam - .01, 'piston') - speed(seam + .01, 'piston')) < .1);
  }
});

test('the growing conversation uses all six Face actions and accents the opening peak', () => {
  assert.equal(new Set(GROWTH_FACES.map(face => face.motion)).size, 6);
  assert.ok(new Set(Array.from({ length: 8 }, (_, index) => GROWTH_FACES[growthFaceIndex(index)].motion)).size >= 5);
  const score = createGrowthMotion(400), peak = score.openingPeak;
  for (const face of GROWTH_FACES) {
    const timing = faceActionTiming(face);
    assert.equal(growthFaceClock(0, peak, timing, face.motion), timing.start);
    assert.ok(Math.abs(growthFaceClock(peak, peak, timing, face.motion) - timing.peak) < 1e-9);
    assert.ok(Math.abs(growthFaceClock(peak + .001, peak, timing, face.motion) - growthFaceClock(peak - .001, peak, timing, face.motion)) < .005);
    const end = timing.start + timing.duration + timing.travel;
    const endAt = peak + end - timing.peak;
    assert.equal(growthFaceClock(endAt + 300, peak, timing, face.motion), end);
    // Repetition must return from a held final pose to its identical initial
    // pose; never cut directly from an unfinished wave back to its beginning.
    let previous = end, wraps = 0;
    for (let age = endAt + 300; age < endAt + 6000; age += 8) {
      const clock = growthFaceClock(age, peak, timing, face.motion);
      assert.ok(clock >= 0 && clock <= end);
      if (clock < previous) { assert.equal(previous, end); assert.ok(clock < 8.001); wraps++; }
      previous = clock;
    }
    assert.ok(wraps >= 2);
  }
});

test('large strip arrivals approach their target without a whole-field spring reversal', () => {
  for (const study of ['closer', 'relay']) for (const [width, height] of [[1080, 1440], [1440, 1080]]) {
    const rows = createKineticRows(study, height);
    for (const row of rows) {
      const { entry } = kineticTiming(study, row.row, height);
      const target = kineticStrip(study, row, entry + 1200, width, height);
      let previousDistance = Infinity;
      for (let age = 0; age <= 1200; age += 8) {
        const pose = kineticStrip(study, row, entry + age, width, height);
        const distance = Math.hypot(pose.x - target.x, pose.y - target.y, pose.z - target.z);
        assert.ok(distance <= previousDistance + 1e-7, `${study} row ${row.row} reverses at ${age}ms`);
        assert.ok(pose.scale > 0 && pose.scale <= 1);
        assert.ok(pose.reveal >= 0 && pose.reveal <= 1);
        previousDistance = distance;
      }
      const seamBefore = kineticStrip(study, row, KINETIC_PERIOD[study] - .001, width, height);
      const seamAfter = kineticStrip(study, row, KINETIC_PERIOD[study], width, height);
      assert.equal(seamBefore.visible, seamAfter.visible);
      if (row.row === 0) {
        assert.equal(seamBefore.phase, seamAfter.phase);
        for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'scale', 'reveal'])
          assert.ok(Math.abs(seamBefore[key] - seamAfter[key]) < 1e-9);
      }
    }
  }
});

test('new editions preserve measured content space and deterministic opening geometry', () => {
  for (const width of [36, 200, 600]) {
    const kinetic = createKineticMotion(width), growth = createGrowthMotion(width);
    assert.ok(kinetic.open.innerEdge * KINETIC_SCALE * 2 - width >= 35.8);
    assert.ok(growth.open.innerEdge * GROWTH_SCALE * 2 - width >= 55.8);
    const index = 3, birth = index * GROWTH_STEP;
    assert.equal(growthBirth(index, birth - .001).visible, false);
    assert.equal(growthBirth(index, birth).visible, true);
    assert.deepEqual(growth.at(index, birth).pose, growth.rest);
    assert.ok(growth.at(index, birth + 32).pose.extension > growth.rest.extension);
    const frame = growth.at(index, birth + 200);
    growth.at(index, birth + 12000);
    assert.deepEqual(growth.at(index, birth + 200), frame);
  }
});

test('each upward impulse reaches older faces later, rebounds gently, and then holds', () => {
  const beat = 8, at = beat * GROWTH_STEP, settled = (beat - 1) * GROWTH_PITCH;
  assert.equal(growthCamera(at, beat), settled);
  assert.ok(growthCamera(at + 32, beat) > settled);
  assert.equal(growthCamera(at + 32, beat - 1), settled);
  assert.ok(growthCamera(at + GROWTH_RIPPLE_DELAY + 32, beat - 1) > settled);
  for (let distance = 0; distance <= 6; distance++) {
    const row = beat - distance;
    let peak = 0, minimumGap = Infinity;
    for (let age = 0; age < GROWTH_STEP; age += 8) {
      const travel = growthCamera(at + age, row);
      peak = Math.max(peak, travel);
      const nextY = (row + 1) * GROWTH_PITCH - growthCamera(at + age, row + 1);
      const y = row * GROWTH_PITCH - travel;
      minimumGap = Math.min(minimumGap, nextY - y);
    }
    assert.ok(peak > beat * GROWTH_PITCH);
    assert.ok(peak - beat * GROWTH_PITCH < GROWTH_PITCH * .06);
    assert.ok(minimumGap > 130, 'the travelling impulse must keep neighbouring faces apart');
    assert.equal(growthCamera(at + GROWTH_STEP - 1, row), beat * GROWTH_PITCH);
    assert.ok(Math.abs(growthCamera(at + GROWTH_STEP + .001, row) - beat * GROWTH_PITCH) < .001);
  }
});

test('endless growth keeps a stable bounded window while bouncing and seeking', () => {
  for (const height of [1080, 1440]) for (const time of [0, 1400, 3500, 30000, 1e8]) {
    const window = growthWindow(time, height);
    assert.ok(window.end - window.start < 20);
    assert.ok(window.start >= 0);
    const index = Math.floor(time / GROWTH_STEP);
    assert.ok(index >= window.start && index <= window.end);
    assert.deepEqual(growthWindow(index * GROWTH_STEP, height), growthWindow((index + 1) * GROWTH_STEP - 1, height));
    const face = growthFaceIndex(index), camera = growthCamera(time, index);
    growthCamera(time + 10000, index + 7);
    assert.equal(growthCamera(time, index), camera);
    assert.equal(growthFaceIndex(index), face);
    assert.ok(Number.isFinite(camera));
  }
});

test('custom birth intervals keep opening, camera ripples and visible rows on the same beat', () => {
  for (const interval of [300, 600, 1000, 2000, 4000]) {
    const score = createGrowthMotion(240, interval);
    const index = 12, birth = index * interval;
    assert.equal(growthBirth(index, birth - .001, interval).visible, false);
    assert.equal(growthBirth(index, birth, interval).visible, true);
    assert.deepEqual(score.at(index, birth).pose, score.rest);
    assert.ok(score.at(index, birth + 80).pose.extension > score.rest.extension);
    for (let beat = index; beat < index + 8; beat++) {
      for (const row of [beat, beat - 1, beat - 6]) {
        const at = beat * interval;
        const before = growthCamera(at - .001, row, interval);
        const after = growthCamera(at + .001, row, interval);
        assert.ok(Math.abs(after - before) < .02, 'overlapping impulses must not jump at a new birth');
        const later = growthCamera(at + 5000, row, interval);
        assert.ok(Number.isFinite(later));
      }
      const time = beat * interval + interval / 2;
      const window = growthWindow(time, 1440, interval);
      assert.ok(window.end - window.start < 24);
      for (let row = Math.max(0, beat - 12); row <= beat; row++) {
        const y = 720 + row * GROWTH_PITCH - growthCamera(time, row, interval);
        if (y > -120 && y < 1560) assert.ok(row >= window.start && row <= window.end);
      }
    }
  }
});

test('curved editions fill both formats and preserve material spacing around each curved baseline', () => {
  for (const study of ['arc', 'wave', 'eddy']) for (const [width, height] of [[1080, 1440], [1440, 1080]]) {
    const lanes = createCurveField(study, width, height);
    assert.ok(lanes.length >= 12 && lanes.length <= 30);
    assert.ok(lanes.filter(lane => lane.symbol).length >= 6);
    for (const lane of lanes) {
      const { curve, anchor } = lane;
      const p = curveAt(curve, anchor);
      assert.ok(Math.abs(Math.hypot(p.tx, p.ty) - 1) < 1e-10);
      const offset = onCurve(curve, anchor, 30);
      assert.ok(Math.abs(Math.hypot(offset.x - p.x, offset.y - p.y) - 30) < 1e-8);
      const next = curveAt(curve, anchor + .01);
      assert.ok(Math.abs(Math.hypot(next.x - p.x, next.y - p.y) - .01) < 1e-5);
      // A symbol centre remains on the same path as its adjacent type.
      const contour = bendContour(curve, anchor, [0, 0, 12, 20], 1);
      const [x, y] = pathCoordinates(contour);
      assert.ok(Math.abs(x - p.x) < .006 && Math.abs(y - p.y) < .006);
      assert.ok(!curvedWindow(curve, anchor, 150).includes('NaN'));
    }
  }
});

test('curved gestures keep fixed-size contents clear and close without a concentration jump', () => {
  for (const width of [40, 200, 386]) for (const lane of [0, 3, 8]) {
    const score = createCurvedScore(width, lane);
    const open = score.pose(score.openDuration + 100);
    assert.ok(open.innerEdge * .43 * 2 - width >= 35.8);
    const boundary = score.duration;
    const before = score.pose(boundary - 1), rest = score.pose(-1);
    assert.ok(Math.abs(before.openness - rest.openness) < .001);
    assert.ok(Math.abs(before.extension - rest.extension) < .01);
    // Arbitrary seeks return the same material pose and automatic cue.
    const age = curvedGestureTime(17000, lane, score.duration);
    const pose = score.pose(age);
    score.pose(curvedGestureTime(25000, lane, score.duration));
    assert.deepEqual(score.pose(age), pose);
    const delta = curvedDrift(17001, lane) - curvedDrift(17000, lane);
    assert.ok(Math.abs(delta) < .035);
  }
});

test('the wavefront stays straight through staggered cells and keeps its sweep duration in both formats', () => {
  for (const [width, height] of [[1080, 1440], [1440, 1080]]) {
    const { lanes, stagger, sweepDuration } = createArrayWave(width, height);
    const cells = lanes.flat();
    assert.equal(new Set(cells.map(cell => cell.id)).size, cells.length);
    assert.ok(lanes.every(lane => lane.length));
    const phases = lanes.map(lane => lane[0].x + lane[0].y / (176 / 136));
    lanes.forEach((lane, i) => lane.forEach(cell =>
      assert.ok(Math.abs(cell.x + cell.y / (176 / 136) - phases[i]) < 1e-8)));
    phases.slice(1).forEach((phase, i) => assert.ok(Math.abs(phase - phases[i] - 136) < 1e-8));
    assert.equal(sweepDuration, (Math.ceil(width / 136) + Math.ceil(height / 88) + 2) * 88);
    assert.ok(Math.abs(stagger * (lanes.length - 1) - sweepDuration) < 1e-8);
    // Reversing the score changes travel direction, not the shape of its front.
    lanes.forEach((_, i) => assert.ok(Math.abs(i * stagger + (lanes.length - 1 - i) * stagger - sweepDuration) < 1e-8));
  }
});

test('intro swipes and downward drift are deterministic when seeking and independent of sampling frequency', () => {
  const camera = createFreeCamera();
  const sought = freeCameraAt(createFreeCamera(12000), 12000);
  for (const fps of [30, 60, 144]) {
    for (let frame = 0; frame < fps * 12; frame++) freeCameraAt(camera, frame * 1000 / fps);
    assert.deepEqual(freeCameraAt(camera, 12000), sought);
  }
  assert.equal(freeCameraAt(camera, 500).y, -.5 * FREE_AUTO_SCROLL_SPEED);
  assert.equal(freeCameraAt(camera, 500).x, 0);
  assert.ok(sought.y < -12 * FREE_AUTO_SCROLL_SPEED - 400);
  assert.ok(Math.abs(sought.vx) < 1e-10);
  assert.ok(Math.abs(sought.vy + FREE_AUTO_SCROLL_SPEED) < 1e-10);
});

test('the paper swipes right/down then left/down with continuous release and decaying momentum', () => {
  const camera = createFreeCamera();
  const first = freeCameraAt(camera, 1000), second = freeCameraAt(camera, 2500);
  // The paper moves opposite to its camera coordinates.
  assert.ok(first.vx < -900 && first.vy < -500);
  assert.ok(second.vx > 900 && second.vy < -500);
  for (const swipe of FREE_INTRO_SWIPES) {
    for (const time of [swipe.start, swipe.start + swipe.duration]) {
      const before = freeCameraAt(camera, time - .001), at = freeCameraAt(camera, time), after = freeCameraAt(camera, time + .001);
      assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < .01);
      assert.ok(Math.hypot(after.vx - before.vx, after.vy - before.vy) < .012);
      assert.ok(Math.abs((after.x - before.x) / .000002 - at.vx) < .01);
      assert.ok(Math.abs((after.y - before.y) / .000002 - at.vy) < .01);
    }
    const release = swipe.start + swipe.duration;
    assert.ok(Math.abs(freeCameraAt(camera, release + 500).vx) < Math.abs(freeCameraAt(camera, release).vx));
  }
  // Taking over during the first stroke prevents the second scripted swipe.
  const position = freeCameraAt(camera, 1100);
  const manual = { ...position, vx: -100, vy: -60, at: 1100, mode: 'coast' };
  assert.ok(freeCameraAt(manual, 2500).vx < 0);
});

test('a release inherits direction and speed, then coasts without a position or velocity jump', () => {
  const release = { mode: 'coast', x: 80, y: -190, vx: 300, vy: 600, at: 2000 };
  assert.deepEqual(freeCameraAt(release, 2000), { x: 80, y: -190, vx: 300, vy: 600 });
  const early = freeCameraAt(release, 2010), later = freeCameraAt(release, 2400);
  assert.ok(early.x > release.x && early.y > release.y);
  assert.ok(later.vx > 0 && later.vx < early.vx);
  assert.ok(later.vy > 0 && later.vy < early.vy);
  const settled = freeCameraAt(release, 12000);
  assert.ok(Math.abs(settled.vx) < 1e-10);
  assert.ok(Math.abs(settled.vy + FREE_AUTO_SCROLL_SPEED) < 1e-10);
});

test('holding the paper stops drift and automatic motion returns gradually after release', () => {
  const held = { mode: 'held', x: 500, y: 270, vx: 0, vy: 0, at: 2000 };
  assert.deepEqual(freeCameraAt(held, 2000), freeCameraAt(held, 9000));
  const release = { ...held, mode: 'coast' };
  assert.deepEqual(freeCameraAt(release, 2800), { x: 500, y: 270, vx: 0, vy: 0 });
  const start = freeCameraAt(release, 2850), justAfter = freeCameraAt(release, 2851);
  assert.ok(Math.abs(start.vy - justAfter.vy) < .001);
  assert.ok(Math.abs(start.y - justAfter.y) < .001);
  assert.ok(freeCameraAt(release, 3400).vy < 0);
});

test('pointer release ignores old travel after a held stop and bounds extreme flicks', () => {
  assert.deepEqual(freeReleaseVelocity([{ x: 0, y: 0, time: 0 }, { x: 50, y: 25, time: 50 }]), { vx: 1000, vy: 500 });
  assert.deepEqual(freeReleaseVelocity([{ x: 0, y: 0, time: 0 }, { x: 50, y: 25, time: 50 }, { x: 50, y: 25, time: 250 }]), { vx: 0, vy: 0 });
  const flick = freeReleaseVelocity([{ x: 0, y: 0, time: 0 }, { x: 1000, y: 1000, time: 10 }]);
  assert.ok(Math.hypot(flick.vx, flick.vy) <= 2400.001);
  assert.ok(flick.vx > 0 && flick.vy > 0);
});

test('the endless paper preserves contents when revisiting any world coordinate', () => {
  const home = freeCells(freeWindow(0, 0, 1080, 1440));
  for (const [x, y] of [[-2000, -9000], [1e8, -1e8], [9000, 3500]]) {
    const window = freeWindow(x, y, 1080, 1440);
    const cells = freeCells(window);
    assert.ok(cells.length > 0 && cells.length < 400);
    assert.equal(new Set(cells.map(cell => cell.id)).size, cells.length);
    assert.deepEqual(cells, freeCells(window));
  }
  assert.deepEqual(home, freeCells(freeWindow(0, 0, 1080, 1440)));
  const adjacent = freeCells(freeWindow(1440, 180, 1080, 1440));
  for (const cell of home) {
    const same = adjacent.find(other => other.id === cell.id);
    if (same) assert.deepEqual(same, cell);
  }
});

test('the drifting reading field keeps shared baselines, uneven anchors, and both open and closed marks', () => {
  const sheet = Array.from({ length: FREE_SHEET_ROWS }, (_, row) => createFreeLine(0, row)).flat();
  const symbols = sheet.filter(cell => cell.symbol);
  assert.ok(symbols.some(cell => cell.openAtRest));
  assert.ok(symbols.some(cell => !cell.openAtRest));
  const restingWidths = Array.from({ length: 8 }, (_, seed) =>
    Array.from({ length: FREE_SHEET_ROWS }, (_, row) => createFreeLine(0, row, seed)).flat()
      .filter(cell => cell.symbol && cell.openAtRest).map(cell => Math.round(cell.halfWidth))).flat();
  assert.ok(new Set(restingWidths).size >= 3);
  const baselines = Array.from({ length: FREE_SHEET_ROWS }, (_, row) => createFreeLine(0, row)[0].y);
  const rowSteps = baselines.slice(1).map((y, i) => Math.round(y - baselines[i]));
  assert.equal(new Set(rowSteps).size, 1);
  assert.ok(sheet.every(cell => createFreeLine(0, cell.row).every(other => other.y === cell.y)));
  assert.equal(createFreeLine(0, 1).length, 1);
  assert.ok(sheet.filter(cell => !cell.symbol).every(cell => cell.x - cell.halfWidth >= 0 && cell.x + cell.halfWidth <= 1080));
  assert.ok(sheet.filter(cell => !cell.symbol).length <= sheet.length * .4);
  assert.ok(!sheet.some(cell => ['In', 'No', 'Particular', 'Order'].includes(cell.word)));
});

test('automatic gestures use slightly closer, uneven cues without interrupting one another or synchronizing sheets', () => {
  const firstStarts = [];
  for (const column of [-3, 0, 4]) for (const tileY of [-2, 0, 5]) {
    const symbols = Array.from({ length: FREE_SHEET_ROWS }, (_, row) => createFreeLine(column, tileY * FREE_SHEET_ROWS + row)).flat().filter(cell => cell.symbol);
    const starts = [];
    for (let time = 0; time < FREE_CUE_INTERVAL * 24; time += 100) {
      const active = symbols.map(cell => ({ cell, age: freeAutoAge(cell, time) })).filter(({ age }) => Number.isFinite(age));
      assert.equal(active.length, 1);
      assert.ok(active[0].age >= 0);
      const start = time - active[0].age;
      if (!starts.length || Math.abs(start - starts.at(-1)) > .001) starts.push(start);
      // Seeking later and then returning must preserve the same cue and pose age.
      freeAutoAge(active[0].cell, time + 100000);
      assert.equal(freeAutoAge(active[0].cell, time), active[0].age);
    }
    const gaps = starts.slice(1).map((start, i) => start - starts[i]);
    assert.ok(gaps.every(gap => gap >= 6900 && gap <= 7900));
    assert.ok(new Set(gaps.map(Math.round)).size > 8);
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    assert.ok(mean > 7300 && mean < 7500);
    firstStarts.push(starts[0]);
    for (const start of starts.slice(1)) {
      // Across the exact boundary the old gesture has had its full interval;
      // the new one starts at zero, even if it happens to select the same mark.
      const before = symbols.map(cell => freeAutoAge(cell, start - .001)).filter(Number.isFinite);
      const after = symbols.map(cell => freeAutoAge(cell, start + .001)).filter(Number.isFinite);
      assert.equal(before.length, 1);
      assert.equal(after.length, 1);
      assert.ok(before[0] > 6899);
      assert.ok(after[0] < .002);
    }
  }
  assert.equal(new Set(firstStarts.map(Math.round)).size, firstStarts.length);
});

test('opening shifts nearby words continuously and returns without integration drift', () => {
  const cells = [-1, 0, 1].flatMap(column => createFreeLine(column, 2));
  const widths = cells.map(cell => cell.halfWidth);
  const layout = createFreeLayout(cells);
  const initial = cells.map(cell => cell.x);
  assert.deepEqual(layout(widths), initial);
  const open = [...widths]; open[1] += 150;
  const shifted = layout(open);
  assert.equal(shifted[1], initial[1]);
  assert.ok(shifted[0] < initial[0]);
  assert.ok(shifted[2] > initial[2]);
  assert.ok(shifted[2] <= initial[2] + 150);
  assert.deepEqual(shifted, layout(open));
  assert.deepEqual(layout(widths), initial);
  let previous = initial;
  for (let extra = 1; extra <= 150; extra++) {
    const nextWidths = [...widths]; nextWidths[1] += extra;
    const next = layout(nextWidths);
    assert.ok(next.every((position, i) => Math.abs(position - previous[i]) <= 1.001));
    previous = next;
  }
});
