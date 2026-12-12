import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { createSlackFeed, stepSlackFeed, SLACK_FEED_DURATION } = await server.ssrLoadModule('/projects/loose-connections/strands/SlackFeedSimulation.ts');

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
  assert.equal(initial.points[1], 1440 * -.15);
  const end = initial.points.length - 2;
  assert.equal(initial.points[end], 540);
  assert.equal(initial.points[end + 1], 1440 * 1.15);
  assert.equal(fed.points[0], initial.points[0]);
  assert.equal(fed.points[1], initial.points[1]);
  assert.equal(fed.points[end], initial.points[end]);
  assert.equal(fed.points[end + 1], initial.points[end + 1]);
  assert.ok(fed.feed > initial.feed * 2);
  assert.ok(spread(fed) > spread(initial) + 100);
  assert.ok(Array.from(fed.points).every(Number.isFinite));
});

test('slack-feed is deterministic and remains bounded through the feed-and-settle test', () => {
  const a = advance(SLACK_FEED_DURATION), b = advance(SLACK_FEED_DURATION);
  assert.deepEqual(a.points, b.points);
  assert.ok(spread(a) < 1080 * .9);
  assert.ok(Array.from(a.points).every(Number.isFinite));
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
