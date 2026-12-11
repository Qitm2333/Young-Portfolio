import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { phraseCurve, joinedCord } = await server.ssrLoadModule('/projects/loose-connections/strands/curves.ts');
const { spoolFrame, spoolTiming, SPOOL_DURATION, SPOOL_FEED_END, SPOOL_PULL_START, SPOOL_PULL_END } = await server.ssrLoadModule('/projects/loose-connections/strands/SpoolMotion.ts');
const { layoutPhrase, pathLengths, atDistance } = await server.ssrLoadModule('/projects/loose-connections/strands/phrase-layout.ts');
const { PhraseRope } = await server.ssrLoadModule('/projects/loose-connections/strands/PhraseRope.ts');
const { DEFAULT_PHYSICS } = await server.ssrLoadModule('/projects/loose-connections/hanging/physics.ts');
const { defaultStudyWind } = await server.ssrLoadModule('/projects/loose-connections/hanging/settings.ts');
const { strandTextStyle, STRAND_FONTS, STRAND_ACCENTS } = await server.ssrLoadModule('/projects/loose-connections/strands/fonts.ts');

const formats = [[1080,1440],[1440,1080]];
test('feed integrates a smooth velocity ramp, pauses briefly, then extracts and loops deterministically', () => {
  for (const [w,h] of formats) {
    let last = 0;
    for (let t = 0; t <= SPOOL_DURATION - .01; t += .025) {
      const f = spoolTiming(t,w,h);
      assert.ok(f.feed >= last - 1e-8); last = f.feed;
      assert.ok(f.pull >= 0 && f.pull <= 1);
    }
    assert.equal(spoolTiming(0,w,h).feed,h*.12);
    assert.ok(Math.abs(spoolTiming(SPOOL_FEED_END,w,h).feed-spoolTiming(0,w,h).total)<1e-8);
    assert.equal(spoolTiming((SPOOL_FEED_END+SPOOL_PULL_START)/2,w,h).phase,'hold');
    assert.equal(spoolTiming(SPOOL_PULL_START+.1,w,h).phase,'pull');
    assert.equal(spoolTiming(SPOOL_PULL_END+.1,w,h).phase,'clear');
    assert.deepEqual(spoolFrame(SPOOL_DURATION,w,h),spoolFrame(0,w,h));
    assert.ok(spoolFrame(SPOOL_PULL_END+.1,w,h).points.every(p=>p.y < -h*.3));
    const epsilon=.001;
    assert.ok((spoolTiming(epsilon,w,h).feed-spoolTiming(0,w,h).feed)/epsilon < .01);
    assert.ok((spoolTiming(SPOOL_FEED_END,w,h).feed-spoolTiming(SPOOL_FEED_END-epsilon,w,h).feed)/epsilon < .01);
  }
});
test('folds conserve every material segment rather than scaling or stretching the strand', () => {
  for (const [w,h] of formats) for (let t=0;t<SPOOL_DURATION;t+=.05) {
    const f=spoolFrame(t,w,h), ds=f.feed/(f.points.length-1);
    assert.ok(Math.abs(f.lengths.at(-1)-f.feed)<1e-7);
    for(let i=1;i<f.points.length;i++) {
      assert.ok(Number.isFinite(f.points[i].x)&&Number.isFinite(f.points[i].y));
      assert.ok(Math.abs(Math.hypot(f.points[i].x-f.points[i-1].x,f.points[i].y-f.points[i-1].y)-ds)<1e-8);
    }
    for(const p of f.points.filter(p=>p.y>0&&p.y<h)) {
      assert.ok(p.x>Math.min(w,h)*.05 && p.x<w-Math.min(w,h)*.05,'leave lateral safety space for the symbols');
    }
  }
});
test('fixed material flows continuously, including entrance, feed stop, and tension onset', () => {
  for (const [w,h] of formats) {
    let last=spoolFrame(0,w,h);
    for(let t=1/60;t<SPOOL_DURATION;t+=1/60) {
      const f=spoolFrame(t,w,h);
      assert.ok(Math.abs(f.bendAmplitude-last.bendAmplitude)<.08,'no solver branch flips');
      for(let d=0;d<Math.min(last.feed,f.feed);d+=150) {
        const p=atDistance(f.points,f.lengths,d), q=atDistance(last.points,last.lengths,d);
        assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<Math.min(w,h)*.09,'no teleporting material');
      }
      last=f;
    }
    const f=spoolFrame(5.1,w,h), g=spoolFrame(5.2,w,h);
    assert.equal(f.feed,g.feed);
    assert.ok(f.points.some((p,i)=>Math.hypot(p.x-g.points[i].x,p.y-g.points[i].y)>2),'the gathered strand remains alive, not frozen in a stored pose');
  }
});
const headingVariation=(points,start,end)=>{
  const angles=[];
  for(let i=start+1;i<end;i++)angles.push(Math.atan2(points[i].y-points[i-1].y,points[i].x-points[i-1].x));
  return angles.slice(1).reduce((v,a,i)=>v+Math.abs(Math.atan2(Math.sin(a-angles[i]),Math.cos(a-angles[i]))),0);
};
test('tension opens the head first while the lower folds remain curved and moving', () => {
  for(const [w,h] of formats) {
    const f=spoolFrame(7.2,w,h), g=spoolFrame(7.3,w,h);
    const top=headingVariation(f.points,0,128), lower=headingVariation(f.points,256,640);
    assert.ok(top<lower*.02);
    assert.ok(lower>Math.PI*2);
    assert.ok(f.points.slice(256).some((p,j)=>Math.hypot(p.x-g.points[j+256].x,p.y-g.points[j+256].y)>2));
    assert.equal(f.points.at(-1).x,w*.5);
    assert.ok(f.points.at(-1).y>h*.95,'tail follows later, not a whole-strand translation');
  }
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
