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

test('timing lanes read authored cues and fractional letter positions, not the pose strip',()=>{
  for(const [i,clip] of typeStudy(false).clips.entries()) {
    const lanes=clip.timing;
    for(const {frames,value} of lanes) {
      assert.ok(frames[0]>=0 && frames.at(-1)<=clip.duration);
      assert.ok(frames.every((f,j)=>Number.isFinite(value(f)) && (!j||f>frames[j-1])));
    }
    const spring=lanes.find(t=>t.title==='Rebound');
    assert.equal(spring.frames.length,12);
    assert.equal(spring.value(i?155:157),1);
    assert.equal(lanes.find(t=>t.title==='Retract').frames[0],i?308:282);
    for(const {title,frames,value} of lanes.filter(t=>t.autoEnd||t.title==='i · Dot')) {
      const id=title==='i · Dot'?'dot':title[0];
      for(let f=frames[0]+.25;f<frames.at(-1);f+=3.5) {
        const letter=clip.draw(f).find(p=>p.id===id);
        const position=[...letter.transform.matchAll(/translate\(\S+ ([^)]+)\)/g)].at(-1);
        assert.equal(-value(f),Number(position[1]));
      }
    }
  }
});

test('selecting an ink part exposes its own channels, without fabricating keys for generated curves',()=>{
  for(const clip of typeStudy(false).clips) {
    const {partTiming, timing}=clip;
    assert.deepEqual(new Set(timing.map(t=>t.part)),new Set(Object.keys(partTiming)));
    assert.equal(partTiming.ribbon.tracks.length,9);
    assert.equal(partTiming.dot.tracks.length,2);
    for(const {tracks} of Object.values(partTiming)) {
      for(const t of tracks) {
        if(t.range) assert.deepEqual(t.frames,[]);
        const [a,b]=t.range??[t.frames[0],t.frames.at(-1)];
        assert.ok(a>=0 && b<=clip.duration && a<b && Number.isFinite(t.value((a+b)/2)));
      }
    }
    for(let f=.25;f<clip.duration;f+=1.5) {
      for(const ink of clip.draw(f)) {
        const {tracks}=partTiming[ink.id];
        if(ink.id==='ribbon') {
          assert.equal(tracks.find(t=>t.title==='Width').value(f),ink.stroke);
          continue;
        }
        const scale=Number(ink.transform.match(/scale\(([^)]+)\)$/)[1]);
        assert.equal(tracks.at(-1).value(f),scale);
        if(ink.id==='dot') continue;
        const [,x,y,angle]=ink.transform.match(/translate\((\S+) (\S+)\) rotate\(([^)]+)\)/);
        assert.deepEqual(tracks.slice(0,3).map(t=>t.value(f)),[+x,-y,+angle]);
      }
    }
  }
});

test('all 16 earlier breakdowns have bilingual timing lanes and cover every selectable ink identity',()=>{
  const clips=zh=>[...studies(zh),lineSamples(zh)].flatMap(s=>s.clips);
  const cn=clips(true), en=clips(false);
  assert.equal(cn.length,16);
  cn.forEach(({id,duration,draw,timing,partTiming},index)=>{
    const other=en[index];
    assert.equal(other.id,id);
    assert.deepEqual(Object.keys(partTiming??{}),Object.keys(other.partTiming??{}));
    const groups=clip=>[clip.timing,...Object.values(clip.partTiming??{}).map(p=>p.tracks)];
    const english=groups(other);
    groups(cn[index]).forEach((tracks,i)=>{
      assert.ok(tracks.length && tracks.length<=10,id);
      assert.equal(new Set(tracks.map(t=>t.title)).size,tracks.length);
      assert.deepEqual(tracks.map(t=>t.frames),english[i].map(t=>t.frames));
      tracks.forEach(({title,range,frames,value,computed,part},j)=>{
        assert.notEqual(title,english[i][j].title);
        if(part) assert.ok(partTiming[part]);
        if(computed) assert.deepEqual(frames,[]);
        const [a,b]=range??[frames[0],frames.at(-1)];
        assert.ok(0<=a && a<b && b<=duration,`${id} ${title}`);
        assert.ok(frames.every((f,k)=>f>=a && f<=b && (!k||f>frames[k-1])));
        for(const f of [a,(a+b)*.5,b,...frames]) assert.ok(Number.isFinite(value(f)));
      });
    });
    const ids=new Set();
    for(let f=0;f<=duration;f+=.5) for(const part of draw(f)) ids.add(part.id);
    if(ids.size>1) assert.deepEqual(new Set(Object.keys(partTiming)),ids);
    else assert.equal(partTiming,undefined);
    assert.ok(timing.length);
  });
});

