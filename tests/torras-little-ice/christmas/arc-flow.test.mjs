import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createArcFlow } = await server.ssrLoadModule('/projects/torras-little-ice/christmas-edition/arcFlow.ts');
const flow = createArcFlow(10500, 792);
const close = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, `${a} differs from ${b}`);

test('the beat has four seconds of expansion and two seconds of slow outward drift', () => {
  close(flow.launchMs, 500);
  close(flow.travelMs, 4000);
  close(flow.cycleMs - flow.launchMs - flow.travelMs, 2000);
});

test('the speed has a narrow crest and a softer trailing tail', () => {
  close(flow.at(flow.peakMs).velocity, flow.peakSpeed);
  const speed = p => flow.at(flow.launchMs + flow.travelMs * p).pulse;
  assert.ok(speed(.25) < .02);
  assert.ok(speed(.45) > .4 && speed(.45) < .65);
  assert.ok(speed(.65) < .6 && speed(.65) > .4);
  assert.ok(speed(.8) < .04);
  for (let t = flow.launchMs; t < flow.peakMs; t += 11) {
    assert.ok(flow.at(t + 1).velocity >= flow.at(t).velocity);
  }
  for (let t = flow.peakMs; t < flow.launchMs + flow.travelMs; t += 11) {
    assert.ok(flow.at(t + 1).velocity <= flow.at(t).velocity);
  }
  const dt = .01;
  close(flow.at(flow.peakMs - dt).velocity, flow.at(flow.peakMs + dt).velocity, .00001);
});

test('each radial beat advances one ribbon interval and never stops moving outward', () => {
  let previous = -Infinity;
  for (let t = 0; t <= 42000; t += 7) {
    const pose = flow.at(t);
    assert.ok(pose.distance > previous);
    assert.ok(pose.velocity >= flow.minSpeed);
    assert.ok(flow.minSpeed > 0);
    close(flow.at(t + flow.cycleMs).distance - pose.distance, 792);
    previous = pose.distance;
  }
  for (let cycle = 0; cycle < 8; cycle++) {
    const offset = cycle * flow.cycleMs;
    for (const t of [0, flow.launchMs / 2, flow.launchMs]) {
      close(flow.at(offset + t).distance, cycle * 792 + flow.minSpeed * t / 1000);
      close(flow.at(offset + t).velocity, flow.minSpeed);
    }
    for (const t of [flow.launchMs + flow.travelMs, flow.cycleMs - 1]) {
      close(flow.at(offset + t).distance, (cycle + 1) * 792 - flow.minSpeed * (flow.cycleMs - t) / 1000);
      close(flow.at(offset + t).velocity, flow.minSpeed);
    }
  }
});

test('radial launch and landing meet the drift with continuous velocity and acceleration', () => {
  const dt = .1;
  const derivative = t => (flow.at(t + dt).distance - flow.at(t - dt).distance) * 1000 / (2 * dt);
  const acceleration = t => (flow.at(t + dt).velocity - flow.at(t - dt).velocity) * 1000 / (2 * dt);
  for (const t of [0, flow.launchMs, flow.launchMs + flow.travelMs, flow.cycleMs, flow.cycleMs + flow.launchMs]) {
    close(flow.at(t).velocity, flow.minSpeed);
    close(derivative(t), flow.minSpeed, .1);
    close(acceleration(t), 0, .05);
  }
  for (let t = flow.launchMs + 20; t < flow.launchMs + flow.travelMs - 20; t += 19) {
    close(derivative(t), flow.at(t).velocity, .0001);
  }
});

test('halo keeps its rise and eases into a delayed fade without a jump at the next beat', () => {
  for (const scale of [.5, 1, 2]) {
    const f = createArcFlow(10500 * scale, 792);
    const lag = 420 * scale, peak = f.peakMs + lag;
    for (let t = 0; t < peak; t += 11) close(f.glow(t), f.at(t - lag).pulse);
    close(f.glow(peak), 1);
    assert.ok(f.glow(peak + 360 * scale) > .95);
    const end = f.launchMs + f.travelMs + lag + 360 * scale;
    for (let t = peak; t < f.cycleMs; t += 7) {
      const level = f.glow(t);
      assert.ok(level >= 0 && level <= 1 + 1e-10);
      assert.ok(level >= f.at(t - lag).pulse - 1e-10);
      assert.ok(f.glow(t + 1) <= level + 1e-10);
      close(level, f.glow(t + 3 * f.cycleMs));
      if (t >= peak + 720 * scale) close(level, f.at(t - lag - 360 * scale).pulse);
    }
    close(f.glow(end), 0);
    for (const t of [peak, peak + 720 * scale, end, f.cycleMs]) {
      const dt = .1 * scale;
      close(f.glow(t) - f.glow(t - dt), f.glow(t + dt) - f.glow(t), 1e-6);
    }
  }
});

