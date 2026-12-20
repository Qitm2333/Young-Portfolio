import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createMotionSampler, DEFAULT_SETTINGS } = await server.ssrLoadModule('/projects/torras-little-ice/hex-flow/motion.ts');
const { stepLayoutSpring, faceReleaseAt } = await server.ssrLoadModule('/projects/torras-little-ice/playground/layoutMotion.ts');
const { StringMotion, stringProfile, stringSpan } = await server.ssrLoadModule('/projects/torras-little-ice/playground/stringMotion.ts');
const { StringWorld, slackSag } = await server.ssrLoadModule('/projects/torras-little-ice/playground/stringWorld.ts');
const { createPlayer, DEFAULT_CONTROLS } = await server.ssrLoadModule('/projects/torras-little-ice/playground/player.ts');
const { faceEnvelope, faceContour, faceClipContour } = await server.ssrLoadModule('/projects/torras-little-ice/playground/faceGeometry.ts');

test('Face clips at zero padding without ever scaling the text', () => {
  const probe = createMotionSampler(DEFAULT_SETTINGS);
  const offset = probe.frame('open', probe.openDuration, 0).innerEdge;
  const slope = (probe.frame('open', probe.openDuration, 400).innerEdge - offset) / 400;
  for (const scale of [.3, .64]) for (const [width, height] of [[42, 29], [352, 67]]) {
    for (const motion of ['sway', 'wave', 'blink', 'bounce', 'breathe', 'dash']) {
      const bounds = faceEnvelope(width, height, motion);
      const content = Math.max(width + 40, bounds.x * 2 + 24);
      const spread = (content / (2 * scale) - offset + 2) / slope;
      const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread });
      let visibleOnOpening = false, fullyVisible = false;
      for (const leg of ['open', 'close']) {
        const duration = leg === 'open' ? sampler.openDuration : sampler.closeDuration;
        for (let time = 0; time <= duration; time += 8) {
          const pose = sampler.frame(leg, time);
          const p = Math.max(0, Math.min(1, pose.extension / Math.max(12, Math.min(spread * .55, 120))));
          const eyeProgress = p * p * (3 - 2 * p);
          const eyeX = 19 + Math.max(0, offset + slope * Math.max(0, pose.extension) - 5 / scale - 19) * eyeProgress;
          const eyeSize = 1 - .25 * eyeProgress;
          const polygon = faceClipContour(pose.path, bounds, scale, 1, eyeX, eyeSize, pose.extension, 3.35);
          const rows = polygon.slice(0, polygon.length / 2);
          const center = rows[rows.length >> 1].x;
          if (leg === 'open' && time < sampler.openingPeak && center > 2) visibleOnOpening = true;
          if (leg === 'open' && rows.every(point => point.x >= bounds.x)) fullyVisible = true;
          // Independently check every painted contour point against the clip
          // polygon, including the bands between its vertices.
          for (const [a, b, c] of faceContour(pose.path)) for (let i = 0; i <= 16; i++) {
            const t = i / 16;
            const x = Math.abs((1 - t) ** 2 * a.x + 2 * (1 - t) * t * b.x + t * t * c.x) * scale;
            const y = ((1 - t) ** 2 * a.y + 2 * (1 - t) * t * b.y + t * t * c.y) * scale;
            for (const py of [y, -y]) {
              const row = rows.findIndex(point => point.y >= py);
              if (row <= 0) continue;
              const a = rows[row - 1], b = rows[row];
              const edge = a.x + (b.x - a.x) * (py - a.y) / (b.y - a.y);
              assert.ok(edge === 0 || edge + 1.675 * scale <= x + 1e-5, `${motion} ${leg} ${time}: clip stays clear of contour`);
            }
          }
          for (const point of rows) assert.ok(point.x === 0 || point.x <= (eyeX - 8.5 * eyeSize) * scale + 1e-5);
        }
      }
      assert.ok(visibleOnOpening, `${motion}: reveals during opening`);
      assert.ok(fullyVisible, `${motion}: the full action has room at rest`);
    }
  }
});

