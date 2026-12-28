import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server=await createServer({logLevel:'silent',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
after(()=>server.close());
const {studies,retime,inspectionFrame}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/studies.ts');
const {lineSamples}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/samples.ts');
const {controls}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/bezier.ts');
const {typeStudy}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/pollinate.ts');
const word=typeStudy(true);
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
  for(const study of [...library,lines,word]) for(const clip of study.clips) {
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


test('the two Pollinate takes enter and exit independently, but resolve to one mark',()=>{
  const [a,b]=word.clips;
  assert.deepEqual(word.clips.map(c=>c.id),typeStudy(false).clips.map(c=>c.id));
  assert.deepEqual([a.duration,b.duration],[352,372]);
  const ids=(clip,f)=>clip.draw(f).map(p=>p.id);
  assert.deepEqual(ids(a,74),['ribbon','P','n','a','t','e']);
  assert.deepEqual(ids(b,74),['ribbon','P','n','a']);
  assert.deepEqual(ids(b,108),ids(a,74));
  assert.deepEqual(a.draw(276),b.draw(276));
  assert.deepEqual(ids(a,330),['ribbon','n','dot']);
  assert.deepEqual(ids(b,360),['t']);
  for(const c of word.clips) {
    assert.deepEqual(c.draw(0),[]);
    assert.deepEqual(c.draw(c.duration),[]);
    assert.equal(c.poses.at(-1).frame,c.duration);
    assert.ok(c.poses.every((p,i)=>!i || p.frame>c.poses[i-1].frame));
  }
});

test('the dot launches from the nib, floats and lands with a second settling motion',()=>{
  for(const [i,clip] of word.clips.entries()) {
    const dot=f=>clip.draw((i?202:194)+f).find(p=>p.id==='dot');
    const y=f=>Number(dot(f).transform.match(/translate\(147\.8 ([^)]*)\)/)[1]);
    assert.equal(dot(-2),undefined);
    assert.ok(y(0)>y(6) && y(6)>y(14));
    assert.equal(y(14),y(22));
    assert.ok(y(46)>y(70) && y(58)<y(70));
  }
});

test('the ribbon stays a single stroke across the pull and catch; rebound tuning is local',()=>{
  for(const [i,clip] of word.clips.entries()) {
    const d=f=>clip.draw(f)[0].d;
    const points=f=>d(f).match(/-?[\d.]+(?:e[+-]?\d+)?/g).map(Number);
    const pull=i?108:110, release=i?134:136;
    for(let f=4;f<=320;f++) assert.equal(d(f).match(/M/g).length,1);
    for(const f of [pull,release,release+52]) {
      const a=points(f-.0001),b=points(f+.0001);
      assert.equal(a.length,b.length);
      assert.ok(a.every((v,j)=>Math.abs(v-b[j])<.01));
    }
    const flat=points(release).filter((_,i)=>i%2);
    assert.equal(Math.max(...flat),Math.min(...flat));
    const {draw}=clip.variation;
    for(const amount of [-100,100]) {
      assert.notEqual(draw(release+20,amount)[0].d,d(release+20));
      assert.deepEqual(draw(release+20,amount).slice(1),clip.draw(release+20).slice(1));
      for(const f of [20,release,210,300]) assert.deepEqual(draw(f,amount),clip.draw(f));
    }
  }
});
