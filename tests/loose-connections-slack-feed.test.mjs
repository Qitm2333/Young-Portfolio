import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createSlackFeed, stepSlackFeed, slackFeedPoints, slackCycleDuration, SLACK_FEED_DURATION } = await server.ssrLoadModule('/projects/loose-connections/strands/SlackFeedSimulation.ts');

function advance(seconds, rate = 1) {
  const state = createSlackFeed(1080, 1440), dt = 1 / 120;
  for (let i = 0; i < Math.round(seconds / dt); i++) stepSlackFeed(state, dt, rate);
  return state;
}

function spread(state) {
  const xs = [];
  for (let i = 0; i < state.points.length; i += 2) xs.push(state.points[i]);
  return Math.max(...xs) - Math.min(...xs);
}

test('slack-feed keeps both off-canvas endpoints fixed as material length grows', () => {
  const initial = advance(0), fed = advance(3);
  assert.equal(initial.points[0], 540);
  assert.equal(initial.points[1], 1440 * -.2);
  assert.equal(initial.points.at(-2), 540);
  assert.equal(initial.points.at(-1), 1440 * 1.2);
  assert.equal(fed.points[0], initial.points[0]);
  assert.equal(fed.points[1], initial.points[1]);
  assert.equal(fed.points.at(-2), initial.points.at(-2));
  assert.equal(fed.points.at(-1), initial.points.at(-1));
  assert.ok(fed.feed > initial.feed * 2);
  assert.ok(spread(fed) > spread(initial) + 100);
  assert.ok(spread(fed) > fed.height * .18, 'delivered material opens broad folds before settling');
  assert.ok(Array.from(fed.points).every(Number.isFinite));
});

test('slack-feed is deterministic and remains bounded through the feed-and-settle test', () => {
  const a = advance(SLACK_FEED_DURATION), b = advance(SLACK_FEED_DURATION);
  assert.deepEqual(a.points, b.points);
  assert.ok(spread(a) < 1080 * .9);
  assert.ok(Array.from(a.points).every(Number.isFinite));
});

test('after feeding, elapsed time supplies no wind or periodic forcing', () => {
  const a = advance(SLACK_FEED_DURATION);
  const b = { ...a, points: a.points.slice(), previous: a.previous.slice(), restTurn: a.restTurn.slice(), elapsed: a.elapsed + 100 };
  // Both states have identical positions, velocities and fully fed lengths.
  // A different clock phase must not change the passive physics response.
  stepSlackFeed(a, 1 / 120);
  stepSlackFeed(b, 1 / 120);
  assert.deepEqual(a.points, b.points);
  assert.deepEqual(a.previous, b.previous);
  assert.equal(a.feed, b.feed);
});

function foldCentroid(state) {
  let weightedY = 0, total = 0;
  // Weight by horizontal displacement so long straight leads do not mask
  // a folding region that has fallen to the bottom of the composition.
  for (let i = 2; i < state.points.length - 2; i += 2) {
    const displacement = Math.abs(state.points[i] - state.width * .5);
    total += displacement;
    weightedY += state.points[i + 1] * displacement;
  }
  return weightedY / total / state.height;
}

for (const [width, height] of [[1080, 1440], [1440, 1080]]) {
  test(`slack stays in the middle without a receiving floor (${width}x${height})`, () => {
    const state = createSlackFeed(width, height);
    for (let frame = 1; frame <= 120 * 10; frame++) {
      stepSlackFeed(state, 1 / 120);
      if (frame < 120 || frame % 60 !== 0) continue;
      const center = foldCentroid(state);
      assert.ok(center > .32 && center < .68, `fold centroid at ${frame / 120}s: ${center}`);
      assert.ok(Array.from(state.points).every(Number.isFinite));
      assert.ok(spread(state) < width * .9);
      // The crop contains a through-line, not two visible cut-off ends.
      assert.ok(state.points[1] < 0);
      assert.ok(state.points.at(-1) > height);
    }
  });
}

