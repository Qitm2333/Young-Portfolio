import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { authoredClip: full, authoredLoop: loop } = await server.ssrLoadModule('/projects/sheep-line/playground/authoredStudy.ts');
const { sampleTrack, shapePath, writePose, makeLoop, cycle } = await server.ssrLoadModule('/projects/sheep-line/playground/animation.ts');
const { isStudyDocument } = await server.ssrLoadModule('/projects/sheep-line/playground/projectDocument.ts');
const { idleDrawing, sampleRig, exposure, initialRig, makeIdleLoop, channelIDs } = await server.ssrLoadModule('/projects/sheep-line/playground/idleRig.ts');
const { stillTime } = await server.ssrLoadModule('/projects/sheep-line/playground/referenceStudy.ts');

const document = { version: 2, clips: [full, loop] };
const scalars = pose => [...pose.points.flatMap(p => [p.x, p.y, p.inX, p.inY, p.outX, p.outY, p.width]), ...['opacity', 'thickness', 'x', 'y', 'rotation', 'flatEnd'].map(k => pose[k])];

test('the study uses sparse authored keys and fixed anchor identities', () => {
  assert.equal(full.duration, 305);
  assert.deepEqual(full.tracks.map(t => t.keys[0].pose.points.length), [10, 4, 4, 4]);
  assert.deepEqual(full.tracks.map(t => t.keys.length), [17, 17, 11, 11]);
  for (const clip of [full, loop]) for (const track of clip.tracks) {
    assert.deepEqual(track.keys[0].pose, track.keys.at(-1).pose);
    for (const key of track.keys) {
      assert.equal(key.pose.points.length, track.keys[0].pose.points.length);
      assert.deepEqual(sampleTrack(track, key.frame), key.pose);
    }
  }
});

test('all fractional samples are finite, opaque strokes stay present, and loops repeat', () => {
  for (const clip of [full, loop]) for (const track of clip.tracks) {
    for (let frame = 0; frame <= clip.duration; frame += .5) {
      const p = sampleTrack(track, frame);
      assert.ok(scalars(p).every(Number.isFinite));
      assert.ok(p.points.every(p => p.width > 0));
      assert.ok(p.opacity >= 0 && p.opacity <= 1);
      if (track.kind === 'stroke') assert.equal(p.opacity, 1);
      assert.doesNotMatch(shapePath(track, p), /NaN|Infinity|undefined/);
      const wrapped = sampleTrack(track, cycle(frame, clip.duration));
      const second = sampleTrack(track, cycle(frame + clip.duration, clip.duration));
      assert.deepEqual(wrapped, second);
    }
  }
});

test('the lead-in meets the main line throughout coiling, including fractional samples', () => {
  for (const [clip, from, to] of [[full, 135, 212], [loop, 0, loop.duration]]) {
    for (let frame = from; frame <= to; frame += .125) {
      const a = sampleTrack(clip.tracks[0], frame).points[0];
      const b = sampleTrack(clip.tracks[1], frame).points.at(-1);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-8, `joint opened at ${clip.id} ${frame}`);
    }
  }
});

test('smooth keys and the repeat seam retain continuous position and velocity', () => {
  const h = 1e-4;
  for (const clip of [full, loop]) for (const track of clip.tracks) {
    for (const key of track.keys.slice(1, -1)) {
      const a = scalars(sampleTrack(track, key.frame - h));
      const p = scalars(key.pose);
      const b = scalars(sampleTrack(track, key.frame + h));
      p.forEach((value, i) => assert.ok(Math.abs((b[i] - value) / h - (value - a[i]) / h) < .015, `velocity discontinuity ${track.id} ${key.frame} ${i}`));
    }
    const a = scalars(sampleTrack(track, clip.duration - h));
    const b = scalars(sampleTrack(track, h));
    const p = scalars(track.keys[0].pose);
    p.forEach((value, i) => assert.ok(Math.abs((b[i] - value) / h - (value - a[i]) / h) < .015));
  }
});

