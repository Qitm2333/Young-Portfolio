import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createCapture } from '../../projects/torras-little-ice/motion-edition/export-live/capture.mjs';

function recorder() {
  let tile, time, size;
  const captures = [];
  const viewport = { async set(next) { size = next; }, async reset() {} };
  const tab = {
    async goto() {},
    playwright: {
      getByRole(role, { name }) {
        return {
          async waitFor() {},
          async fill(value) { time = Number(value); },
          async click() { tile = name === '导出上半帧' ? 'top' : 'bottom'; },
        };
      },
      locator() { return { async waitFor() {} }; },
    },
    async screenshot(options) {
      assert.deepEqual(size, { width: 2880, height: 1440 });
      assert.equal(options.fullPage, false, 'every array cell must be captured inside the real viewport');
      captures.push({ tile, time });
      return Buffer.from('test viewport');
    },
  };
  return { tab, viewport, captures };
}

test('In waves exports matching visible top/bottom passes before marking the capture complete', async () => {
  const framesRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ice-live-capture-'));
  try {
    const mock = recorder();
    const capture = await createCapture({ ...mock, framesRoot, baseUrl: 'http://localhost/index.html', numbers: ['05'] });
    const first = await capture.batch({ budgetMs: Infinity, maxFrames: 360 });
    assert.equal(first.done, false);
    await assert.rejects(fs.access(path.join(framesRoot, '05/ready')));
    const second = await capture.batch({ budgetMs: Infinity, maxFrames: 360 });
    assert.equal(second.done, true);
    assert.equal(await fs.readFile(path.join(framesRoot, '05/ready'), 'utf8'), '360');
    const top = mock.captures.filter(frame => frame.tile === 'top').map(frame => frame.time);
    const bottom = mock.captures.filter(frame => frame.tile === 'bottom').map(frame => frame.time);
    assert.equal(top.length, 360);
    assert.deepEqual(top, bottom);
    assert.deepEqual(top, Array.from({ length: 360 }, (_, i) => i * 1000 / 60));
  } finally { await fs.rm(framesRoot, { recursive: true, force: true }); }
});

test('a partial In waves capture resumes only the missing viewport tiles', async () => {
  const framesRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'ice-live-resume-'));
  try {
    const first = await createCapture({ ...recorder(), framesRoot, baseUrl: 'http://localhost/index.html', numbers: ['05'] });
    await first.batch({ budgetMs: Infinity, maxFrames: 360 });
    await first.batch({ budgetMs: Infinity, maxFrames: 100 });
    const mock = recorder();
    const resumed = await createCapture({ ...mock, framesRoot, baseUrl: 'http://localhost/index.html', numbers: ['05'] });
    assert.equal((await resumed.batch({ budgetMs: Infinity, maxFrames: 360 })).done, true);
    assert.equal(mock.captures.length, 260);
    assert.ok(mock.captures.every(frame => frame.tile === 'bottom'));
    assert.equal(mock.captures[0].time, 100 * 1000 / 60);
  } finally { await fs.rm(framesRoot, { recursive: true, force: true }); }
});