test('expression timing keeps the delayed bank, part filters and continuous spin across a turn',()=>{
  const clip=id=>library[0].clips.find(c=>c.id===id);
  const shake=clip('shake'), [turn,tilt]=shake.timing;
  assert.ok(shake.timing.every(t=>!t.frames.length));
  for(const f of [25,38.25,49,60.5]) assert.ok(Math.abs(tilt.value(f)+.036*turn.value(f-1.5))<1e-10);
  assert.ok(shake.partTiming['eye-left'].tracks.some(t=>t.title==='眨眼'));
  assert.ok(!shake.partTiming.tip.tracks.some(t=>t.title==='眨眼'||t.title==='眉压'));
  const orbit=clip('orbit'), [x,height,spin]=orbit.partTiming.tip.tracks;
  for(const f of [0,4.5,19,43.25,75.99]) {
    const tip=orbit.draw(f).find(part=>part.id==='tip');
    const [,dx,dy]=tip.transform.match(/^translate\((\S+) ([^)]+)\)/);
    assert.deepEqual([x.value(f),height.value(f)],[+dx,-dy]);
  }
  assert.equal(spin.value(76)-spin.value(0),-720);
  const landing=clip('catch').partTiming.tip.tracks.find(t=>t.title==='自转');
  assert.ok(Math.abs(landing.value(.001)-landing.value(0))<.1);
});

test('writing shows local keys, not tangent neighbours, and keeps the two eye exits distinct',()=>{
  const clip=id=>library[1].clips.find(c=>c.id===id);
  const [tail,head,span]=clip('coil').timing;
  assert.deepEqual(tail.frames,[0,10,17,24,30]);
  assert.deepEqual(head.frames,[0,6,15,25,30]);
  assert.ok(span.computed && Math.abs(span.value(0)-span.value(30))<1e-10);
  assert.equal(span.value(15.37),head.value(15.37)-tail.value(15.37));
  const entry=clip('write').partTiming;
  assert.deepEqual(entry['eye-left'].tracks.at(-1).range,[20,24]);
  assert.deepEqual(entry['eye-right'].tracks.at(-1).range,[20,23]);
  assert.equal(entry.main.tracks.at(-1).value(60),tail.value(30));
  const brow=clip('return').timing.find(t=>t.title==='眉压');
  assert.equal(brow.frames[0],25);
  assert.equal(brow.value(40),100);
});

test('line timing converts source keys to working frames without keying generated returns or trims',()=>{
  const [flex,grow,stretch,travel]=lines.clips.map(c=>c.timing);
  assert.equal(flex[0].value(35),1);
  assert.equal(flex[2].frames.at(-1),53.75);
  assert.equal(travel[0].frames[1],39.6);
  assert.equal(travel[0].value(39.6),53);
  assert.equal(grow[0].frames.at(-1),23.75);
  assert.equal(grow[0].value(120),0);
  assert.ok(grow[3].computed);
  assert.notEqual(grow[3].value(50,-100),grow[3].value(50,100));
  assert.deepEqual(stretch.at(-1).range,[160,185]);
  assert.deepEqual(stretch.at(-1).frames,[]);
});
