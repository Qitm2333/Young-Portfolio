import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { authoredClip: full, authoredLoop: loop } = await server.ssrLoadModule('/projects/sheep-line/playground/authoredStudy.ts');
const { sampleTrack, shapePath, writePose, makeLoop, cycle } = await server.ssrLoadModule('/projects/sheep-line/playground/animation.ts');
const { isStudyDocument } = await server.ssrLoadModule('/projects/sheep-line/playground/projectDocument.ts');
const { expressionRig, idleDrawing, sampleRig, exposure, initialRig, makeIdleLoop, channelIDs } = await server.ssrLoadModule('/projects/sheep-line/playground/idleRig.ts');
const { stillTime } = await server.ssrLoadModule('/projects/sheep-line/playground/referenceStudy.ts');
const { reshape } = await server.ssrLoadModule('/projects/sheep-line/playground/idleShape.ts');
const { timingAt } = await server.ssrLoadModule('/projects/sheep-line/playground/idleTiming.ts');
const { newBlink, writeTarget, correction } = await server.ssrLoadModule('/projects/sheep-line/playground/blink.ts');
const { fullMix, toggleMix, compose, neutral } = await server.ssrLoadModule('/projects/sheep-line/playground/idleMix.ts');
const { readPosition, reviewLink } = await server.ssrLoadModule('/projects/sheep-line/playground/reviewLink.ts');
const { studies } = await server.ssrLoadModule('/projects/sheep-line/playground/performances.ts');
const { tour, defaultRecipe, direction, styles, blendValues, sampleFlowTransition, sampleAuthoredFlowTransition, sampleTransitionOffset, flowDrawingValues, sampleStateLoop, transitionClip, findEntryPhase } = await server.ssrLoadModule('/projects/sheep-line/playground/stateFlow.ts');

const { begin, advance, cursorInk, loopInk, edgeInk, period, landing, departure, clockAt, recipeFor } = await server.ssrLoadModule('/projects/sheep-line/playground/flowPlayer.ts');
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

test('idle corrections travel with the rig without baking the current pose or altering its timing', () => {
  const loop = makeIdleLoop(initialRig);
  const part = (id, frame, shape) => idleDrawing(sampleRig(loop, frame), shape).find(d => d.id === id);
  const brow = part('brow', 70);
  const adjusted = reshape({}, brow, 0, 'at', [6,-4], false);
  const shape = reshape(adjusted, part('main', 70), 2, 'at', [1,3], false);
  for (const f of [0, 68.5, 70, 75, 100, 114, 120]) {
    const before = part('brow', f), after = part('brow', f, shape);
    assert.deepEqual(after.nodes[0].at, [89.8,80.3]);
    assert.deepEqual(after.nodes[0].outgoing, [102,before.nodes[0].outgoing[1]-4]);
    assert.equal(after.transform, before.transform);
    assert.deepEqual(part('tip', f, shape).nodes[0].at, [91,189.2]);
    assert.deepEqual(part('eye-left', f, shape), part('eye-left', f));
  }
  assert.deepEqual(part('main', 0, shape), part('main', 120, shape));
  assert.ok(isStudyDocument({ ...document, idleLoop: { ...loop, shape } }));
  assert.ok(!isStudyDocument({ ...document, idleLoop: { ...loop, shape: { tip: [] } } }));
  shape.brow[0].at[0] = NaN;
  assert.ok(!isStudyDocument({ ...document, idleLoop: { ...loop, shape } }));
});

test('aligned handles keep the opposite length; independent handles leave the other side alone', () => {
  const controls = sampleRig(initialRig, 75);
  const eye = shape => idleDrawing(controls, shape)[3];
  const before = eye().nodes[1];
  const move = linked => eye(reshape({}, eye(), 1, 'outgoing', [2,3], linked)).nodes[1];
  assert.deepEqual(move(false).incoming, before.incoming);
  const { incoming: a, at, outgoing: b } = move(true);
  assert.ok(Math.abs((a[0]-at[0])*(b[1]-at[1])-(a[1]-at[1])*(b[0]-at[0])) < 1e-8);
  assert.ok(Math.abs(Math.hypot(a[0]-at[0], a[1]-at[1])-Math.abs(before.incoming[0])) < 1e-8);
});