test('a turning transition goes around its pivot without collapsing through its center', () => {
  const a = structuredClone(full.tracks[0]);
  const pose = structuredClone(a.keys[0].pose);
  const target = { ...pose, points: pose.points.map(p => ({ ...p, x: 268 - p.x, y: 268 - p.y, inX: -p.inX, inY: -p.inY, outX: -p.outX, outY: -p.outY })) };
  a.keys = [{ frame: 0, pose, ease: 'turn', turn: { angle: 180, x: 134, y: 134 } }, { frame: 60, pose: target, ease: 'flow' }];
  const middle = sampleTrack(a, 30);
  pose.points.forEach((p, i) => {
    assert.ok(Math.abs(Math.hypot(p.x - 134, p.y - 134) - Math.hypot(middle.points[i].x - 134, middle.points[i].y - 134)) < 1e-8);
    assert.ok(Math.abs(Math.hypot(p.outX, p.outY) - Math.hypot(middle.points[i].outX, middle.points[i].outY)) < 1e-8);
  });
});

test('a local turn keeps excluded points on the eased path and exposes its range', () => {
  const track = full.tracks[0], outgoing = track.keys.find(k => k.frame === 155);
  assert.deepEqual(outgoing.turn.range, [5, 9]);
  const target = track.keys.find(k => k.frame === 166);
  const middle = sampleTrack(track, 160.5);
  for (let i = 0; i < 5; i++) for (const axis of ['x', 'y', 'inX', 'inY', 'outX', 'outY']) {
    assert.ok(Math.abs(middle.points[i][axis] - (outgoing.pose.points[i][axis] + target.pose.points[i][axis]) / 2) < 1e-8);
  }
  const ordinary = sampleTrack({ ...track, keys: [{ ...outgoing, ease: 'ease' }, target] }, 160.5);
  assert.ok(Math.hypot(middle.points[9].x - ordinary.points[9].x, middle.points[9].y - ordinary.points[9].y) > 3);
});

test('inserting and replacing an editable pose leaves its neighbors intact', () => {
  const original = full.tracks[0], pose = sampleTrack(original, 160);
  const inserted = writePose(original, 160, pose);
  assert.equal(inserted.keys.length, original.keys.length + 1);
  assert.deepEqual(sampleTrack(inserted, 160), pose);
  assert.deepEqual(inserted.keys.filter(k => k.frame !== 160), original.keys);
  const changed = { ...pose, x: 3 };
  const replaced = writePose(inserted, 160, changed);
  assert.equal(replaced.keys.length, inserted.keys.length);
  assert.deepEqual(sampleTrack(replaced, 160), changed);
  assert.deepEqual(sampleTrack(original, 160), pose);
});

test('loop extraction keeps timing, transforms and the authored return independent', () => {
  const created = makeLoop(full, 135, 195, 36);
  assert.equal(created.duration, 96);
  assert.deepEqual(created, loop);
  const changed = writePose(loop.tracks[0], 20, { ...loop.tracks[0].keys[0].pose, x: 7 });
  assert.equal(sampleTrack(changed, 20).x, 7);
  assert.equal(sampleTrack(full.tracks[0], 155).x, 0);
});

test('import and local recovery share complete schema validation', () => {
  assert.ok(isStudyDocument(JSON.parse(JSON.stringify(document))));
  for (const mutate of [
    d => { d.version = 1; },
    d => { d.clips[0].duration = null; },
    d => { d.clips[0].tracks[0].keys[0].pose.x = null; },
    d => { d.clips[0].tracks[0].keys[0].pose.opacity = 2; },
    d => { d.clips[0].tracks[0].keys[1].pose.points.pop(); },
    d => { d.clips[0].tracks[0].keys[1].frame = 0; },
    d => { d.clips[0].tracks[0].keys.at(-1).frame--; },
    d => { d.clips[0].tracks[0].keys[2].turn.angle = null; },
    d => { d.clips[0].tracks[0].keys[3].turn.range = [8, 20]; },
    d => { d.clips[0].tracks[1].id = 'main'; },
    d => { delete d.clips[0].tracks[0].keys[0].pose.points[0].outY; },
    d => { d.clips[0].tracks[0].kind = 'fill'; },
    d => { d.clips[0].tracks[0].keys.forEach(k => k.pose.points.pop()); },
    d => { const key = d.clips[0].tracks[0].keys.at(-1); key.pose = { ...key.pose, x: 4 }; },
  ]) {
    const invalid = structuredClone(document);
    mutate(invalid);
    assert.equal(isStudyDocument(invalid), false);
  }
});

