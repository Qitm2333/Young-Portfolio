import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createMotionSampler, DEFAULT_SETTINGS } = await server.ssrLoadModule('/projects/torras-little-ice/hex-flow/motion.ts');
const { stepLayoutSpring, faceReleaseAt } = await server.ssrLoadModule('/projects/torras-little-ice/playground/layoutMotion.ts');
const { StringMotion, stringProfile, stringSpan } = await server.ssrLoadModule('/projects/torras-little-ice/playground/stringMotion.ts');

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