test('width changes keep momentum, rebound gently, and settle independently of frame rate', () => {
  const follow = hz => {
    let state = { position: 160, velocity: 0 }, peak = 0;
    for (let i = 0; i < hz * 2; i++) {
      state = stepLayoutSpring(state.position, state.velocity, 800, 1 / hz);
      peak = Math.max(peak, state.position);
    }
    assert.ok(peak > 800 && peak < 835, `gentle rebound: ${peak}`);
    assert.ok(Math.abs(state.position - 800) < .015);
    assert.ok(Math.abs(state.velocity) < .08);
    return state;
  };
  for (const hz of [30, 60, 120]) follow(hz);
  const moving = stepLayoutSpring(160, 0, 800, .1);
  const retargeted = stepLayoutSpring(moving.position, moving.velocity, 240, 0);
  assert.equal(retargeted.position, moving.position);
  assert.equal(retargeted.velocity, moving.velocity);
});

test('a face sequence turns at maximum compression instead of reversing at hex contact', () => {
  for (const variant of ['velocity-spring', 'velocity-spring-2']) {
    for (const returnSpeedLimit of [430, 3000]) {
      for (const spread of [120, 400, 900]) {
        const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant, spread, returnSpeedLimit });
        const turn = sampler.closingTurnaround;
        assert.ok(turn > sampler.closingContact);
        assert.ok(sampler.closingVelocityAt(turn - 2) < 0);
        assert.ok(sampler.closingVelocityAt(turn + 2) > 0);
        assert.ok(Math.abs(sampler.closingVelocityAt(turn)) < .02);

        const closed = sampler.frame('close', turn);
        const before = sampler.frame('close', turn - .5);
        const after = sampler.frame('close', turn + .5);
        const rebound = { extension: closed.extension, orbit: closed.phaseNow, orbitVelocity: (after.phaseNow - before.phaseNow) * 1000 };
        assert.ok(rebound.extension < 0);
        const release = time => {
          const state = faceReleaseAt(time, rebound);
          return sampler.frame('open', state.clock, spread, false, false, state);
        };
        const start = release(0);
        assert.ok(Math.abs(start.extension - closed.extension) < 1e-10);
        assert.ok(Math.abs(start.phaseNow - closed.phaseNow) < 1e-10);
        assert.equal(start.path, closed.path);
        assert.ok(Math.abs((release(.01).extension - start.extension) / .00001) < 1);
        assert.ok(Math.abs((release(.01).phaseNow - start.phaseNow) / .00001 - rebound.orbitVelocity) < .01);

        let previous = start;
        for (let time = 4; time <= sampler.openDuration + 120; time += 4) {
          const frame = release(time);
          assert.ok(frame.phaseNow >= previous.phaseNow - 1e-8, 'line circulation never reverses');
          assert.ok(!frame.path.includes('NaN'));
          previous = frame;
        }
        assert.ok(Math.abs(previous.extension - spread) < .03);
        assert.ok(Math.abs(previous.phaseNow - 3) < .0001);
    }
    }
  }
});

test('string opening is one continuous span and starts a symmetric vibration at its center', () => {
  const rest = 20, target = 380;
  assert.equal(stringSpan(rest, target, 0), rest);
  assert.equal(stringSpan(rest, target, 1), target);
  assert.ok(stringSpan(rest, target, .5) > stringSpan(rest, target, .49));
  assert.ok(stringSpan(rest, target, 1.15) > target);
  assert.equal(stringProfile(.4, 0), 0);
  assert.equal(stringProfile(.4, 1), 0);
  const motion = new StringMotion();
  motion.pluck(.5, -190);
  motion.advance(1 / 60, 80);
  assert.ok(motion.sample(.5) < 0);
  assert.ok(Math.abs(motion.sample(.3) - motion.sample(.7)) < 1e-8);
});