test('cubic timing solves for time, affects only the selected interval, and validates on import', () => {
  const loop = makeIdleLoop(initialRig), original = structuredClone(loop);
  const key = loop.lift.at(-2);
  key.curve = [.1,0,.4,1];
  assert.ok(Math.abs(timingAt(.3125, key.curve)-.5) < 1e-7);
  assert.ok(sampleRig(loop,110).lift < sampleRig(original,110).lift);
  for (let f=0; f<=100; f+=.5) assert.deepEqual(sampleRig(loop,f), sampleRig(original,f));
  assert.deepEqual(sampleRig(loop, 0), sampleRig(loop, 120));
  assert.ok(isStudyDocument({ ...document, idleLoop: loop }));
  for (const invalid of [[0,0], [1,0,2,1], [1,-1,0,1], [0,0,NaN,1], null]) {
    key.curve = invalid;
    assert.ok(!isStudyDocument({ ...document, idleLoop: loop }));
  }
});

test('blink corrections belong to one eye and one closure interval, not to the playback time', () => {
  const id = 'eye-left', open = newBlink();
  const eye = (blink, design, shape) => idleDrawing({ ...neutral, blink }, shape, design)[3];
  for (const n of [-7, 0, 25, 50, 75, 100]) assert.deepEqual(eye(n, open), eye(n));
  const offsets = reshape({}, eye(100), 0, 'at', [4,2], false)[id];
  const closed = writeTarget(open, id, 100, undefined, offsets);
  assert.deepEqual(eye(0, closed), eye(0));
  assert.deepEqual(correction(closed, id, 50)[0].at, [2,1]);
  assert.deepEqual(correction(closed, id, 100)[0].at, [4,2]);
  assert.equal(correction(closed, 'eye-right', 100), undefined);
  const wide = reshape({}, eye(0), 2, 'at', [20.8,0], false);
  assert.deepEqual(correction(closed, id, 100, wide)[0].at, [8,2]);
  const mid = writeTarget(open, id, 50, undefined, offsets);
  assert.deepEqual(eye(100, mid), eye(100));
  assert.deepEqual(eye(-7, mid), eye(-7));
  assert.deepEqual(writeTarget(mid, id, 50), open);
  assert.equal(writeTarget(open, id, 0, undefined, offsets), open);
  assert.deepEqual(open.targets[id], []);
});

test('solo groups and mute affect only the composed result, including the turn and pitch channels', () => {
  const values = sampleRig(studies.glance.source, 45), original = structuredClone(values);
  let mix = toggleMix(fullMix, 'look', 'solo');
  mix = toggleMix(mix, 'pitch', 'solo');
  assert.deepEqual(compose(values, mix), { ...neutral, look: values.look, pitch: values.pitch });
  mix = toggleMix(mix, 'look', 'mute');
  assert.deepEqual(mix, { solo: ['pitch'], mute: ['look'] });
  assert.deepEqual(compose(values, mix), { ...neutral, look: 0, pitch: values.pitch });
  assert.deepEqual(compose(values, fullMix), original);
  const withHiddenYOffset = { ...values, y: 13.5, rotation: -8, scale: 1.08 };
  const allVisibleExpressionChannels = { solo: ['lift','tilt','press','blink','pitch','look'], mute: [] };
  assert.deepEqual(compose(withHiddenYOffset, allVisibleExpressionChannels), {
    ...neutral, y: 13.5, rotation: -8, scale: 1.08,
    lift: values.lift, tilt: values.tilt, press: values.press, blink: values.blink, pitch: values.pitch, look: values.look,
  }, 'soloing all exposed expression channels must preserve hidden PSR motion');
  assert.deepEqual(fullMix, { solo: [], mute: [] });
});

