import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({logLevel:'silent',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
after(()=>server.close());
const {shots,states,periods,totalFrames,initialHead,locate,current,setSolo,seekLocal,advanceHead,audition,previewPhase,loopDrawing,shotDrawing,idleToBrowSourceFrame} =
  await server.ssrLoadModule('/projects/sheep-line/playground/machinePlayback.ts');
const nodes=shots.filter(s=>!s.to);
const edges=shots.filter(s=>s.to);

test('four independent loops and four directed links share one sequence ruler',()=>{
  assert.deepEqual(states,['idle','brow','orbit','shake']);
  assert.equal(totalFrames,305);
  assert.deepEqual(shots.map(s=>s.start),[0,12,79,131,148,167,208,257]);
  for (const [i,node] of nodes.entries()) {
    const edge=edges[i];
    assert.equal(node.from,states[i]);
    assert.equal(edge.from,node.from);
    assert.equal(edge.to,states[(i+1)%4]);
    assert.equal(locate(node.start+node.length).shot,edge);
    assert.equal(locate(edge.start+edge.length).shot,nodes[(i+1)%4]);
    assert.ok(node.length<periods[node.from]);
    assert.deepEqual(loopDrawing(node.from,0),loopDrawing(node.from,periods[node.from]));
    assert.deepEqual(shotDrawing(edge,0),loopDrawing(node.from,node.length));
    assert.notDeepEqual(loopDrawing(node.from,0),loopDrawing(node.from,node.from==='shake'?26:node.length*.32));
    assert.deepEqual(shotDrawing(edge,edge.length),loopDrawing(edge.to,0));
  }
});

test('clicking an outgoing arrow picks up the visible phase and keeps its target looping',()=>{
  for (const [i,node] of nodes.entries()) for(const part of [.01,.29,.67,.99]) {
    const edge=edges[i];
    const solo=advanceHead(audition(initialHead,node),periods[node.from]*(2+part));
    assert.equal(locate(solo.time).shot,node);
    const start=audition(solo,edge);
    assert.ok(Math.abs(start.pickup-periods[node.from]*part)<1e-6);
    assert.deepEqual(shotDrawing(edge,0,start.pickup),loopDrawing(node.from,current(solo).local));
    const landed=advanceHead(start,edge.length+.25);
    const again=advanceHead(landed,periods[edge.to]*3);
    assert.equal(again.pickup,undefined);
    assert.equal(again.solo,true);
    assert.equal(locate(again.time).shot.from,edge.to);
    assert.ok(Math.abs(current(again).local-.25)<1e-6);
  }
});

test('all thumbnails continue across solo wrap; the active node matches its preview',()=>{
  for(const node of nodes) {
    const before=advanceHead(audition(initialHead,node),periods[node.from]-.5);
    const after=advanceHead(before,1);
    for(const other of nodes){
      const d=previewPhase(after,other)-previewPhase(before,other);
      const elapsed=(d+periods[other.from])%periods[other.from];
      assert.ok(elapsed>.7 && elapsed<1.3,`${node.from} interrupted ${other.from}: ${elapsed}`);
    }
    assert.ok(Math.abs(previewPhase(after,node)-.5)<1e-6);
  }
});

test('every frame and boundary matches on the second pass, with a continuously separated orbit',()=>{
  let head=initialHead;
  for(let f=0;f<totalFrames*2;f++) {
    const {shot,local}=locate(head.time);
    assert.equal(head.time,f%totalFrames);
    const ink=shotDrawing(shot,local,head.pickup);
    const sample=locate(f%totalFrames);
    assert.deepEqual(ink,shotDrawing(sample.shot,sample.local));
    if(!shot.to && shot.from==='orbit') assert.equal(ink.length,6);
    assert.equal(new Set(ink.map(p=>p.id)).size,ink.length);
    for(const part of ink) assert.doesNotMatch(part.d+part.transform,/NaN|Infinity|undefined/);
    for(const node of nodes) assert.equal(previewPhase(head,node),previewPhase({...initialHead,time:f%totalFrames},node));
    head=advanceHead(advanceHead(head,.375),.625);
  }
});


test('solo and sequence rulers preserve the visible pose, even past the exit cue',()=>{
  for(const [i,node] of nodes.entries()) {
    const duration=periods[node.from];
    const group=advanceHead(initialHead,node.start+3.25);
    const solo=setSolo(group,true);
    assert.equal(current(solo).length,duration);
    assert.ok(Math.abs(current(solo).local-3.25)<1e-6);
    assert.ok(Math.abs(setSolo(solo,false).time-group.time)<1e-6);
    const late=seekLocal(solo,duration-1);
    const resume=setSolo(late,false);
    assert.equal(current(resume).shot,edges[i]);
    assert.equal(resume.pickup,duration-1);
    assert.deepEqual(shotDrawing(edges[i],0,resume.pickup),loopDrawing(node.from,duration-1));
    const next=advanceHead(resume,edges[i].length);
    assert.equal(next.pickup,undefined);
    assert.equal(current(next).shot,nodes[(i+1)%4]);
    assert.equal(current(next).local,0);
  }
});

test('stepping and fractional playback stay in sync on the longer solo ruler',()=>{
  for(const node of nodes) {
    let head=audition(initialHead,node);
    for(let f=0;f<periods[node.from]*3;f++) {
      const clip=current(head);
      assert.equal(clip.shot,node);
      assert.equal(clip.local,f%periods[node.from]);
      head=advanceHead(advanceHead(head,.4),.6);
    }
    assert.equal(current(head).local,0);
    assert.equal(current(seekLocal(head,-1)).local,periods[node.from]-1);
    const start=audition(head,edges[nodes.indexOf(node)]);
    assert.equal(start.pickup,0);
    assert.deepEqual(shotDrawing(current(start).shot,0,start.pickup),loopDrawing(node.from,0));
  }
});

test('a manual settle from either rest does not start a new shake',()=>{
  const edge=edges[3];
  for(let f=1;f<edge.length;f++) {
    for(const pickup of [0,14.5,periods.shake-1]) {
      assert.deepEqual(shotDrawing(edge,f,pickup),loopDrawing('idle',0));
    }
  }
});


test('the frown release and orbit catch keep moving through the whole handoff',()=>{
  for(const index of [1,2]) {
    const edge=edges[index];
    const frames=Array.from({length:edge.length+1},(_,f)=>shotDrawing(edge,f));
    for(let f=0;f<edge.length;f++) assert.notDeepEqual(frames[f],frames[f+1],`${edge.from} link stalled at ${f}`);
    assert.deepEqual(frames[0],loopDrawing(edge.from,nodes[index].length));
    assert.deepEqual(frames.at(-1),loopDrawing(edge.to,0));
  }
});

test('release stays in phase with the orbit through the last fractional frame',()=>{
  const link=edges[1];
  // Compare travel, not rotation strings: one full winding is equivalent.
  const translation=part=>part.transform.match(/^translate\(([^)]+)\)/)[1].split(' ').map(Number);
  for(const offset of [-1,-.75,-.5,-.25,-.01,0,.25]) {
    const ink=shotDrawing(link,link.length+offset);
    const expected=loopDrawing('orbit',offset);
    ink.forEach((part,i)=>{
      const [x,y]=translation(part), [u,v]=translation(expected[i]);
      assert.ok(Math.hypot(x-u,y-v)<1e-6,`${part.id} at ${offset}f`);
    });
  }
});

test('idle-to-brow phase passes through the brow/nose crest without pausing and keeps both endpoints',()=>{
  assert.equal(idleToBrowSourceFrame(0),10);
  assert.equal(idleToBrowSourceFrame(1),95);
  const frames=Array.from({length:811},(_,i)=>idleToBrowSourceFrame(i/810));
  const steps=frames.slice(1).map((v,i)=>(v-frames[i])*10);
  assert.ok(steps.every(v=>v>0), 'phase must never pause or reverse');
  assert.ok(Math.min(...steps)>.55, 'phase must keep moving through the release');
  assert.ok(Math.max(...steps)<1.7, 'phase must not turn into a sudden rush');
  assert.ok(idleToBrowSourceFrame(36/81)>55, 'the old 35–50 source-frame plateau is crossed early');
});


test('shake lifts into the first sweep and settles out of the second, without a separate nod',()=>{
  const shake=nodes[3], settle=edges[3];
  const frames=Array.from({length:shake.length+settle.length},(_,f)=>{
    const {shot,local}=locate(shake.start+f);
    const ink=shotDrawing(shot,local);
    if(f<=15) assert.deepEqual(ink,loopDrawing('idle',0));
    const tip=ink.find(part=>part.id==='tip');
    const lift=-Number(tip.transform.match(/translate\(\S+ (\S+?)\)/)[1]);
    return {lift,x:tip.nodes[0].at[0]};
  });
  const centre=frames[0].x;
  const peak=Math.max(...frames.map(p=>p.lift));
  assert.ok(peak>8 && frames.findIndex(p=>p.lift===peak)<27);
  assert.ok(frames[27].x<centre && frames[38].x>centre && frames[shake.length].x<centre);
  for(let f=29;f<=34;f++) {
    assert.ok(frames[f].lift<frames[f-1].lift && frames[f].x>frames[f-1].x,`disconnected fall at ${f}`);
  }
  for(let f=shake.length;f<frames.length;f++) {
    assert.ok(Math.abs(frames[f].lift)<4,`extra nod at ${f}`);
    assert.ok(frames[f].x-centre<(frames[38].x-centre)*.5,`oversized rebound at ${f}`);
  }
  for(let f=0;f<=12;f++) assert.deepEqual(shotDrawing(settle,f),loopDrawing('shake',shake.length+f));
});
