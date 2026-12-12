import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { phraseCurve, joinedCord } = await server.ssrLoadModule('/projects/loose-connections/strands/curves.ts');
const { spoolFrame, spoolPeriod } = await server.ssrLoadModule('/projects/loose-connections/strands/SpoolMotion.ts');
const { createSlackFeed, stepSlackFeed, slackFeedPoints, slackCycleDuration, slackPlayer, DEFAULT_SLACK_FEED } = await server.ssrLoadModule('/projects/loose-connections/strands/SlackFeedSimulation.ts');
const { layoutPhrase, pathLengths, atDistance } = await server.ssrLoadModule('/projects/loose-connections/strands/phrase-layout.ts');
const { PhraseRope } = await server.ssrLoadModule('/projects/loose-connections/strands/PhraseRope.ts');
const { DEFAULT_PHYSICS } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const { defaultStudyWind } = await server.ssrLoadModule('/projects/loose-connections/hanging/settings.ts');
const { strandTextStyle, STRAND_FONTS, STRAND_ACCENTS } = await server.ssrLoadModule('/projects/loose-connections/strands/fonts.ts');

const lastStep = Math.floor(slackCycleDuration(1.9) * 120);
const formats = [[1080,1440],[1440,1080]];
function printedFrames(width, height, rate, settings = DEFAULT_SLACK_FEED) {
  const play = slackPlayer(width, height, settings, rate);
  return time => spoolFrame(play(time));
}
test('printed samples follow the line through feed, reversal, pull and tail in both crops', () => {
  for (const [w,h] of formats) {
    const rate = 1.9, play = printedFrames(w,h,rate), state = createSlackFeed(w,h);
    let previous = 0;
    for (const step of [0,72,228,324,378,379,441,480,514,555,590,lastStep]) {
      while (previous < step) { stepSlackFeed(state,1/120,rate,true); previous++; }
      const raw = slackFeedPoints(state), f = play(step/120);
      assert.deepEqual(f.points[0],raw[0]);
      assert.deepEqual(f.points.at(-1),raw.at(-1));
      for (let i=1; i<raw.length-1; i++) {
        assert.equal(f.points[2*i].x,(raw[i].x+raw[i+1].x)/2);
        assert.equal(f.points[2*i].y,(raw[i].y+raw[i+1].y)/2);
      }
    }
  }
});
test('02 can match custom 03 guides, material and timing, including take-up', () => {
  const rate = 1.9, line = createSlackFeed(1080, 1440, {
    bending: 3.5, density: .8, bendDamping: 3, airDrag: 2.5, friction: .24,
    span: .6, surplus: 1.8, clamped: false,
  });
  const play = printedFrames(1080, 1440, rate, line.settings);
  for (let i = 1; i <= lastStep; i++) {
    stepSlackFeed(line, 1/120, rate, true);
    if (i % 60 === 0) {
      const frame = play(i/120);
      assert.deepEqual(frame.points, spoolFrame(line).points);
      assert.equal(frame.top, line.top);
    }
  }
  assert.ok(Math.abs(spoolPeriod(1440, line.settings.surplus) - line.supplied) < 1e-6);
});
test('long render gaps do not lose simulation time or alter the path', () => {
  const rate = 1.9;
  const full = slackPlayer(1080, 1440, DEFAULT_SLACK_FEED, rate);
  const sparse = slackPlayer(1080, 1440, DEFAULT_SLACK_FEED, rate);
  for (let i = 0; i <= lastStep; i++) {
    const expected = full(i/120);
    if (i % 23 === 0 || i === lastStep) {
      const frame = sparse(i/120);
      assert.deepEqual(frame.points, expected.points);
      assert.equal(frame.feed, expected.feed);
    }
  }
  assert.deepEqual(sparse(0).points, createSlackFeed(1080, 1440).points);
});
test('material stays ordered, follows both guides and does not squeeze into the first ripple', () => {
  const h=1440, state=createSlackFeed(1080,h);
  for (let i=0; i<lastStep; i++) {
    stepSlackFeed(state,1/120,1.9,true);
    const f=spoolFrame(state);
    const top = state.withdrawn + (.5-state.settings.span/2)*h;
    assert.ok(Math.abs(f.distanceAt(top)-(state.top*h-f.points[0].y)) < 1e-6);
    if (state.elapsed > 2.4) {
      const inlet = state.inlet*h + state.supplied;
      assert.ok(Math.abs(f.length-f.distanceAt(inlet)-(f.points.at(-1).y-state.inlet*h)) < 1e-5);
    }
    for (let d=top; d<top+f.length; d+=50) assert.ok(f.distanceAt(d+50)-f.distanceAt(d)>48);
  }
});
test('retiring inlet links do not kick or twist the print during the dip', () => {
  const play = printedFrames(1080, 1440, 1.9);
  const sample = tick => {
    const { points, lengths, distanceAt, angleAt } = play(tick / 120);
    const at = d => atDistance(points, lengths, d);
    return Array.from({ length: 19 }, (_, j) => {
      const d = distanceAt(5132 + 12 * j);
      return { ...at(d), angle: angleAt(d, 16) };
    });
  };
  let a = sample(328), b = sample(329);
  for (let tick = 330; tick <= 376; tick++) {
    const c = sample(tick);
    for (const [j, p] of b.entries()) {
      const kick = Math.hypot(a[j].x + c[j].x - 2 * p.x, a[j].y + c[j].y - 2 * p.y);
      const twist = a[j].angle + c[j].angle - 2 * p.angle;
      assert.ok(kick < 2, 'inlet kick at tick ' + tick);
      assert.ok(Math.abs(Math.atan2(Math.sin(twist), Math.cos(twist))) < .1, 'twist at tick ' + tick);
    }
    a = b; b = c;
  }
});
test('take-up settles without a lateral snap or vertical jerk as the top folds leave', () => {
  for (const [w,h] of formats) {
    const play = printedFrames(w,h,1.9);
    const marks = Array.from({length: 32}, (_,j) => spoolPeriod(h) + h * (.18 + .02*j));
    let previous, velocity;
    for (let i = 480; i <= lastStep; i++) {
      const f = play(i/120);
      const points = marks.map(m => atDistance(f.points, f.lengths, f.distanceAt(m)));
      if (previous) {
        const dy = points.map((p,j) => p.y - previous[j].y);
        for (const [j,p] of points.entries()) {
          assert.ok(Math.abs(p.x - previous[j].x) < h * .0015, 'lateral snap at tick ' + i);
        }
        // Allow the lateral wave to carry the print, but not a sudden reversal along the cord.
        if (velocity) for (let j = 0; j < marks.length; j++) {
          assert.ok(Math.abs(dy[j] - velocity[j]) < h * .0005, `mark ${j} jerked at tick ${i} in ${w}x${h}`);
        }
        velocity = dy;
      }
      previous = points;
    }
  }
});
test('the next print repeat returns to the same visible marks at the loop boundary', () => {
  for (const [w,h] of formats) for (const rate of [1,1.9,2]) {
    const play=printedFrames(w,h,rate), first=play(0), end=play(slackCycleDuration(rate));
    for (let d=.18*h; d<.83*h; d+=35) {
      const a=atDistance(first.points,first.lengths,first.distanceAt(d));
      const b=atDistance(end.points,end.lengths,end.distanceAt(d+spoolPeriod(h)));
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1);
    }
  }
});
test('backward seeking and replay recover the same folded artwork', () => {
  const play=printedFrames(1080,1440,1.9), fold=play(2.7);
  const dip=play(3.14), pull=play(4.5);
  assert.ok(dip.distanceAt(400)>fold.distanceAt(400)+100);
  assert.ok(pull.distanceAt(400)<fold.distanceAt(400)-500);
  assert.deepEqual(play(2.7).points,fold.points);
  assert.deepEqual(play(0).points,printedFrames(1080,1440,1.9)(0).points);
});
test('font choices retain real individual styles and provide a uniform-type option', () => {
  assert.equal(STRAND_FONTS.length,7); assert.equal(STRAND_ACCENTS.length,4);
  assert.notEqual(strandTextStyle({text:'room',script:false},60,'bodoni','none').fontFamily,strandTextStyle({text:'room',script:false},60,'caveat','none').fontFamily);
  assert.equal(strandTextStyle({text:'room',script:true},60,'bodoni','none').fontFamily,'"LC Bodoni", serif');
  assert.match(strandTextStyle({text:'慢慢生长',script:false},60,'bodoni','allura').fontFamily,/Songti/);
});
test('word ports connect forward along their own tangent without folded-back handles', () => {
  const path = joinedCord([{x:30,y:0},{x:40,y:0},{x:60,y:0},{x:70,y:0}],{x:0,y:0,dx:1,dy:0},{x:100,y:0,dx:1,dy:0});
  assert.doesNotMatch(path,/NaN|Infinity/);
  const nums = path.match(/-?\d+(?:\.\d+)?/g).map(Number);
  const xs = nums.filter((_,i) => i%2===0);
  assert.ok(xs.every((x,i) => !i || x >= xs[i-1]));
});
test('phrase turbulence uses shared Willow mechanics with pinned ends and rigid word spans', () => {
  const unit=1080, curve=phraseCurve('portrait',1080,1440), len=pathLengths(curve).at(-1);
  const boxes=[{width:100,height:50},{width:180,height:65}];
  const slots=layoutPhrase(len,boxes,unit);
  const physics={...DEFAULT_PHYSICS,...defaultStudyWind('willow'),endMass:.25};
  const before=JSON.stringify(physics);
  const rope=new PhraseRope(unit,len+60,slots,boxes,curve,1080,1440);
  assert.equal(rope.simulation.particles.length > 0, true);
  const pin0=rope.simulation.particles[0].position.clone(),pin1=rope.simulation.particles.at(-1).position.clone();
  for(let i=0;i<120;i++) rope.step(1/60,physics,100,'breeze');
  assert.ok(rope.simulation.particles[0].position.distanceTo(pin0)<1e-6);
  assert.ok(rope.simulation.particles.at(-1).position.distanceTo(pin1)<1e-6);
  for(const c of rope.simulation.constraints.filter(c=>c.kind==='paper')) {
    assert.ok(Math.abs(rope.simulation.particles[c.a].position.distanceTo(rope.simulation.particles[c.b].position)-c.length)<.001);
  }
  assert.ok(rope.points(1080,1440).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  assert.equal(JSON.stringify(physics),before);
  const windy=rope.simulation.particles.map(p=>p.position.clone());
  for(let i=0;i<120;i++) rope.step(1/60,physics,0,'breeze');
  assert.ok(rope.simulation.particles.some((p,i)=>p.position.distanceTo(windy[i])>5));
});