for (const rate of [1, 2]) {
  test(`soft folds do not inflate into full-height curves after feeding (${rate}x)`, () => {
    const state = createSlackFeed(1440, 1080);
    let fedLength = 0, settled;
    // The artwork keeps simulating after the visible timeline ends. Check
    // that late tail too, not just the first attractive frame at feed cutoff.
    for (let frame = 1; frame <= 120 * 25; frame++) {
      stepSlackFeed(state, 1 / 120, rate);
      if (frame === 120 * 6) fedLength = state.feed;
      if (frame === 120 * 12) settled = state.points.slice();
    }
    const ys = [];
    let arc = 0, movement = 0;
    for (let i = 0; i < state.points.length; i += 2) {
      const x = state.points[i], y = state.points[i + 1];
      if (Math.abs(x - state.width * .5) > state.width * .01) ys.push(y);
      if (i > 0) arc += Math.hypot(x - state.points[i - 2], y - state.points[i - 1]);
      movement += Math.hypot(x - settled[i], y - settled[i + 1]);
    }
    assert.ok(ys.length > 10, 'the material still forms visible folds');
    const foldHeight = (Math.max(...ys) - Math.min(...ys)) / state.height;
    assert.ok(foldHeight < .72, `late fold height: ${foldHeight}`);
    assert.equal(state.feed, fedLength, 'no extra material is added during settling');
    assert.ok(Math.abs(arc / state.feed - 1) < .01, 'soft bending does not stretch link lengths');
    assert.ok(movement / (state.points.length / 2) < state.height * .01, 'no sustained late unfolding');
  });
}


test('material enters only at the inlet; existing identities and rest spacing never change', () => {
  const state = createSlackFeed(1080, 1440);
  const spacing = state.spacing, originalIds = Array.from(state.materialIds).filter(Boolean);
  let priorCount = state.points.length / 2;
  for (let frame = 0; frame < 360; frame++) {
    stepSlackFeed(state, 1 / 120, 2);
    const ids = Array.from(state.materialIds).filter(Boolean);
    assert.deepEqual(ids.slice(0, originalIds.length), originalIds);
    assert.equal(state.spacing, spacing);
    assert.equal(ids.length, state.nextMaterialId - 1);
    for (let i = 0; i < ids.length; i++) assert.equal(ids[i], i + 1);
    assert.equal(state.materialIds[0], 0, 'offscreen lead is a spatial guide');
    assert.equal(state.materialIds.at(-1), 0);
    assert.equal(state.materialIds.at(-2), 0);
    const count = state.points.length / 2;
    assert.ok(count >= priorCount, 'no global resampling or material removal');
    priorCount = count;
    // Constant-length material links plus one partially exposed inlet link.
    const activeLength = (count - 4) * spacing + state.inletLength;
    const initialActiveLength = (originalIds.length - 1) * spacing + spacing;
    assert.ok(Math.abs(activeLength - initialActiveLength - state.supplied) < 1e-7);
    assert.ok(state.inletLength >= -1e-8 && state.inletLength <= spacing + 1e-8);
  }
  assert.ok(state.nextMaterialId > originalIds.length * 3);
});

test('high-rate insertion releases ordered material with upward momentum, not newborn loops', () => {
  const state = advance(.4, 2), h = 1 / 120;
  let releases = 0;
  for (let frame = 0; frame < 60; frame++) {
    const driven = state.points.length / 2 - 3;
    const id = state.materialIds[driven], y = state.points[driven * 2 + 1];
    stepSlackFeed(state, h, 2);
    assert.equal(state.materialIds[driven], id, 'old material is not re-indexed');
    if (driven === state.points.length / 2 - 3) continue;
    releases++;
    assert.ok(state.points[driven * 2 + 1] < y, 'released inlet material continues upward');
    const count = state.points.length / 2;
    for (let i = driven; i < count - 2; i++) {
      assert.ok(state.points[(i + 1) * 2 + 1] > state.points[i * 2 + 1], 'new inlet links keep their material order');
    }
  }
  assert.ok(releases > 30, 'exercise multi-particle delivery at maximum rate');
});

