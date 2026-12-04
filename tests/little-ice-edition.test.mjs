import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createFreeLine, freeWindow, freeCells, createFreeLayout, freeAutoAge, FREE_CUE_INTERVAL, FREE_SHEET_ROWS } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/freeCanvas.ts');
const { createFreeCamera, freeCameraAt, freeReleaseVelocity, FREE_AUTO_SCROLL_SPEED } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/freeCamera.ts');
const { createArrayWave } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/arrayWave.ts');
const { createCurveField, curveAt, onCurve, bendContour, curvedWindow, curvedGestureTime, curvedDrift, pathCoordinates } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/curvedField.ts');
const { createCurvedScore } = await server.ssrLoadModule('/projects/torras-little-ice/motion-edition/CurvedEdition.tsx');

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

test('downward drift is slow, deterministic when seeking, and independent of sampling frequency', () => {
  const camera = createFreeCamera();
  const sought = freeCameraAt(createFreeCamera(12000), 12000);
  for (const fps of [30, 60, 144]) {
    for (let frame = 0; frame < fps * 12; frame++) freeCameraAt(camera, frame * 1000 / fps);
    assert.deepEqual(freeCameraAt(camera, 12000), sought);
  }
  assert.equal(sought.y, -12 * FREE_AUTO_SCROLL_SPEED);
  assert.equal(sought.x, 0);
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