test('glance and shake keep the sampled source and give the continuous take a closed seam', () => {
  for (const [id, study] of Object.entries(studies)) {
    const { source, loop, duration, loopDuration } = study;
    assert.ok(isStudyDocument({ ...document, performances: { [id]: { source, loop } } }));
    const start = sampleRig(loop, 0);
    assert.deepEqual(start, sampleRig(loop, loopDuration));
    for (let f=0; f<=loopDuration; f+=.25) {
      const values = sampleRig(loop, f);
      if (f<=duration) assert.deepEqual(values, sampleRig(source, f));
      for (const p of idleDrawing(values)) assert.doesNotMatch(p.d+p.transform, /NaN|Infinity|undefined/);
    }
    for (const f of [.001, loopDuration-.001]) {
      for (const [key,v] of Object.entries(sampleRig(loop,f))) assert.ok(Math.abs(v-start[key]) < .00001);
    }
  }
  assert.equal(stillTime(studies.shake.start), 88.5/24);
  assert.equal(sampleRig(studies.glance.source, 130).look, -100);
  assert.equal(sampleRig(studies.shake.loop, 25).look, 100);
  assert.ok(sampleRig(studies.shake.loop, 30).look < 0);
});

test('brow changes never steer the nose tip or move the eyes during a turn', () => {
  const controls = sampleRig(studies.shake.loop, 20);
  const parts = press => idleDrawing({ ...controls, press });
  for (const v of [-100, 100]) {
    assert.notEqual(parts(v)[0].d, parts(0)[0].d);
    assert.deepEqual(parts(v).slice(2), parts(0).slice(2));
  }
});

test('imports reject invalid shape keys, blink rules, wrong clip duration and broken expression loops', () => {
  const design = newBlink();
  const id = 'eye-left';
  const offsets = reshape({}, idleDrawing(neutral)[3], 1, 'outgoing', [1,2], true)[id];
  const blinkDesign = writeTarget(design, id, 90, undefined, offsets);
  const project = { ...document, idle: { ...initialRig, blinkDesign }, performances: { glance: { loop: studies.glance.loop } } };
  assert.ok(isStudyDocument(JSON.parse(JSON.stringify(project))));
  for (const change of [d => d.rules.drop = NaN, d => d.reference[id][0] = 0, d => d.targets[id][0].amount = 0,
    d => d.targets[id][0].offsets.pop(), d => d.targets[id].push(d.targets[id][0])]) {
    const next = structuredClone(project);
    change(next.idle.blinkDesign);
    assert.equal(isStudyDocument(next), false);
  }
  for (const change of [r => r.look.pop(), r => r.look[0].value = 1, r => delete r.pitch, r => r.shape = {}, r => r.pitch[1].value = 125]) {
    const next = structuredClone(project);
    change(next.performances.glance.loop);
    assert.equal(isStudyDocument(next), false);
  }
  assert.equal(isStudyDocument({ ...project, performances: { shake: project.performances.glance } }), false);
});
test('review links restore a position and mix, not stale tracks from other studies', () => {
  const mix = { solo: ['look','pitch'], mute: ['blink'] };
  const href = reviewLink('https://example.test/?study=idle&clip=glance', 67, 'look', mix, 'split');
  const params = new URL(href).searchParams;
  assert.deepEqual(readPosition(params, ['look','pitch','blink'], 170, false), { frame: 67, channel: 'look', mix });
  assert.deepEqual(readPosition(params, channelIDs, 120, true), { frame: 65, channel: 'blink', mix: { solo: [], mute: ['blink'] } });
  params.set('frame','999');
  assert.equal(readPosition(params, channelIDs, 120, false).frame, 120);
});