test('larger frame intervals substep to the same fixed-step simulation', () => {
  const a = createSlackFeed(1080, 1440), b = createSlackFeed(1080, 1440);
  for (let i = 0; i < 90; i++) stepSlackFeed(a, 1 / 30, 2);
  for (let i = 0; i < 360; i++) stepSlackFeed(b, 1 / 120, 2);
  assert.deepEqual(a.points, b.points);
  assert.deepEqual(a.previous, b.previous);
  assert.deepEqual(a.materialIds, b.materialIds);
});

test('successive folds stack without crossing during the default portrait feed at 2x', () => {
  const state = createSlackFeed(1080, 1440);
  for (let frame = 1; frame <= 270; frame++) {
    stepSlackFeed(state, 1 / 120, 2);
    if (frame < 150 || frame % 10 !== 0) continue;
    const p = state.points;
    const side = (a, b, c) => (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
    // Exclude the two off-canvas leads and edges sharing a vertex.
    for (let a = 2; a < p.length - 6; a += 2) {
      for (let b = a + 4; b < p.length - 4; b += 2) {
        const crossed = side(a, a + 2, b) * side(a, a + 2, b + 2) < 0
          && side(b, b + 2, a) * side(b, b + 2, a + 2) < 0;
        assert.ok(!crossed, `folds crossed at ${frame / 120}s`);
      }
    }
  }
});

test('the loop eases into the first folds and leaves the reversal unmodified', () => {
  const state = createSlackFeed(1080, 1440);
  const start = slackFeedPoints(state);
  const at = time => {
    while (state.elapsed < time - 1e-8) stepSlackFeed(state, 1 / 120, 1.9, true);
    const points = slackFeedPoints(state);
    assert.deepEqual(points[0], start[0]);
    assert.deepEqual(points.at(-1), start.at(-1));
    return Math.max(...points.map(p => Math.abs(p.x - state.width / 2)));
  };
  const initial = at(0), onset = at(.2), early = at(.55), open = at(1.2);
  assert.ok(initial < onset && onset < early && early < open / 5, 'a faint ripple precedes the first full fold');
  const firstBend = slackFeedPoints(state);
  assert.ok(firstBend.every((p, i) => !i || p.y >= firstBend[i - 1].y), 'no premature hook in the first wave');
  at(6);
  assert.deepEqual(slackFeedPoints(state), slackFeedPoints({ ...state, cycling: false }));
  const duration = slackCycleDuration(1);
  const tail = at(duration - .62);
  const residual = at(duration - .2), end = at(duration);
  assert.ok(tail > residual && residual > end);
  assert.ok(Math.abs(end - initial) < .01, 'the loop returns to its starting amplitude');
});

test('the same folds dip then rise before the upper guide starts draining slack', () => {
  const state = createSlackFeed(1080, 1440);
  const advanceTo = time => {
    while (state.elapsed < time - 1e-8) stepSlackFeed(state, 1 / 120, 2, true);
  };
  advanceTo(5.21);
  const { feed, supplied, withdrawn } = state;
  const home = state.top;
  const ids = state.materialIds.slice(80, 220);
  const packetY = () => {
    const first = state.materialIds.indexOf(ids[0]);
    assert.deepEqual(state.materialIds.slice(first, first + ids.length), ids);
    let sum = 0;
    for (let i = first; i < first + ids.length; i++) sum += state.points[2 * i + 1];
    return sum / ids.length / state.height;
  };
  const start = packetY();
  // Sample one solver tick before reversal; advanceTo can step past its target.
  advanceTo(6 - 1.9 / 120);
  const low = packetY(), bottom = state.supplied, top = state.withdrawn;
  assert.equal(state.top, home, 'the upper guide stays put through the dip');
  assert.ok(bottom < supplied && top < withdrawn, 'both guides run downward');
  assert.ok(low > start + .035, 'the original packet sinks');
  assert.ok(Math.abs(state.feed - feed) < 1e-7);
  advanceTo(6.63);
  assert.ok(state.top < .5 - .5 / 1.55, 'the upper guide travels beyond the visible crop before take-up');
  assert.equal(state.points[3], state.height * state.top);
  assert.ok(state.supplied > bottom && state.withdrawn > top, 'both guides reverse');
  assert.ok(packetY() < low - .025, 'the packet lifts before it unwinds');
  assert.ok(Math.abs(state.feed - feed) < 1e-7);
  advanceTo(7.4);
  assert.ok(state.feed < feed && foldCentroid(state) < start);
});

test('the inlet stays smooth as links change hands during the dip and reversal', () => {
  const state = createSlackFeed(1080, 1440);
  let previous, retired = 0;
  while (state.elapsed < 6.3) {
    const lastId = state.materialIds.at(-3);
    stepSlackFeed(state, 1 / 120, 1.9, true);
    if (state.elapsed < 5.15) continue;
    if (state.materialIds.at(-3) < lastId) retired++;
    // Track the visible cord a fixed arc distance above the inlet, not a
    // particle index that changes whenever a link enters or leaves the guide.
    const points = slackFeedPoints(state).reverse();
    let remaining = points[0].y - state.height * state.inlet + 1.5 * state.spacing;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (length < remaining) { remaining -= length; continue; }
      const x = a.x + (b.x - a.x) * remaining / length;
      if (previous !== undefined) assert.ok(Math.abs(x - previous) < state.spacing * .2,
        'no lateral snap at ' + state.elapsed);
      previous = x;
      break;
    }
  }
  assert.ok(retired >= 5);
});