test('a held string releases without a position jump and repeated plucks preserve existing motion', () => {
  const motion = new StringMotion();
  const at = .43, pull = -37;
  const held = position => pull * stringProfile(at, position);
  motion.release(at, pull);
  for (let sample = .05; sample < 1; sample += .05) {
    assert.ok(Math.abs(motion.sample(sample) - held(sample)) < 3.5, `release continuity at ${sample}`);
  }
  assert.equal(motion.sample(0), 0);
  assert.equal(motion.sample(1), 0);
  const before = Array.from({ length: 9 }, (_, index) => motion.sample((index + 1) / 10));
  motion.pluck(.72, -210);
  for (let index = 0; index < before.length; index++) {
    assert.equal(motion.sample((index + 1) / 10), before[index]);
  }
  motion.advance(1 / 60, 360);
  assert.ok(Array.from({ length: 9 }, (_, index) => motion.sample((index + 1) / 10))
    .some((value, index) => Math.abs(value - before[index]) > .01));
});

test('string vibration stays finite across frame rates and settles at its fixed endpoints', () => {
  const run = hz => {
    const motion = new StringMotion();
    motion.release(.22, 46, -280);
    motion.pluck(.78, 170);
    for (let frame = 0; frame < hz * 3; frame++) motion.advance(1 / hz, 280);
    const shape = Array.from({ length: 33 }, (_, index) => motion.sample(index / 32));
    assert.ok(shape.every(Number.isFinite));
    assert.equal(shape[0], 0);
    assert.equal(shape.at(-1), 0);
    assert.ok(Math.max(...shape.map(Math.abs)) < .5);
    // Let the remaining subpixel vibration decay without imposing a hard cutoff.
    for (let frame = 0; frame < hz * 2; frame++) motion.advance(1 / hz, 280);
    assert.equal(motion.active, false);
    return shape;
  };
  const reference = run(60);
  for (const hz of [30, 120]) {
    const shape = run(hz);
    assert.ok(Math.max(...shape.map((value, index) => Math.abs(value - reference[index]))) < .03);
  }
});

test('a slack string keeps its material length as its brackets squeeze inward', () => {
  const span = 240, length = 384;
  const sag = slackSag(span, length);
  let measured = 0, previous = 0;
  for (let index = 1; index <= 256; index++) {
    const y = sag * Math.sin(Math.PI * index / 256);
    measured += Math.hypot(span / 256, y - previous);
    previous = y;
  }
  assert.ok(sag > 0);
  assert.ok(Math.abs(measured - length) < .2);
  assert.equal(slackSag(length, length), 0);
  assert.equal(slackSag(length + 50, length), 0);
});

test('dropped blocks load the string, remain finite and respect the cargo limit', () => {
  const world = new StringWorld();
  world.setGeometry({ width: 640, height: 400, span: 384 });
  world.spawn(320, 90, () => .5);
  const startY = world.blocks[0].y;
  for (let frame = 0; frame < 180; frame++) world.advance(1 / 60);
  assert.equal(world.blocks.length, 1);
  assert.ok(world.blocks[0].y > startY + 60);
  assert.ok(world.blocks[0].y < 230, 'the string supports the block');
  assert.ok(world.displacement(.5) > 1, 'cargo bends the string');
  assert.equal(world.displacement(0), 0);
  assert.ok(Math.abs(world.displacement(1)) < 1e-8);
  for (let index = 0; index < 9; index++) assert.equal(world.spawn(320, 90, () => .5), true);
  assert.equal(world.spawn(320, 90, () => .5), false);
  for (let frame = 0; frame < 180; frame++) world.advance(1 / 60);
  for (const block of world.blocks) {
    assert.ok([block.x, block.y, block.vx, block.vy, block.angle, block.spin].every(Number.isFinite));
  }
});