test('PSR controls preserve identity by default, compose as transforms and validate sparse legacy data', () => {
  const rig = { ...initialRig, x: [{frame:0,value:0,ease:'smooth'},{frame:120,value:24,ease:'smooth'}],
    y: [{frame:0,value:0,ease:'smooth'},{frame:120,value:-12,ease:'smooth'}],
    rotation: [{frame:0,value:0,ease:'smooth'},{frame:120,value:30,ease:'smooth'}],
    scale: [{frame:0,value:1,ease:'smooth'},{frame:120,value:1.5,ease:'smooth'}] };
  assert.equal(sampleRig(initialRig,45).scale,1);
  assert.equal(sampleRig(initialRig,45).x,0);
  const source=idleDrawing(sampleRig(initialRig,45)), transformed=idleDrawing(sampleRig(rig,120));
  assert.deepEqual(source.map(p=>p.d),transformed.map(p=>p.d));
  assert.ok(transformed.every(p=>p.transform.includes('translate(24 -12)')));
  assert.ok(isStudyDocument({ ...document, idle:rig }));
  const broken=structuredClone(rig);broken.scale[1].value=0;
  assert.ok(!isStudyDocument({ ...document, idle:broken }));
  const loop=makeIdleLoop(rig);assert.equal(sampleRig(loop,0).x,sampleRig(loop,120).x);
  assert.equal(sampleRig(loop,0).scale,sampleRig(loop,120).scale);
});


test('state transitions blend into the destination loop without interrupting its phase', () => {
  const start = sampleRig(makeIdleLoop(initialRig), 0), target = studies.glance.loop;
  const immediate = sampleFlowTransition(start, target, 0, 30, 'smooth');
  const landed = sampleFlowTransition(start, target, 30, 30, 'smooth');
  for (const [key,value] of Object.entries(start)) assert.equal(immediate[key], value);
  assert.equal(immediate.look, 0); assert.equal(immediate.pitch, 0);
  assert.deepEqual(landed, sampleStateLoop(target, 30));
  const middle = sampleFlowTransition(start, target, 15, 30, 'smooth');
  assert.deepEqual(middle, blendValues(start, sampleStateLoop(target, 15), .5));
  assert.notDeepEqual(middle, start);
  assert.equal(sampleFlowTransition(start,target,15,30,'linear').look, sampleStateLoop(target,15).look * .5);
});


test('authored transitions add a zero-anchored choreography layer and hand off at the matched phase', () => {
  const source = sampleRig(makeIdleLoop(initialRig), 73);
  const target = studies.glance.loop;
  const clip = transitionClip('idle-to-glance');
  const phase = findEntryPhase(source, target);
  const atStart = sampleAuthoredFlowTransition(source, target, clip, 0, 42, 'smooth', phase, 1);
  const atEnd = sampleAuthoredFlowTransition(source, target, clip, 42, 42, 'smooth', phase, 1);
  assert.deepEqual(flowDrawingValues(atStart), flowDrawingValues(source), 'the transition must not jump at its entry');
  for (const [key, value] of Object.entries(flowDrawingValues(sampleStateLoop(target, phase + 42)))) assert.ok(Math.abs(flowDrawingValues(atEnd)[key] - value) < 1e-9, `handoff mismatch on ${key}`);
  const offset = sampleTransitionOffset(clip, 21, 1);
  assert.ok(offset.press > 0 && offset.blink > 0 && offset.look < 0, 'the middle has authored action, not a plain blend');
  assert.notDeepEqual(sampleAuthoredFlowTransition(source, target, clip, 21, 42, 'smooth', phase, 1), sampleFlowTransition(source, target, 21, 42, 'smooth'));
});

test('the return transition has its own choreography and remains finite at every subframe', () => {
  const source = sampleRig(studies.glance.loop, 92);
  const target = makeIdleLoop(initialRig);
  const clip = transitionClip('glance-to-idle');
  const phase = findEntryPhase(source, target);
  for (let frame = 0; frame <= 38; frame += .25) {
    const values = sampleAuthoredFlowTransition(source, target, clip, frame, 38, 'smooth', phase, 1.15);
    assert.ok(Object.values(values).every(Number.isFinite), `non-finite return transition at ${frame}f`);
  }
  assert.deepEqual(flowDrawingValues(sampleAuthoredFlowTransition(source, target, clip, 38, 38, 'smooth', phase, 1.15)), flowDrawingValues(sampleStateLoop(target, phase + 38)));
});

