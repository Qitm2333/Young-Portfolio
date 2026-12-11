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

test('slack-feed keeps both endpoints fixed as material length grows', () => {
  const initial = advance(0), fed = advance(3);
  assert.equal(initial.points[0], 540);
  assert.equal(initial.points[1], 1440 * .11);
  const end = initial.points.length - 2;
  assert.equal(initial.points[end], 540);
  assert.equal(initial.points[end + 1], 1440 * .89);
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