test('snow wind shares the radial beat and stays clockwise and outward', () => {
  const lag = 85;
  const peak = flow.peakMs;
  close(flow.snow(peak + lag).speed, 2.15);
  close(flow.snow(peak + lag).radial, .9 * flow.at(peak).velocity);
  for (const t of [-4000, 0, flow.launchMs + lag, flow.launchMs + flow.travelMs + lag, flow.cycleMs]) {
    close(flow.snow(t).speed, 1);
    close(flow.snow(t).radial, .9 * flow.minSpeed);
  }
  for (let t = 0; t < 32000; t += 13) {
    const wind = flow.snow(t);
    assert.ok(wind.speed >= 1 && wind.speed <= 2.15 + 1e-10);
    assert.ok(wind.radial >= .9 * flow.minSpeed);
    close(wind.radial, flow.snow(t + flow.cycleMs).radial);
  }
});

test('rotation peaks with expansion and returns to the lane base speed during the drift', () => {
  const dt = .05;
  const rate = t => (flow.at(t + dt).orbitMs - flow.at(t - dt).orbitMs) / (2 * dt);
  for (let cycle = 0; cycle < 6; cycle++) {
    const start = cycle * flow.cycleMs;
    close(rate(start + flow.peakMs), 2.5);
    for (const t of [0, flow.launchMs, flow.launchMs + flow.travelMs, flow.cycleMs - 1]) {
      close(rate(start + t), 1);
    }
    for (let t = start; t < start + flow.cycleMs; t += 13) {
      close(rate(t), 1 + 1.5 * flow.at(t).pulse);
    }
  }
});

test('the orbit clock advances continuously through every ribbon handoff', () => {
  close(flow.at(0).orbitMs, 0);
  const beat = flow.at(flow.cycleMs).orbitMs;
  for (let t = 0; t < 42000; t += 7) {
    const elapsed = flow.at(t + 7).orbitMs - flow.at(t).orbitMs;
    assert.ok(elapsed >= 7 - 1e-9 && elapsed <= 7 * 2.5 + 1e-9);
    close(flow.at(t + flow.cycleMs).orbitMs - flow.at(t).orbitMs, beat);
  }
});


test('the slow phase keeps visible travel without changing the total ribbon interval', () => {
  const landing = flow.launchMs + flow.travelMs;
  const driftDistance = flow.at(flow.cycleMs).distance - flow.at(landing).distance;
  close(flow.minSpeed, 792 * .2 / 6.5);
  close(driftDistance, flow.minSpeed * 2);
  assert.ok(driftDistance > 40 && driftDistance < 60);
  for (let cycle = 0; cycle < 8; cycle++) {
    const offset = cycle * flow.cycleMs;
    for (const t of [landing, landing + 500, flow.cycleMs - 1, flow.cycleMs]) {
      close(flow.at(offset + t).velocity, flow.minSpeed);
      close(flow.at(offset + t).pulse, 0);
    }
  }
});

test('rotation retains its previous envelope while radial motion gains a floor', () => {
  const dt = .05;
  const oldPeakSpeed = (flow.peakSpeed - flow.minSpeed) / .8;
  for (let t = -1000; t < 42000; t += 17) {
    const pose = flow.at(t);
    const oldDistance = (pose.distance - flow.minSpeed * t / 1000) / .8;
    const oldOrbit = t + 1.5 * 1000 * oldDistance / oldPeakSpeed;
    close(pose.orbitMs, oldOrbit);
    close((flow.at(t + dt).distance - flow.at(t - dt).distance) * 1000 / (2 * dt), pose.velocity, .0001);
  }
});

test('different periods and ribbon sizes preserve drift, timing, and distance continuity', () => {
  for (const [period, pitch] of [[5250, 396], [10500, 792], [21000, 1188]]) {
    const f = createArcFlow(period, pitch);
    const dt = .02;
    for (let cycle = 0; cycle < 5; cycle++) {
      const t = cycle * f.cycleMs;
      close(f.at(t).distance, cycle * pitch);
      close(f.at(t).velocity, f.minSpeed);
      assert.ok(f.minSpeed > 0);
      close((f.at(t + dt).distance - f.at(t - dt).distance) * 1000 / (2 * dt), f.minSpeed, .0001);
      close(f.at(t + f.peakMs).velocity, f.peakSpeed);
    }
  }
});
