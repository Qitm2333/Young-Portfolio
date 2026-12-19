import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createArcFlow } = await server.ssrLoadModule('/projects/torras-little-ice/christmas-edition/arcFlow.ts');
const flow = createArcFlow(10500, 792);
const close = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, `${a} differs from ${b}`);

test('the beat has four seconds of expansion and two seconds of hold', () => {
  close(flow.launchMs, 500);
  close(flow.travelMs, 4000);
  close(flow.cycleMs - flow.launchMs - flow.travelMs, 2000);
});

test('the speed has a narrow crest and a softer trailing tail', () => {
  close(flow.at(flow.peakMs).velocity, flow.peakSpeed);
  const speed = p => flow.at(flow.launchMs + flow.travelMs * p).velocity / flow.peakSpeed;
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

test('each radial beat advances one ribbon interval, settles, and keeps its distance', () => {
  let previous = -Infinity;
  for (let t = 0; t <= 42000; t += 7) {
    const pose = flow.at(t);
    assert.ok(pose.distance >= previous - 1e-9);
    assert.ok(pose.velocity >= 0);
    close(flow.at(t + flow.cycleMs).distance - pose.distance, 792);
    previous = pose.distance;
  }
  for (let cycle = 0; cycle < 8; cycle++) {
    const offset = cycle * flow.cycleMs;
    for (const t of [0, flow.launchMs / 2, flow.launchMs]) {
      close(flow.at(offset + t).distance, cycle * 792);
      close(flow.at(offset + t).velocity, 0);
    }
    for (const t of [flow.launchMs + flow.travelMs, flow.cycleMs - 1]) {
      close(flow.at(offset + t).distance, (cycle + 1) * 792);
      close(flow.at(offset + t).velocity, 0);
    }
  }
});

test('radial launch and landing meet the hold with continuous velocity and acceleration', () => {
  const dt = .1;
  const derivative = t => (flow.at(t + dt).distance - flow.at(t - dt).distance) * 1000 / (2 * dt);
  const acceleration = t => (flow.at(t + dt).velocity - flow.at(t - dt).velocity) * 1000 / (2 * dt);
  for (const t of [0, flow.launchMs, flow.launchMs + flow.travelMs, flow.cycleMs, flow.cycleMs + flow.launchMs]) {
    close(flow.at(t).velocity, 0);
    close(derivative(t), 0, .1);
    close(acceleration(t), 0, .05);
  }
  for (let t = flow.launchMs + 20; t < flow.launchMs + flow.travelMs - 20; t += 19) {
    close(derivative(t), flow.at(t).velocity, .0001);
  }
});

test('halo pulse follows the radial speed curve with a soft trailing lag', () => {
  const lag = 420 * (10500 / 10500);
  for (let t = 0; t <= 42000; t += 17) {
    close(flow.glow(t), flow.at(t - lag).velocity / flow.peakSpeed, 1e-10);
    assert.ok(flow.glow(t) >= 0 && flow.glow(t) <= 1 + 1e-10);
  }
  close(flow.glow(flow.launchMs + lag), 0);
  close(flow.glow(flow.peakMs + lag), 1);
  close(flow.glow(flow.launchMs + flow.travelMs + lag), 0);
});

test('snow wind shares the radial beat and stays clockwise and outward', () => {
  const lag = 85;
  const peak = flow.peakMs;
  close(flow.snow(peak + lag).speed, 2.15);
  close(flow.snow(peak + lag).radial, .9 * flow.at(peak).velocity);
  for (const t of [-4000, 0, flow.launchMs + lag, flow.launchMs + flow.travelMs + lag, flow.cycleMs]) {
    close(flow.snow(t).speed, 1);
    close(flow.snow(t).radial, 0);
  }
  for (let t = 0; t < 32000; t += 13) {
    const wind = flow.snow(t);
    assert.ok(wind.speed >= 1 && wind.speed <= 2.15 + 1e-10);
    assert.ok(wind.radial >= 0);
    close(wind.radial, flow.snow(t + flow.cycleMs).radial);
  }
});