test('clear visibly squeezes and throws the brackets while ejecting cargo at different frame rates', () => {
  const run = (hz, geometry) => {
    const world = new StringWorld();
    world.setGeometry(geometry);
    assert.equal(world.beginClear(), false, 'an empty string closes directly');
    for (const at of [.3, .5, .7]) world.spawn(geometry.width * at, geometry.height / 2 - 110, () => .5);
    for (let frame = 0; frame < hz * 3; frame++) world.advance(1 / hz);
    assert.equal(world.beginClear(), true);
    assert.equal(world.spawn(geometry.width / 2, 90), false, 'no new cargo during the clear');
    let min = 0, max = 0, release = null, releases = 0, fastestLaunch = 0;
    for (let frame = 0; frame < hz * 3; frame++) {
      const offset = world.advanceDrive(1 / hz);
      min = Math.min(min, offset); max = Math.max(max, offset);
      world.setGeometry({ ...geometry, span: geometry.span + offset });
      const nextRelease = world.takeClearRelease();
      if (nextRelease) { release = nextRelease; releases++; }
      world.advance(1 / hz, true, Boolean(release));
      for (const block of world.blocks) fastestLaunch = Math.max(fastestLaunch, -block.vy);
      assert.ok(Number.isFinite(world.displacement(.5)));
      assert.equal(world.displacement(0), 0);
    }
    assert.ok(min < -geometry.span * .3, `visible charge: ${min}`);
    assert.ok(max > geometry.span * .06, `visible outward release: ${max}`);
    assert.notEqual(release, null, 'the outward turn hands off directly to the player');
    assert.equal(max, release.offset, 'handoff carries the actual maximum span');
    assert.ok(release.elapsed >= 0 && release.elapsed < 1000 / hz, 'carry the unused portion of the turning frame');
    assert.equal(world.spanOffset, release.offset, 'the world never starts a second spring back to the old width');
    if (geometry.maxSpan) assert.ok(geometry.span + max < geometry.maxSpan, 'the spring turns before the viewport clamp');
    assert.ok(fastestLaunch > 250, `cargo is launched: ${fastestLaunch}`);
    assert.equal(world.blocks.length, 0);
    assert.equal(releases, 1);
    world.finishClear();
    assert.equal(world.clearing, false);
    assert.equal(world.spanOffset, 0);
    return { min, max };
  };
  for (const geometry of [{ width: 1056, height: 536, span: 384 }, { width: 358, height: 400, span: 270, maxSpan: 298.5 }]) {
    const reference = run(60, geometry);
    for (const hz of [30, 120]) {
      const result = run(hz, geometry);
      assert.ok(Math.abs(result.min - reference.min) < 1);
      assert.ok(Math.abs(result.max - reference.max) < 1);
    }
  }
});

