import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server=await createServer({logLevel:'silent',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
after(()=>server.close());
const {upperStates,upperPeriods,upperShots,upperTotalFrames,upperTransport,upperShotDrawing:draw}=
  await server.ssrLoadModule('/projects/sheep-line/playground/machinePlayback2.ts');
const {locate,advanceHead,audition,current}=upperTransport;
const [face,write,coil,catchLink]=upperShots;
const initial={time:0,solo:false,extra:0};
function at(time) {
  const {shot,local}=locate(time);
  return draw(shot,local);
}

test('upper sequence keeps the opening, continuous writing, catch and frown on the film beats',()=>{
  assert.deepEqual(upperStates,['face','coil']);
  assert.deepEqual(upperShots.map(s=>s.start),[0,105,165,195]);
  assert.equal(upperTotalFrames,305);
  for(const [node,edge] of [[face,write],[coil,catchLink]]) {
    assert.deepEqual(draw(node,upperPeriods[node.from]),draw(node,0));
    assert.deepEqual(draw(edge,0),draw(node,node.length));
    assert.deepEqual(draw(edge,edge.length),at(edge.start+edge.length));
  }
  assert.ok(at(125).some(p=>p.id==='eye-right'));
  assert.ok(at(130).some(p=>p.id==='lid'));
  for(let f=135;f<=210;f+=.5){
    const ink=at(f);
    assert.equal(ink.length,1);
    assert.equal(ink[0].d.match(/M/g).length,1);
    assert.notDeepEqual(ink,at(f+.25));
  }
  assert.equal(at(220).length,5);
  assert.notDeepEqual(at(220),at(240));
  assert.notDeepEqual(at(240),at(0));
  assert.notDeepEqual(at(265),at(0));
  assert.deepEqual(at(280),at(0));
});

test('both upper nodes loop independently and a manual link carries the visible pose into the target loop',()=>{
  for(const [node,edge,target] of [[face,write,coil],[coil,catchLink,face]]) {
    const period=upperPeriods[node.from];
    for(const f of [0,.25,5.75,period/2,period-.125]) {
      const solo=advanceHead(audition(initial,node),3*period+f);
      assert.equal(current(solo).shot,node);
      assert.equal(current(solo).local,f);
      const start=audition(solo,edge);
      assert.deepEqual(draw(edge,0,start.pickup),draw(node,f));
      const landed=advanceHead(start,edge.length+2*upperPeriods[target.from]+.25);
      assert.equal(current(landed).shot,target);
      assert.equal(current(landed).local,.25);
      assert.equal(landed.pickup,undefined);
    }
  }
});

test('two upper laps are identical and all intermediate paths are finite at fractional frames',()=>{
  let head=initial;
  for(let f=0;f<2*upperTotalFrames;f+=.5){
    const {shot,local}=current(head);
    const ink=draw(shot,local,head.pickup);
    assert.deepEqual(ink,at(f%upperTotalFrames));
    for(const p of ink){
      assert.match(p.d,/^M/);
      assert.doesNotMatch(p.d+p.transform,/NaN|Infinity|undefined/);
    }
    head=advanceHead(advanceHead(head,.125),.375);
  }
});

// During writing, the open path is already in disc space (no object motion).
// Check the actual trimmed ends rather than the timing keys that drive them.
function nibs(ink) {
  const {d}=ink.find(p=>p.id==='main');
  const numbers=d.replace(/[MC]/g,' ').trim().split(/\s+/).map(Number);
  return [numbers.slice(0,2),numbers.slice(-2)];
}
const delta=([x,y],[a,b])=>[x-a,y-b];
const distance=(a,b)=>Math.hypot(...delta(a,b));

test('the nib draws around the first crest and the short lead feeds the bowl without a speed spike',()=>{
  const [before,top,after]=[134,135,136].map(f=>nibs(at(f))[1]);
  assert.ok(before[0]>top[0] && top[0]>after[0]);
  assert.ok(before[1]>top[1] && top[1]<after[1]);
  for(let f=135;f<=155;f++) {
    const [a,b]=nibs(at(f-1)),[c,d]=nibs(at(f));
    assert.ok(distance(b,d)>2 && distance(b,d)<22,`leading cut at ${f}`);
    if(f>=145) assert.ok(distance(a,c)<22,`trailing cut at ${f}`);
  }
});

test('both ends carry velocity through entry, solo wrap and catch, including fractional playback',()=>{
  const dt=.05;
  for(const sample of [t=>at(165+t),t=>draw(coil,t),t=>at(195+t)]) {
    const [left,centre,right]=[-dt,0,dt].map(t=>nibs(sample(t)));
    for(const i of [0,1]) {
      const a=delta(centre[i],left[i]), b=delta(right[i],centre[i]);
      assert.ok(Math.hypot(...a)/dt>6 && Math.hypot(...a)/dt<14);
      assert.ok(distance(a,b)/dt<1,`cut ${i}: ${a} → ${b}`);
    }
  }
});
