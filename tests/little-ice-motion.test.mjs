import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createMotionSampler, DEFAULT_SETTINGS } = await server.ssrLoadModule('/projects/torras-little-ice/hex-flow/motion.ts');
const { stepLayoutSpring, faceReleaseAt } = await server.ssrLoadModule('/projects/torras-little-ice/playground/layoutMotion.ts');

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