test('upward push only changes the rise, preserving feed, take-up and loop registration', () => {
  const states = [.7, 1, undefined].map(pushStrength => createSlackFeed(1080, 1440, { pushStrength }));
  assert.equal(states[2].settings.pushStrength, 1.6, 'the default uses the strongest upward push');
  const [slow, normal, fast] = states;
  const advanceTo = time => {
    while (normal.elapsed < time) for (const state of states) stepSlackFeed(state, 1 / 120, 1.9, true);
  };
  advanceTo(5.97);
  assert.deepEqual(slow.points, fast.points);
  advanceTo(6.8);
  assert.ok(slow.supplied < normal.supplied && normal.supplied < fast.supplied);
  assert.ok(Math.abs(slow.feed - fast.feed) < 1e-6);
  advanceTo(slackCycleDuration(1));
  assert.ok(Math.abs(slow.supplied - fast.supplied) < 1e-6);
  assert.ok(Math.abs(slow.withdrawn - fast.withdrawn) < 1e-6);
});

test('at 1x push, take-up eases the last folds out without a second yank at 1.9x', () => {
  const state = createSlackFeed(1080, 1440, { pushStrength: 1 });
  const rate = 1.9, dt = 1 / 120, home = state.top;
  let previous = 0, peak = 0, lastFold = 0;
  for (let tick = 1; tick <= Math.ceil(slackCycleDuration(rate) / dt); tick++) {
    stepSlackFeed(state, dt, rate, true);
    const draw = state.withdrawn / state.height + home - state.top;
    peak = Math.max(peak, (draw - previous) / dt);
    previous = draw;
    if (state.elapsed < 6.65) continue;
    const visible = slackFeedPoints(state).filter(p => Math.abs(p.y / state.height - .5) < .5 / 1.55);
    if (visible.some(p => Math.abs(p.x - state.width / 2) > .1 * state.width)) lastFold = tick * dt;
  }
  assert.ok(peak < 4, 'limit peak draw in canvas heights per second');
  assert.ok(lastFold > 4.25 && lastFold < 4.95, 'keep a visible bend through the pull, then let it clear');
});

test('upper take-up drains the packet to its original length after reversal', () => {
  const state = createSlackFeed(1440, 1080), initialLength = state.feed;
  for (let i = 0; i < Math.ceil(slackCycleDuration(2) * 120); i++) {
    stepSlackFeed(state, 1 / 120, 2, true);
    const count = state.materialIds.length;
    const active = (count - 5) * state.spacing + state.topLength + state.inletLength;
    assert.ok(Math.abs(active - state.height * (state.inlet - state.top) - (state.feed - initialLength)) < 1e-7);
  }
  assert.ok(state.materialIds[1] > 1);
  assert.ok(Math.abs(state.feed - initialLength) < 1e-7);
  assert.ok(spread(state) < state.height * .045);
  assert.ok(Array.from(state.points).every(Number.isFinite));
});