test('state previews keep the nose on one continuous expression-geometry branch', () => {
  const idle = sampleRig(makeIdleLoop(initialRig), 12);
  const normalized = flowDrawingValues(idle);
  assert.equal(normalized.look, 0);
  assert.equal(normalized.pitch, 0);
  const baseDrawing = idleDrawing(normalized).find(part => part.id === 'main');
  const target = studies.glance.loop;
  const lastBlend = flowDrawingValues(sampleFlowTransition(normalized, target, 30, 30, 'smooth'));
  const handoff = flowDrawingValues(sampleStateLoop(target, 30));
  const a = idleDrawing(lastBlend).find(part => part.id === 'main');
  const b = idleDrawing(handoff).find(part => part.id === 'main');
  assert.equal(a.d, b.d, 'transition completion must equal the sampled target loop pose');
  assert.equal(a.transform, b.transform);
  const legacyIdleDrawing = idleDrawing(idle).find(part => part.id === 'main');
  assert.equal(baseDrawing?.d, legacyIdleDrawing?.d, 'entering state preview must not snap the idle nose');
});

test('both state loops wrap and keep sampling after transition completion', () => {
  const idleLoop = makeIdleLoop(initialRig), glanceLoop = studies.glance.loop;
  assert.deepEqual(sampleStateLoop(idleLoop, 120), sampleRig(idleLoop, 0));
  assert.deepEqual(sampleStateLoop(glanceLoop, 170), sampleRig(glanceLoop, 0));
  assert.deepEqual(sampleStateLoop(glanceLoop, 205), sampleRig(glanceLoop, 35));
  assert.notDeepEqual(sampleStateLoop(glanceLoop, 145), sampleStateLoop(glanceLoop, 146));
});

test('idle state rendering preserves the authored geometry throughout the blink and return', () => {
  const rig = makeIdleLoop(initialRig);
  for (let frame = 0; frame <= 120; frame += .25) {
    const values = sampleRig(rig, frame), normal = idleDrawing(values), state = idleDrawing(flowDrawingValues(values));
    for (let i = 0; i < normal.length; i++) {
      assert.equal(state[i].d, normal[i].d, `idle geometry changed at ${frame}f (${normal[i].id})`);
      assert.equal(state[i].transform, normal[i].transform, `idle transform changed at ${frame}f (${normal[i].id})`);
    }
  }
});

const cast = { idle: makeIdleLoop(initialRig) };

test('legacy shake Y is dormant, recoverable, and shared by normal, solo and state renders', () => {
  const keys = [0, 25, 80].map((frame,i) => ({ frame, value:i===1?-18:0, ease:'smooth' }));
  const loop = { ...studies.shake.loop, y:keys };
  for (const enabled of [undefined,false,true]) {
    const rig = {...loop,objectMotion:enabled};
    const performances = { shake:{loop:rig} };
    const values = sampleRig(expressionRig(rig),25);
    assert.equal(values.y,enabled?-18:0);
    assert.equal(rig.y[1].value,-18);
    assert.deepEqual(compose(values,{ solo:['lift','tilt','press','blink','pitch','look'],mute:[] }),values);
    assert.deepEqual(loopInk({...cast,performances},{state:'shake',phase:25}),idleDrawing(values));
    assert.ok(isStudyDocument(JSON.parse(JSON.stringify({...document,performances}))));
  }
  assert.equal(isStudyDocument({...document,performances:{shake:{loop:{...loop,objectMotion:'false'}}}}),false);
  const solo=compose(neutral,{solo:['blink'],mute:[]});
  assert.equal(Object.hasOwn(solo,'look'),false,'do not change the idle geometry branch when soloing');
});