test('idle holds two source frames, then opens the eyes before the lift peaks', () => {
  const at = frame => sampleRig(initialRig, exposure(frame));
  assert.deepEqual(at(64.999), at(0));
  assert.ok(at(70).press > at(75).press && at(70).blink < 0);
  assert.equal(at(75).blink, 100);
  assert.deepEqual(at(79.999), at(75));
  assert.equal(at(80).blink, 0);
  assert.ok(at(80).lift < at(100).lift && at(100).lift > at(115).lift);
  assert.ok(at(120).tilt < 0);
  assert.notDeepEqual(at(120), at(0));
  for (const id of channelIDs) assert.ok(initialRig[id].length <= 7);
  for (const f of [0, 75, 120, 220, 235, 250, 305]) {
    assert.equal(Math.floor(stillTime(f) * 24), Math.min(121, Math.floor(f * .4)));
  }
});

test('idle rig bends both brows without deforming the nose or flattening the lids to zero', () => {
  const rest = sampleRig(initialRig, 0);
  const draw = patch => Object.fromEntries(idleDrawing({ ...rest, ...patch }).map(path => [path.id, path]));
  const base = draw({}), lifted = draw({ lift: 10, tilt: 4 }), pressed = draw({ press: 95 }), shut = draw({ blink: 100 });
  for (const id of Object.keys(base)) assert.equal(base[id].d, lifted[id].d);
  assert.equal(lifted.main.transform, lifted.tip.transform);
  assert.equal(lifted.brow.transform, lifted.tip.transform);
  assert.notEqual(base.brow.d, pressed.brow.d);
  assert.notEqual(base.main.d, pressed.main.d);
  assert.equal(base.main.d.split('138 100')[1], pressed.main.d.split('138 100')[1]);
  assert.deepEqual(base.tip, pressed.tip);
  assert.deepEqual(base.main, shut.main);
  assert.notEqual(base['eye-left'].d, shut['eye-left'].d);
  for (let frame = 0; frame <= 120; frame += .25) {
    for (const path of idleDrawing(sampleRig(initialRig, frame))) assert.doesNotMatch(path.d + path.transform, /NaN|Infinity|undefined/);
  }
});

test('project imports preserve the old two studies and validate optional idle controls', () => {
  assert.ok(isStudyDocument(document));
  assert.ok(isStudyDocument({ ...document, idle: initialRig }));
  for (const mutate of [rig => delete rig.lift, rig => rig.blink[1].frame = 0, rig => rig.press.pop(),
    rig => rig.tilt[2].value = NaN, rig => rig.blink[0].value = 110, rig => rig.lift[2].ease = 'constructor']) {
    const rig = structuredClone(initialRig);
    mutate(rig);
    assert.equal(isStudyDocument({ ...document, idle: rig }), false);
  }
});

test('idle return leaves the original handoff and the motion through the peak intact', () => {
  const source = structuredClone(initialRig), loop = makeIdleLoop(source);
  assert.deepEqual(source, initialRig);
  for (let f = 0; f <= 100; f += .25) assert.deepEqual(sampleRig(loop, f), sampleRig(source, f));
  assert.equal(sampleRig(source, 120).tilt, -5.3);
  assert.deepEqual(sampleRig(loop, 120), sampleRig(loop, 0));
  assert.ok(isStudyDocument({ ...document, idle: source, idleLoop: loop }));
  assert.ok(!isStudyDocument({ ...document, idle: source, idleLoop: source }));
  loop.lift[2].value++;
  assert.deepEqual(source, initialRig);
});

test('tilt leads lift back to rest; the last frames slow down without reversing', () => {
  const loop = makeIdleLoop(initialRig), peak = sampleRig(loop, 100);
  let previous = peak;
  for (let f = 100.25; f < 120; f += .25) {
    const p = sampleRig(loop, f);
    assert.ok(p.tilt < previous.tilt && p.lift < previous.lift);
    assert.ok(p.tilt / peak.tilt < p.lift / peak.lift);
    previous = p;
  }
  for (const id of channelIDs) {
    const at = f => sampleRig(loop, f)[id];
    const h = .001;
    for (const f of [100, 120]) {
      const next = f === 120 ? h : f + h;
      assert.ok(Math.abs((at(next) - at(f)) / h - (at(f) - at(f - h)) / h) < .001);
    }
    assert.ok(Math.abs(at(119) - at(0)) < .02);
  }
});
