import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server=await createServer({logLevel:'silent',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
after(()=>server.close());
const {studies,retime,inspectionFrame}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/studies.ts');
const {lineSamples}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/samples.ts');
const {controls}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/bezier.ts');
const lines=lineSamples(true);

const library=studies(true);

test('each study has one bilingual breakdown per loop or link with inspectable endpoints',()=>{
  const english=studies(false);
  assert.deepEqual(library.map(s=>s.id),['expression','writing']);
  library.forEach((s,i)=>{
    assert.deepEqual(s.clips.map(c=>c.id),english[i].clips.map(c=>c.id));
    assert.equal(new Set(s.clips.map(c=>c.id)).size,s.shots.length);
    for(const shot of s.shots) {
      const clip=s.clips.find(c=>c.shot===shot);
      assert.equal(clip.duration,shot.to?shot.length:s.periods[shot.from]);
      assert.equal(clip.poses[0].frame,0);
      assert.equal(clip.poses.at(-1).frame,clip.duration);
      let prev=-1;
      for(const {frame,title} of clip.poses) {
        assert.ok(title && frame>prev);
        prev=frame;
        const art=s.shotDrawing(shot,frame);
        assert.ok(art.length>0);
        for(const p of art) assert.doesNotMatch(p.d+p.transform,/NaN|Infinity/);
      }
      const target=s.shots.find(node=>!node.to && node.from===(shot.to??shot.from));
      assert.deepEqual(s.shotDrawing(shot,clip.duration),s.shotDrawing(target,0));
    }
  });
});

test('short inspections show both endpoints, but full node loops never pause; bias preserves velocity',()=>{
  assert.equal(inspectionFrame(5,5,0,false,1),5);
  assert.equal(inspectionFrame(6,5,0,false,1),5);
  assert.equal(inspectionFrame(35,5,0,false,1),0);
  assert.equal(inspectionFrame(37,5,0,false,1),1);
  assert.equal(inspectionFrame(31,30,0,true,1),1);
  for(const bias of [-100,0,100]) {
    const frames=Array.from({length:601},(_,i)=>retime(i/10,60,bias));
    assert.equal(frames[0],0);
    assert.equal(frames.at(-1),60);
    assert.ok(frames.every((x,i)=>!i||x>frames[i-1]));
    assert.ok(Math.abs(frames[1]-.1)<.001 && Math.abs(frames.at(-2)-59.9)<.001);
  }
});

test('the first-loop width audition affects only the opening, never the approved sequence',()=>{
  const s=library[1], clip=s.clips.find(c=>c.id==='write');
  const {draw}=clip.variation;
  const original=s.shotDrawing(clip.shot,30);
  for(const amount of [-100,100]) {
    assert.notDeepEqual(draw(30,amount),original);
    for(const f of [0,15,50,60]) assert.deepEqual(draw(f,amount),s.shotDrawing(clip.shot,f));
  }
  assert.deepEqual(draw(30,0),original);
  assert.deepEqual(s.shotDrawing(clip.shot,30),original);
});

test('the reference strip cuts on the source edits; added returns and the original loop stay outside',()=>{
  assert.equal(lines.duration,320);
  for(const [frame,id,local] of [[0,'flexible',0],[74.5,'flexible',74.5],[75,'organic',0],
    [159,'organic',84],[160,'stretchy',0],[319,'stretchy',159],[320,'flexible',0],[480,'stretchy',0]]) {
    const hit=lines.locate(frame);
    assert.equal(hit.clip.id,id);
    assert.equal(hit.local,local);
  }
  assert.equal(lines.clips.length,4);
  assert.deepEqual(lines.clips.map(c=>c.id),lineSamples(false).clips.map(c=>c.id));
  for(const clip of lines.clips) {
    assert.equal(clip.group,clip.id==='travelling'?'original':'reference');
    const {draw}=clip.variation;
    assert.deepEqual(draw(clip.cover,0),clip.draw(clip.cover));
    for(const amount of [-100,0,100]) {
      if(amount) assert.ok(clip.poses.some(p=>draw(p.frame,amount)[0]?.d!==clip.draw(p.frame)[0]?.d));
      assert.deepEqual(draw(0,amount),draw(clip.duration,amount));
    }
  }
});

test('inspect quadratic handles, cubic handles, lines, subpaths, and exponents without resampling',()=>{
  assert.deepEqual(controls('M0 0 L1 3 Q4 5 6 7 C8 9 10 11 12 13 Z M-1.2e-7,4'),{
    anchors:'M0,0h0M1,3h0M6,7h0M12,13h0M-1.2e-7,4h0',
    arms:'M1,3L4,5M6,7L4,5M6,7L8,9M12,13L10,11',
    handles:'M4,5h0M4,5h0M8,9h0M10,11h0',
  });
});

test('all live studies expose the real post-trim anchors, including fractional times and extreme variations',()=>{
  for(const study of [...library,lines]) for(const clip of study.clips) {
    for(let f=0;f<=clip.duration;f+=.5) {
      for(const amount of clip.variation?[-100,0,100]:[0]) {
        const parts=clip.variation?.draw(f,amount)??clip.draw(f);
        for(const p of parts) {
          const {anchors,arms,handles}=controls(p.d);
          assert.doesNotMatch(p.d+p.transform+arms+anchors+handles,/undefined|NaN|Infinity/);
          assert.equal(anchors.match(/M/g)?.length,p.d.match(/[MLQC]/g)?.length);
        }
      }
    }
  }
});