test('the terminal stays on the bridge through fast turns and partial pitch', () => {
  for (const study of Object.values(studies)) for (let f=0; f<study.loopDuration; f+=.5) {
    const [,main,tip]=idleDrawing(sampleRig(study.loop,f));
    const [x,y]=main.nodes.at(-1).at;
    const [a,b]=tip.nodes[0].at, [c,d]=tip.nodes[3].at;
    assert.ok(Math.hypot((a+c)/2-x,(b+d)/2-y)<2, `detached heel at ${f}`);
  }
});

test('every directed transition continues from an arbitrary trigger into the exact running destination', () => {
  assert.equal(tour.length,6);
  for (const state of tour) for (const to of tour) {
    if (state===to) continue;
    const source={state,phase:period(state)*.39+.125};
    const c=begin(source,to,{}), duration=c.edge.recipe.duration;
    assert.deepEqual(cursorInk(cast,c),loopInk(cast,source));
    assert.deepEqual(edgeInk(cast,c.edge,duration),loopInk(cast,{state:to,phase:landing[to]}));
    for (let f=.25;f<duration;f+=.5) {
      const parts=edgeInk(cast,c.edge,f);
      assert.equal(parts.length,new Set(parts.map(p=>p.id)).size);
      for (const part of parts) {
        assert.ok(part.d.startsWith('M'));
        assert.doesNotMatch(part.d+part.transform,/NaN|Infinity|undefined/);
      }
    }
    const landed=advance(c,duration+.375,false,{});
    assert.equal(landed.edge,undefined);
    assert.equal(landed.loop.phase,landing[to]+.375);
    const tick=advance(landed,1,false,{});
    assert.equal(tick.loop.phase,landing[to]+1.375);
    assert.deepEqual(cursorInk(cast,tick),cursorInk(cast,advance(tick,period(to),false,{})));
  }
});

test('shake settles intact, lifts with open eyes, then closes into the moving dip', () => {
  const {edge}=begin({state:'shake',phase:departure.shake},'dip',{});
  assert.equal(edge.recipe.style,'gesture');
  assert.equal(defaultRecipe('shake','dip','scatter').style,'scatter');
  assert.equal(defaultRecipe('glance','idle').style,'scatter');
  const pose=f=>edgeInk(cast,edge,f);
  const y=parts=>Number(parts[1].transform.match(/^translate\(\S+ (\S+?)\)/)[1]);
  const eyeHeight=eye=>{
    const ys=eye.nodes.map(n=>n.at[1]);
    return Math.max(...ys)-Math.min(...ys);
  };
  for (let f=0;f<=edge.recipe.duration;f+=.5) {
    const parts=pose(f);
    assert.deepEqual(parts.map(p=>p.id),['brow','main','tip','eye-left','eye-right']);
    assert.equal(parts[1].transform,parts[2].transform);
    for (const eye of parts.slice(3)) {
      if (f<=28) assert.ok(eyeHeight(eye)>19,`early blink at ${f}`);
      if (f>=34) assert.ok(eyeHeight(eye)<14,`open eye at ${f}`);
    }
  }
  assert.ok(y(pose(0)) < y(pose(14)) && Math.abs(y(pose(14)))<2);
  assert.ok(y(pose(24)) < -6 && y(pose(38)) > 25);
  // The approach follows the edited dip itself, not a baked neutral-to-bow blend.
  const noOffsets={...edge,recipe:{...edge.recipe,strength:0}};
  for (const phase of [0,10,18,22]) {
    assert.deepEqual(edgeInk(cast,noOffsets,14+phase),loopInk(cast,{state:'dip',phase}));
  }
  for (const duration of [24,38,72,144]) {
    const retimed={...edge,recipe:{...edge.recipe,duration}};
    const h=.01, end=y(pose(38));
    const incoming=(end-y(edgeInk(cast,retimed,duration-h)))/h;
    const outgoing=(y(loopInk(cast,{state:'dip',phase:landing.dip+h}))-end)/h;
    assert.ok(Math.abs(incoming-outgoing)<.025,`speed change at ${duration}f`);
  }
});

