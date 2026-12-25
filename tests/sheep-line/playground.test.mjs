import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { initialKeys: keys, FRAMES, path, sample, segment, setPose } = await server.ssrLoadModule('/projects/sheep-line/playground/motion.ts');

test('one open path matches all four keys and repeats exactly on the second loop', () => {
  for (const key of keys) assert.deepEqual(sample(keys, key.frame), key.points);
  for (let f = 0; f < FRAMES; f++) {
    const d = path(sample(keys, f));
    assert.equal(d, path(sample(keys, f + FRAMES)));
    assert.match(d, /^M[^M]+$/);
    assert.equal(d.match(/C/g).length, 6);
    assert.doesNotMatch(d, /NaN|Infinity|Z/);
  }
});

test('a new pose preserves the sampled path, keeps its neighbors, and can be replaced in place', () => {
  for (const f of [1, 15, 84, 119]) {
    const mid = sample(keys, f);
    const added = setPose(keys, f, mid);
    assert.deepEqual(sample(added, f), mid);
    assert.deepEqual(added.filter(k => k.frame !== f), keys);
    const changed = mid.map(p => ({ ...p, y: p.y + 10 }));
    const replaced = setPose(added, f, changed);
    assert.equal(replaced.length, keys.length + 1);
    assert.deepEqual(sample(replaced, f), changed);
    assert.deepEqual(sample(added, f), mid);
  }
});

test('flow preserves velocity through unevenly spaced keys, including the seam', () => {
  const retimed = keys.map((k, i) => ({ ...k, frame: [0, 18, 73, 91][i] }));
  const h = 1e-4;
  for (const { frame, points } of retimed) {
    const left = sample(retimed, frame - h), right = sample(retimed, frame + h);
    points.forEach((p, i) => {
      for (const axis of Object.keys(p)) {
        const d = (right[i][axis] - p[axis]) / h - (p[axis] - left[i][axis]) / h;
        assert.ok(Math.abs(d) < 0.001, `velocity mismatch at ${frame}, point ${i}, ${axis}`);
      }
    });
  }
});

test('easing is local to the outgoing segment and wraps to the first key', () => {
  const last = keys.at(-1);
  const linear = [...keys.slice(0, -1), { ...last, ease: 'linear' }];
  const eased = [...keys.slice(0, -1), { ...last, ease: 'ease' }];
  assert.equal(segment(linear, 210).end.frame, 0);
  assert.equal(sample(linear, 210)[0].x, (last.points[0].x + keys[0].points[0].x) / 2);
  assert.ok(sample(eased, 190)[0].x < sample(linear, 190)[0].x);
  assert.deepEqual(sample(linear, FRAMES), keys[0].points);
});