test('the string player gives the outer turn room, then retracts without a width reset or renewed slack', t => {
  const advance = playerClock(t);
  for (const hz of [30, 60, 120]) {
    for (const canvasWidth of [358, 1056]) {
      const world = new StringWorld();
      // Keep the previously approved 800ms cargo rhythm as a reference too.
      const controls = { ...DEFAULT_CONTROLS, stringClearReturnTime: 800 };
      const stage = { clientWidth: canvasWidth, clientHeight: 536, dataset: {}, style: { setProperty() {} } };
      const node = { setAttribute() {} };
      let frame, player;
      player = createPlayer(stage, node, node, {
        cube: false, initiallyOpen: false, controls,
        onPhase() {}, onVisual() {},
        paintString(next) {
          if (next.phase === 'rest' && frame?.phase !== 'rest') world.finishClear();
          frame = next; world.setGeometry(next);
        },
      });
      const step = () => advance(1000 / hz);
      player.update(controls, 320); player.open();
      for (let i = 0; i < hz * 3; i++) step();
      assert.equal(player.phase, 'open');
      const restSpan = frame.span;
      for (const at of [.35, .5, .65]) world.spawn(canvasWidth * at, 158, () => .5);
      for (let i = 0; i < hz * 3; i++) world.advance(1 / hz);
      assert.equal(world.beginClear(), true);
      let handoff = null, closeAge = 0, firstSpan = null, oldWidthCrossings = 0, previousSpan = restSpan;
      let turnSpan = null, breathingSpan = null;
      for (let i = 0; i < hz * 3; i++) {
        step();
        if (world.clearing) player.pullString(world.advanceDrive(1 / hz));
        const release = world.takeClearRelease();
        if (release) {
          const atPeak = frame.span;
          player.releaseString(release);
          handoff = release; firstSpan = frame.span;
          turnSpan = atPeak;
          assert.equal(player.phase, 'closing', 'no settling stage before the actual close');
          assert.ok(atPeak - firstSpan >= 0 && atPeak - firstSpan < 5, 'continuous span at the outer turn');
          assert.ok(firstSpan > restSpan + 15, 'close starts from the stretched width, not the old open width');
        }
        world.advance(1 / hz, player.phase === 'open' || player.phase === 'opening' || world.stage === 'returning', player.phase === 'closing');
        if (handoff && player.phase === 'closing') {
          closeAge += 1000 / hz;
          if (breathingSpan === null && closeAge >= 120) breathingSpan = frame.span;
          if (previousSpan >= restSpan && frame.span < restSpan) oldWidthCrossings++;
          if (closeAge > 150 && previousSpan > restSpan / 2) {
            assert.ok(frame.span < previousSpan, 'no stop or second outward stroke during the main return');
          }
          if (frame.span < restSpan / 4) {
            assert.ok(Math.abs(world.displacement(.5)) < 1, 'the shrinking string does not jitter at the final join');
          }
        }
        previousSpan = frame.span;
      }
      assert.notEqual(handoff, null);
      assert.ok(breathingSpan < turnSpan, 'turnaround remains in motion instead of holding a static pose');
      assert.ok(breathingSpan > turnSpan * .94, 'the outward stretch stays readable before accelerating inward');
      assert.equal(oldWidthCrossings, 1, 'cross the old open width once, without stopping there');
      assert.equal(player.phase, 'rest');
      assert.equal(world.stage, 'idle');
      assert.equal(world.blocks.length, 0);
      assert.ok(Math.abs(world.displacement(.5)) < .02);
      // The slower turnaround is local to cargo clearing. Empty-string closing
      // still uses the selected M-2 trajectory with its original duration.
      player.open();
      for (let i = 0; i < hz * 3; i++) step();
      player.close();
      for (let i = 0; i < hz / 5; i++) step();
      assert.ok(frame.span < restSpan * .8, 'ordinary closing keeps its prompt original response');
      player.destroy();
    }
  }
});