const phraseLength=state=>clockAt(state,departure[state])-clockAt(state,landing[state]);

test('a tour only plays the authored phrase, while manual playback continues past its exit cue', () => {
  for (const state of tour) {
    const c={loop:{state,phase:landing[state]},elapsed:0};
    const length=phraseLength(state);
    assert.ok(length>0 && length<clockAt(state,period(state)));
    const manual=advance(c,departure[state]-landing[state]+.125,false,{});
    assert.equal(manual.edge,undefined);
    assert.ok(manual.loop.phase>departure[state]);
    const back=advance(c,period(state),false,{});
    assert.ok(Math.abs(back.loop.phase-landing[state])<1e-6);
    const auto=advance(c,length+.125,true,{});
    assert.equal(auto.edge.source.phase,departure[state]);
    assert.ok(Math.abs(auto.elapsed-.125)<1e-6);
    assert.equal(advance(manual,.25,true,{}).edge,undefined,'no seek back to a missed cue');
  }
});

test('fractional paints and a long tick land on the same take across multiple handoffs', () => {
  const start={loop:{state:'shake',phase:21.35},elapsed:0};
  let c=start, t=0;
  for (let i=0;i<1420;i++) {
    const dt=[.46,.75,1.25,1.54][i%4];
    t+=dt;
    c=advance(c,dt,true,{});
    if (i%17) continue;
    const direct=advance(start,t,true,{});
    assert.equal(c.loop.state,direct.loop.state);
    assert.equal(c.edge?.to,direct.edge?.to);
    assert.ok(Math.abs(c.loop.phase-direct.loop.phase)<1e-5);
    assert.ok(Math.abs(c.elapsed-direct.elapsed)<1e-5);
  }
});

test('automatic sequence replays identically across a second lap, including every handoff', () => {
  const lap=tour.reduce((n,state,i)=>n+phraseLength(state)+defaultRecipe(state,tour[(i+1)%tour.length]).duration,0);
  const first=[],visited=new Set();
  let cursor={loop:{state:'idle',phase:landing.idle},elapsed:0};
  for (let i=0;i<lap*2;i++) {
    const ink=cursorInk(cast,cursor);
    if (i<lap) first.push(ink);
    else assert.deepEqual(ink,first[i-lap],`frame ${i}`);
    visited.add(cursor.loop.state);
    cursor=advance(cursor,1,true,{});
  }
  assert.deepEqual([...visited],tour);
});

test('retiming and travel edits belong to one direction and survive project import', () => {
  const id=direction('shake','glance'), fallback=defaultRecipe('shake','glance');
  const recipe={...fallback,style:'write',duration:88,travel:1.3,strength:.7};
  const transitions={[id]:recipe};
  const copy=JSON.parse(JSON.stringify({...document,transitions}));
  assert.ok(isStudyDocument(copy));
  assert.deepEqual(recipeFor(copy.transitions,'shake','glance'),recipe);
  assert.deepEqual(recipeFor(copy.transitions,'glance','shake'),defaultRecipe('glance','shake'));
  const source={state:'shake',phase:14};
  const shots=styles.map(style=>edgeInk(cast,{source,to:'glance',recipe:{...recipe,style}},32));
  assert.notDeepEqual(shots[0],shots[1]);assert.notDeepEqual(shots[1],shots[2]);
  assert.notDeepEqual(shots[1],edgeInk(cast,{source,to:'glance',recipe:{...recipe,travel:.4}},32));
  for (const patch of [{duration:NaN},{duration:0},{duration:30.5},{ease:'bad'},{style:'bad'},{travel:2},{strength:-1}]) {
    assert.equal(isStudyDocument({...document,transitions:{[id]:{...recipe,...patch}}}),false);
  }
  for (const key of ['idle-to-idle','bad-to-shake','shake-to-coil','glance-to-shake-to-idle']) {
    assert.equal(isStudyDocument({...document,transitions:{[key]:fallback}}),false);
  }
});