function playerClock(t) {
  let now = 1000, serial = 0;
  const callbacks = new Map();
  t.mock.method(performance, 'now', () => now);
  const globals = {
    document: { hidden: false, addEventListener() {}, removeEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: callback => { const id = ++serial; callbacks.set(id, callback); return id; },
    cancelAnimationFrame: id => callbacks.delete(id),
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  return ms => {
    now += ms;
    const pending = [...callbacks.values()]; callbacks.clear();
    pending.forEach(callback => callback(now));
  };
}

test('mobile padding fits brackets and natural content by the same scale', t => {
  playerClock(t);
  for (const canvasWidth of [288, 358, 1056]) {
    let previous;
    for (const padding of [8, 32, 64]) {
      let visual;
      const stage = { clientWidth: canvasWidth, clientHeight: 536, dataset: {}, style: { setProperty() {} } };
      const node = { setAttribute() {} };
      const player = createPlayer(stage, node, node, {
        cube: false, initiallyOpen: false, controls: { ...DEFAULT_CONTROLS, padding },
        onPhase() {}, onVisual(next) { visual = next; },
      });
      player.update({ ...DEFAULT_CONTROLS, padding }, 460);
      assert.ok(Math.abs(visual.content / visual.fit - 460) < 1e-8, 'natural content stays intact');
      assert.ok(Math.abs(visual.scale / visual.fit - (canvasWidth <= 470 ? .30 : .35)) < 1e-8);
      if (canvasWidth < 470 && previous) {
        assert.ok(visual.scale < previous.scale, 'more padding also shrinks brackets');
        assert.ok(Math.abs(visual.content / visual.scale - previous.content / previous.scale) < 1e-8, 'content-to-bracket proportion stays constant');
      }
      previous = visual;
      player.destroy();
    }
  }
});

test('Face keeps one responsive scale while short and long entries change bracket width', t => {
  const step = playerClock(t);
  let visual;
  const stage = { clientWidth: 358, clientHeight: 400, dataset: {}, style: { setProperty() {} } };
  const node = { setAttribute() {} };
  const controls = { ...DEFAULT_CONTROLS, padding: 0 };
  const player = createPlayer(stage, node, node, {
    cube: false, face: true, elasticWidth: true, initiallyOpen: false, controls,
    onPhase() {}, onVisual(next) { visual = next; },
  });
  player.update(controls, 82, 350);
  const fit = visual.fit;
  player.open();
  for (let i = 0; i < 250; i++) step(1000 / 120);
  const shortStretch = visual.stretch;
  for (const content of [350, 75, 250, 82]) {
    player.update(controls, content, 350);
    for (let i = 0; i < 200; i++) {
      step(1000 / 120);
      assert.equal(visual.fit, fit, 'anticipation and width spring never change the font scale');
    }
    if (content === 350) assert.ok(visual.stretch > shortStretch * 2, 'brackets still follow content width');
  }
  player.close();
  for (let i = 0; i < 400; i++) {
    step(1000 / 120);
    assert.equal(visual.fit, fit, 'return never restores a different font scale');
  }
  player.destroy();
});

test('String return time changes main travel, leaves spring settling free, and stays local to String', t => {
  const step = playerClock(t);
  const run = (duration, string, clearTime) => {
    const controls = { ...DEFAULT_CONTROLS, stringReturnTime: duration, stringClearReturnTime: clearTime ?? DEFAULT_CONTROLS.stringClearReturnTime };
    const stage = { clientWidth: 1056, clientHeight: 536, dataset: {}, style: { setProperty() {} } };
    const node = { setAttribute() {} };
    let visual;
    const player = createPlayer(stage, node, node, {
      cube: false, initiallyOpen: false, controls,
      onPhase() {}, onVisual(next) { visual = next; },
      paintString: string ? () => {} : undefined,
    });
    player.update(controls, 320); player.open();
    for (let i = 0; i < 360; i++) step(1000 / 120);
    assert.equal(player.phase, 'open');
    const opened = visual.stretch;
    if (clearTime !== undefined) player.releaseString({ offset: 40, elapsed: 0 });
    else player.close();
    let at200, contact, end;
    for (let i = 1; i <= 720; i++) {
      step(1000 / 120);
      if (i === 24) at200 = visual.stretch / opened;
      if (!contact && visual.stretch <= 0) contact = i * 1000 / 120;
      if (player.phase === 'rest') { end = i * 1000 / 120; break; }
    }
    assert.ok(end, 'settles without a forced cutoff');
    assert.ok(end > contact + 100, 'spring continues after main travel');
    player.destroy();
    return { at200, contact, end };
  };
  const fast = run(300, true), standard = run(800, true), slow = run(2000, true);
  assert.ok(fast.at200 < standard.at200 && standard.at200 < slow.at200, 'the control changes motion, not just its end timer');
  assert.ok(fast.contact < standard.contact && standard.contact < slow.contact);
  assert.ok(fast.end < standard.end && standard.end < slow.end);
  assert.deepEqual(run(300, false), run(2000, false), 'other modes retain their own return timing');
  assert.equal(DEFAULT_CONTROLS.stringReturnTime, 800);
  assert.equal(DEFAULT_CONTROLS.stringClearReturnTime, 600);
  const clearFast = run(800, true, 600), clearSlow = run(800, true, 800);
  assert.ok(clearFast.contact < clearSlow.contact && clearFast.end < clearSlow.end, '600ms after clearing is quicker than the ordinary 800ms reference');
  const independent = run(2000, true, 600);
  assert.equal(clearFast.contact, independent.contact);
  assert.equal(clearFast.end, independent.end);
  assert.ok(Math.abs(clearFast.at200 - independent.at200) < 1e-9, 'clearing has its own timing independent of ordinary return');
});
