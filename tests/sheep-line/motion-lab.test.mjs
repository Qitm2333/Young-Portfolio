import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server=await createServer({logLevel:'silent',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
after(()=>server.close());
const {studies,retime,inspectionFrame}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/studies.ts');
const {lineSamples}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/samples.ts');
const {controls}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/bezier.ts');
const {typeStudy}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/pollinate.ts');
const {duetStudy}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/duet.ts');
const {duetPose}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/duetMotion.ts');
const {typeCues,letterX}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/duetArt.ts');
const {gazeStudy}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/gaze.ts');
const {posterStudy,posterPeriod,posterHold,leafLead,posterStill,reelStart,reelFrame,reelPeriod,sheetPeriod,sheetFrame}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/pollinatePosters.ts');
const {explorations,locateGesture}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/explorations.ts');
const posters=posterStudy(true);
const gaze=gazeStudy(true);
const duet=duetStudy(true);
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
  for(const study of [...library,lines,word,duet,gaze,posters]) for(const clip of study.clips) {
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

test('duet close-ups share the full take, including fractional samples and the loop seam',()=>{
  const [full,...cuts]=duet.clips;
  assert.equal(full.duration,536);
  assert.deepEqual(full.draw(0),full.draw(full.duration));
  assert.deepEqual(cuts.map(c=>c.duration),[80,92,44,80,48,116]);
  const local=ink=>ink.map(({id,d,transform})=>[id,d,transform.split(') ').slice(3)]);
  cuts.forEach((clip,i)=>{
    const start=[0,20,43,54,74,105][i]*4;
    for(const f of [0,1.375,clip.duration/2,clip.duration-.125,clip.duration]) {
      assert.deepEqual(local(clip.draw(f)),local(full.draw(start+f)));
    }
  });
  assert.notDeepEqual(full.draw(135.37),full.draw(135));
  const english=duetStudy(false);
  duet.clips.forEach((clip,i)=>{
    assert.equal(clip.id,english.clips[i].id);
    assert.deepEqual(clip.timing.map(t=>t.frames),english.clips[i].timing.map(t=>t.frames));
    for(const list of [clip.timing,...Object.values(clip.partTiming).map(p=>p.tracks)]) {
      assert.equal(new Set(list.map(t=>t.title)).size,list.length);
      for(const {part,range:[a,b],frames,value,computed} of list) {
        if(part) assert.ok(clip.partTiming[part]);
        assert.ok(0<=a && a<b && b<=clip.duration);
        assert.ok(frames.every((f,j)=>f>=a&&f<=b&&(!j||frames[j-1]<f)));
        if(computed) assert.deepEqual(frames,[]);
        for(const f of [a,(a+b)/2,b,...frames]) assert.ok(Number.isFinite(value(f)));
      }
    }
    for(let f=0;f<=clip.duration;f++) {
      const ink=clip.draw(f);
      assert.ok(ink.some(p=>['core','left','right'].includes(p.id)));
      for(const {id} of ink) assert.ok(clip.partTiming[id]);
    }
  });
});

test('duet keeps opposite curls, two different blinks, staggered flight and a one-sided wink',()=>{
  const left=t=>duetPose(t)[0],right=t=>duetPose(t)[1];
  assert.ok(left(10).bend>10 && right(10).bend===-left(10).bend);
  assert.ok(left(18).w<left(18).h);
  assert.ok(left(31).h<left(24).h && left(31).w>left(24).w);
  assert.ok(left(27).x<left(36).x && left(36).h>90);
  assert.ok(right(47).y<right(49).y && left(47).y>left(49).y);
  assert.ok(right(52).y<right(51.75).y && left(52).y>left(51.75).y);
  assert.deepEqual(left(54),right(54));
  assert.ok(left(60).w<left(60).h && left(61).w>3*left(61).h);
  assert.ok(left(78).y>right(78).y+70);
  assert.deepEqual(duetPose(86),duetPose(105));
  assert.deepEqual(left(105),left(108));
  assert.ok(right(108).h<5 && right(108).bend<0 && left(119).bend<0);
  assert.deepEqual(left(122),right(122));
  for(const t of [10,31,44.75,61,68,79.5,108.25,119]) {
    const [a,b]=duetPose(t);
    for(const amount of [-100,100]) duetPose(t,amount).forEach((dot,i)=>{
      const source=i?b:a;
      assert.deepEqual([dot.x,dot.y],[source.x,source.y]);
      assert.ok(Math.abs(dot.w*dot.h-source.w*source.h)<1e-8);
      if(amount===-100) assert.ok(dot.w===dot.h && !dot.bend && !dot.taper);
    });
  }
});

test('duet lettering catches the merged dot before i and d absorb separate landings',()=>{
  const [full]=duet.clips;
  const ids=t=>full.draw(t*4).map(p=>p.id).join(' ');
  assert.deepEqual([58,59,61,63,64,75,107,108,122].map(ids),['core','k core','k i core','k i d core',
    'k i d z core','k i d z left right','k i d z left right','left right','core']);
  assert.ok(typeCues.stem(68.7)>typeCues.stem(66)+40);
  assert.ok(typeCues.pressI(78)>0 && !typeCues.pressD(78));
  assert.ok(typeCues.pressI(82)<typeCues.pressD(82));
  assert.deepEqual(full.partTiming.left.also,['core']);
  assert.deepEqual(full.partTiming.core.also,['left','right']);
  assert.deepEqual(full.variation.draw(320,-100).slice(0,4),full.draw(320).slice(0,4));
});

const {direct,progress,stage}=await server.ssrLoadModule('/projects/sheep-line/motion-lab/duetDesign.ts');
test('duet B has independent path clocks, crest height and camera, without moving contacts',()=>{
  const rig=direct({camera:true,leap:0}),still=direct({camera:false,leap:0});
  const high=direct({camera:true,leap:100}),low=direct({camera:true,leap:-100});
  assert.equal(progress.right(47),1);
  assert.equal(progress.left(48.8),1);
  assert.ok(progress.left(47)<1 && progress.right(48.8)>1);
  for(const [t,i] of [[47,1],[48.8,0],[64.6,0]]) {
    const at=rig.pose(t)[i];
    assert.ok(rig.pose(t-.01)[i].x!==rig.pose(t+.01)[i].x);
    assert.ok(high.pose(t)[i].y<at.y && low.pose(t)[i].y>at.y);
    assert.equal(high.pose(t)[i].x,at.x);
    assert.deepEqual(still.pose(t),rig.pose(t));
    assert.deepEqual(still.lens(t),{x:0,y:0,zoom:1});
    if(t<49) assert.deepEqual(still.lens(t),rig.lens(t));
    else assert.notDeepEqual(still.lens(t),rig.lens(t));
    assert.deepEqual(high.lens(t),rig.lens(t));
  }
  for(const t of [0,43,54,59.85,68.8,74,78,80,122,134]) assert.deepEqual(high.pose(t),low.pose(t));
  for(const t of [20,43,54,74,86,113,122,134]) {
    const before=rig.pose(t-.00001),after=rig.pose(t);
    for(const i of [0,1]) assert.ok(Math.hypot(before[i].x-after[i].x,before[i].y-after[i].y)<.01,`seam ${t}`);
  }
});

test('duet B preserves both gaze accents until the last dip and shows the independent axes',()=>{
  const rig=direct({camera:true,leap:0});
  const gaze=duetStudy(false,{camera:true,leap:0}).clips.find(c=>c.id==='gaze');
  const [x,y]=gaze.timing;
  assert.deepEqual([x.title,y.title],['Aim X','Aim Y']);
  for(let f=80;f<=172;f+=.25) {
    const pair=rig.pose(f/4),[left,right]=pair;
    if(f<=163.4) assert.deepEqual(pair,duetPose(f/4));
    assert.ok(Math.abs(x.value(f-80)-(left.x+right.x)/2)<1e-8);
    assert.ok(Math.abs(y.value(f-80)+(left.y+right.y)/2)<1e-8);
  }
  const dip=40.85,dt=.0001;
  for(const i of [0,1]) {
    const a=rig.pose(dip-dt)[i],b=rig.pose(dip)[i],c=rig.pose(dip+dt)[i];
    for(const axis of ['x','y']) assert.ok(Math.abs((c[axis]-2*b[axis]+a[axis])/dt)<.05);
  }
});

test('duet B carries both eye velocities through lift-off and waits to pan until the crossing',()=>{
  for(const leap of [-100,0,100]) {
    const rig=direct({camera:true,leap});
    for(const i of [0,1]) {
      const dt=.0001, a=rig.pose(43-dt)[i],b=rig.pose(43)[i],c=rig.pose(43+dt)[i];
      for(const axis of ['x','y']) {
        const incoming=(b[axis]-a[axis])/dt,outgoing=(c[axis]-b[axis])/dt;
        assert.ok(Math.abs(outgoing-incoming)<.05,`eye ${i} ${axis} at 172f`);
      }
      // At lift the axes exchange roles, not the visible silhouette.
      assert.ok(Math.abs(a.w-b.h)+Math.abs(a.h-b.w)<.01);
      assert.ok(Math.abs(a.angle+90-b.angle)<.01);
      const stretched=rig.pose(178/4)[i];
      assert.ok(stretched.w>2.5*stretched.h && Math.abs(stretched.bend)<2);
    }
    for(let f=0;f<=536;f++) {
      const {x,y,zoom}=rig.lens(f/4);
      assert.equal(y,0);assert.equal(zoom,1);
      if(f<=196) assert.equal(x,0);
      if(f>=296) assert.equal(x,stage);
    }
  }
  const {clips}=duetStudy(false,{camera:true,leap:0});
  const pans=clips.flatMap(c=>c.timing.filter(t=>t.title==='Camera X').map(t=>[c.id,t.range]));
  assert.deepEqual(pans,[['full',[196,296]],['flight',[24,44]],['vault',[0,80]]]);
});

test('duet B follows a forward bounce past a stationary word and loops in camera space',()=>{
  const rig=direct({camera:true,leap:0});
  const [full]=duetStudy(true,{camera:true,leap:0}).clips;
  const [overview]=duetStudy(true,{camera:false,leap:0}).clips;
  const projected=(x,t)=>360+(x-360-rig.lens(t).x)*rig.lens(t).zoom;
  const screen=t=>projected(rig.pose(t)[0].x,t);
  for(let t=43;t<74;t+=.125) {
    const next=rig.pose(t+.125);
    rig.pose(t).forEach(({x},i)=>assert.ok(next[i].x>x,`forward motion at ${t}`));
    if(t>=49) assert.ok(rig.lens(t+.125).x>rig.lens(t).x);
  }
  assert.ok(rig.pose(74)[0].x-rig.pose(54)[0].x>720);
  assert.ok(screen(64.6)<screen(60)-100); // The lens overtakes, not a backwards jump.
  assert.ok(projected(letterX('k'),58)>720 && projected(letterX('k'),60)<720);
  for(const id of ['k','i','d','z']) {
    const mark=t=>overview.draw(t*4).find(p=>p.id===id);
    assert.equal(mark(54).transform,mark(86).transform);
    const x=full.partTiming[id].tracks[0];
    assert.deepEqual(x.frames,[]);
    assert.equal(x.value(60*4),letterX(id));
  }
  assert.ok(Math.abs(rig.pose(68.8)[0].x-letterX('k')-22)<6);
  assert.equal(rig.lens(134).x-rig.lens(0).x,stage);
  assert.equal(rig.pose(134)[0].x-rig.pose(0)[0].x,stage);
  assert.equal(screen(134),screen(0));
  assert.equal(rig.pose(134)[0].y-rig.lens(134).y,rig.pose(0)[0].y-rig.lens(0).y);
  assert.equal(rig.lens(134).zoom,rig.lens(0).zoom);
  assert.deepEqual(full.draw(536).map(p=>[p.id,p.d]),full.draw(0).map(p=>[p.id,p.d]));
});

test('duet A/B share inspection frames; B shows only real progress keys and unwrapped angles',()=>{
  const b=duetStudy(true,{camera:true,leap:0});
  assert.equal(b.version,'b');
  assert.deepEqual(b.clips.map(c=>[c.id,c.duration,c.poses]),duet.clips.map(c=>[c.id,c.duration,c.poses]));
  const [full,,,flight,vault]=b.clips;
  assert.notDeepEqual(full.draw(190.375),duet.clips[0].draw(190.375));
  assert.deepEqual(flight.timing[0].frames,[0,8,23.2,32,38.8,44]);
  assert.deepEqual(full.timing[0].frames,flight.timing[0].frames.map(f=>f+172));
  for(const [clip,part] of [[flight,'left'],[flight,'right'],[vault,'core']]) {
    const turn=clip.partTiming[part].tracks.find(t=>t.title==='转角');
    assert.ok(Math.abs(turn.value(clip.duration)-turn.value(clip.duration-.001))<.1);
  }
  for(const clip of b.clips) {
    for(const rows of [clip.timing,...Object.values(clip.partTiming).map(p=>p.tracks)]) {
      assert.ok(rows.length<=10);
      assert.equal(new Set(rows.map(t=>t.title)).size,rows.length);
      for(const track of rows) {
        const [a,z]=track.range;
        assert.ok(a>=0 && z<=clip.duration && z>a);
        assert.ok(track.frames.every(f=>f>=a && f<=z));
        for(const f of [a,(a+z)/2,z]) assert.ok(Number.isFinite(track.value(f)));
      }
    }
    for(let f=0;f<=clip.duration;f+=.5) {
      const parts=clip.draw(f);
      assert.ok(parts.length);
      for(const p of parts) {
        assert.ok(clip.partTiming[p.id]);
        assert.doesNotMatch(p.d+p.transform,/NaN|undefined|Infinity/);
      }
    }
  }
});

test('paired gaze shares a nine-second clock with continuous turns, distinct blink cues and a clean seam',()=>{
  assert.deepEqual(gazeStudy(false).clips.map(c=>c.id),['blue','yellow']);
  for(const clip of gaze.clips) {
    assert.equal(clip.duration,540);
    assert.equal(clip.poses.at(-1).frame,540);
    for(const track of clip.timing) {
      assert.ok(track.frames.every((f,i)=>!i||f>track.frames[i-1]));
      for(let f=0;f<=540;f+=.5) assert.ok(Number.isFinite(track.value(f)));
    }
    for(const amount of [-100,0,100]) {
      const draw=f=>clip.variation.draw(f,amount);
      assert.deepEqual(draw(0),draw(540));
      assert.deepEqual(draw(539.9),draw(.1));
      for(let f=0;f<540;f+=.5) {
        const ink=draw(f);
        assert.ok(ink.every(p=>clip.partTiming[p.id]?.tracks.length));
        const [,bridge,tip]=ink;
        assert.ok(tip.transform.includes(`translate(${bridge.nodes.at(-1).at.join(' ')})`));
      }
    }
    const t=clip.id==='blue'?135:17;
    assert.notDeepEqual(clip.draw(t+.37),clip.draw(t+.38));
  }
});

test('brow recoil leaves eye paths alone; yellow gaze changes without moving the nose',()=>{
  const [blue,yellow]=gaze.clips;
  const changes=(clip,f)=>clip.variation.draw(f,100).filter((p,i)=>{
    const base=clip.draw(f)[i];return p.d!==base.d||p.transform!==base.transform;
  }).map(p=>p.id);
  assert.deepEqual(changes(blue,60),['brow','main']);
  assert.deepEqual(changes(yellow,120),['eye-left','eye-right']);
  assert.deepEqual(blue.draw(100),blue.draw(280));
  assert.deepEqual(yellow.draw(130),yellow.draw(320));
  assert.notDeepEqual(yellow.draw(130),yellow.draw(185));
});


test('Pollinate posters use distinct designs but meet at the same o, including 12 → 01',()=>{
  const {clips}=posters;
  assert.equal(clips.length,12);
  assert.deepEqual(clips.map(c=>c.id),posterStudy(false).clips.map(c=>c.id));
  assert.equal(new Set(clips.map(c=>c.draw(posterStill())[0].d)).size,12);
  for(const [i,c] of clips.entries()) {
    assert.equal(c.duration,251);
    const period=c.duration-leafLead;
    assert.equal(period,posterPeriod);
    assert.ok(c.poses.every((p,j)=>!j||p.frame>c.poses[j-1].frame));
    assert.equal(c.poses.find(p=>p.title==='成形').frame,posterStill());
    assert.deepEqual(reelFrame(reelStart(i)),{index:i,frame:0});
    assert.deepEqual(reelFrame(reelStart(i+1)-.25),{index:i,frame:c.duration-.25});
    assert.deepEqual(c.draw(c.duration),clips[(i+1)%clips.length].draw(0));
    assert.deepEqual(c.draw(0),clips[0].draw(0));
    const art=c.draw(posterStill());
    assert.deepEqual(Object.keys(c.partTiming).sort(),['P','a','dot','e','n','ribbon','t']);
    assert.deepEqual(c.variation.draw(posterStill(),100),art);
    const pull=64.25+leafLead;
    assert.notEqual(c.variation.draw(pull,100)[0].d,c.draw(pull)[0].d);
    for(const f of [0,1,sheetPeriod-1,sheetPeriod]) assert.equal(sheetFrame(f,i),posterStill());
    for(let f=0;f<sheetPeriod;f++) {
      const step=(sheetFrame(f+1,i)-sheetFrame(f,i)+period)%period;
      assert.ok(step===0||step===1);
    }
    const details=Object.values(c.partTiming).flatMap(part=>part.tracks);
    assert.equal(new Set(c.partTiming.ribbon.tracks.map(t=>t.title)).size,c.partTiming.ribbon.tracks.length);
    for(const track of [...c.timing,...details]) {
      assert.ok(track.frames.every((f,j)=>!j||f>track.frames[j-1]));
      for(const {frame} of c.poses) assert.ok(Number.isFinite(track.value(frame)));
    }
  }
});

const nib=ink=>ink[0].d.trim().split(/[ ,]+/).slice(-2).map(Number);
const dotCenter=ink=>ink.find(p=>p.id==='dot').transform.split('translate(').at(-1).split(')')[0].split(' ').map(Number);
test('each route moves type on both passes and keeps the dot between release and catch',()=>{
  for(const c of posters.clips) {
    const letters=c.draw(0).slice(1);
    const release=c.poses.find(p=>p.title==='离笔').frame;
    const caught=c.poses.find(p=>p.title==='接点').frame;
    const loopIn=c.poses.find(p=>p.title==='入圈').frame;
    const lifted=new Set(),hooked=new Set();
    let prev;
    for(let i=0;i<=c.duration*4;i++) {
      const f=i/4,ink=c.draw(f),path=ink[0].d;
      assert.equal(path.match(/M/g).length,1);
      if(f>=leafLead+28 && f<=loopIn-1) assert.deepEqual(ink[1],letters[0]);
      for(let j=2;j<=5;j++) if(ink[j].transform!==letters[j-1].transform) {
        assert.ok(f<posterStill() || f>caught);
        (f<posterStill()?lifted:hooked).add(ink[j].id);
      }
      assert.equal(ink.some(p=>p.id==='dot'),f>=release && f<=caught);
      const [x,y]=nib(ink);
      if(f===posterStill()) {
        const [dx,dy]=dotCenter(ink);
        assert.ok(Math.hypot(x-dx,y-dy)>15);
      }
      if(prev) assert.ok(Math.hypot(x-prev[0],y-prev[1])<8,`${c.id} jumped at ${f}`);
      prev=[x,y];
    }
    assert.equal(lifted.size,4);
    assert.ok(hooked.size>=2);
  }
});

test('the dot inherits moving tip velocity on both handoffs and stays put after landing',()=>{
  for(const c of posters.clips) for(const amount of [-100,0,100]) {
    const draw=f=>c.variation.draw(f,amount);
    const release=c.poses.find(p=>p.title==='离笔').frame;
    const caught=c.poses.find(p=>p.title==='接点').frame;
    for(const [f,delta] of [[release,.01],[caught,-.01]]) {
      const p=dotCenter(draw(f)),next=dotCenter(draw(f+delta)),before=nib(draw(f-delta));
      assert.deepEqual(p,nib(draw(f)));
      assert.ok(Math.hypot(...next.map((x,i)=>(x-p[i])/delta))>2);
      for(let i=0;i<2;i++) assert.ok(Math.abs((next[i]+before[i]-2*p[i])/delta)<.25,`${c.id} at ${f}f`);
    }
    const land=c.poses.find(p=>p.title==='落点').frame;
    const fall=c.poses.find(p=>p.title==='回落').frame;
    for(let f=land;f<=fall;f++) assert.deepEqual(dotCenter(draw(f)),dotCenter(draw(posterStill())));
  }
});

test('all posters share the lead-in and delayed o / P handoff, even on the next lap',()=>{
  const [leaf]=posters.clips;
  assert.equal(leafLead,18);
  for(const [index,c] of posters.clips.entries()) {
    assert.deepEqual(c.poses.slice(0,3).map(p=>p.frame),[0,18,22]);
    assert.equal(c.poses.at(-1).frame,c.duration);
    for(let f=0;f<=leafLead;f+=.25) {
      assert.deepEqual(c.draw(f),c.draw(0));
      assert.deepEqual(reelFrame(reelPeriod+reelStart(index)+f),{index,frame:f});
      for(const row of c.timing) assert.equal(row.value(f),row.value(0));
    }
    assert.notDeepEqual(c.draw(leafLead+.25),c.draw(0));
    assert.deepEqual(c.partTiming.dot.tracks[0].range,[leafLead+79,leafLead+160]);
    for(let f=c.poses.find(p=>p.title==='入圈').frame;f<=c.duration;f+=.25) {
      assert.deepEqual(c.draw(f),leaf.draw(f));
    }
  }
});

test('the two passes of orbit, three coils of spring and answering pairs of echo are distinct',()=>{
  const [orbit,spring,echo]=[5,8,9].map(i=>posters.clips[i]);
  const height=(c,id,f)=>c.partTiming[id].tracks[1].value(f+leafLead);
  assert.ok(height(orbit,'n',49)>25 && height(orbit,'n',68)===0 && height(orbit,'n',83)>40);
  assert.ok(height(spring,'n',31)>20 && height(spring,'a',58)>30 && height(spring,'t',81)>50);
  assert.ok(height(echo,'n',47)>50 && height(echo,'e',47)===0);
  assert.ok(height(echo,'n',78)===0 && height(echo,'e',78)>35);
});

test('double leaf winds the o before extending, with a delayed reaction from P',()=>{
  const [leaf]=posters.clips;
  const [pen,wind,uncoil]=leaf.partTiming.ribbon.tracks;
  const draw=f=>leaf.draw(leafLead+f);
  const [,height,roll]=leaf.partTiming.P.tracks;
  const eye=f=>draw(f)[0].d.split(' C').slice(0,4).join(' C');
  const root=f=>nib([{d:eye(f)}]);
  assert.equal(wind.value(leafLead+4),1);
  assert.equal(pen.value(leafLead+4),0);
  assert.deepEqual(nib(draw(4)),root(4));
  assert.equal(uncoil.value(leafLead+11),1);
  assert.ok(root(4)[0]<root(0)[0] && root(11)[0]>root(0)[0]);
  assert.ok(height.value(leafLead+6)>height.value(leafLead+4) && roll.value(leafLead+6)<0 && roll.value(leafLead+15)>0);
  assert.equal(eye(23),eye(0));
  for(let f=0;f<=28;f+=.25) assert.deepEqual(draw(f).slice(2),leaf.draw(0).slice(2));
  const speed=f=>Math.hypot(...nib(draw(f+.25)).map((p,i)=>p-nib(draw(f-.25))[i]));
  const sweep=[4,5,6,7,7.5,8,9,10,12,15,18].map(speed);
  for(let i=1;i<sweep.length;i++) assert.ok(i<=4?sweep[i]>sweep[i-1]:sweep[i]<sweep[i-1]);
});

test('double leaf peaks at the low bend, then recoils before the dot settles',()=>{
  const leaf=posters.clips[0];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const stride=f=>distance(nib(leaf.draw(f-1)),nib(leaf.draw(f+1)));
  assert.ok(stride(leafLead+7)>4*stride(leafLead+18));
  // The fastest part of this sweep is the lower-left bend, not the release.
  const peak=Array.from({length:33},(_,i)=>leafLead+48+i).reduce((a,b)=>stride(a)>stride(b)?a:b);
  assert.ok(distance(nib(leaf.draw(peak)),[30,274])<12,`peak at ${peak}f`);
  const cue=title=>leaf.poses.find(p=>p.title===title).frame;
  const release=cue('离笔');
  assert.equal(release-peak,6);
  const beats=[46,55,65,70,73,76,78,79].map(f=>stride(leafLead+f));
  for(let i=1;i<beats.length;i++) assert.ok(i<=4?beats[i]>beats[i-1]:beats[i]<beats[i-1]);
  const lower=leaf.partTiming.ribbon.tracks.find(t=>t.title==='下叶牵引');
  const upper=leaf.partTiming.ribbon.tracks.find(t=>t.title==='上叶跟随');
  for(let f=leafLead+48;f<=leafLead+89;f+=.5) assert.equal(lower.value(f),upper.value(f+4));
  const apex=cue('点跃'),impact=cue('回弹'),land=cue('落点');
  const y=f=>dotCenter(leaf.draw(f))[1],rest=y(posterStill());
  assert.deepEqual([impact-apex,land-impact],[10,9]);
  // One soft descent, not a second kick just before the turnaround.
  for(let f=apex;f<impact;f++) assert.ok(y(f+1)-y(f)<3);
  const separated=leaf.draw(release+2);
  assert.ok(distance(dotCenter(separated),nib(separated))>8);
  // The dot keeps climbing while the tip curls up and left, then recovers once.
  const track=leaf.partTiming.ribbon.tracks.find(t=>t.title==='笔尖回弹');
  const [start,,curl,high,end]=track.frames;
  assert.deepEqual([curl-start,high-curl,end-high],[7,8,9]);
  assert.equal(curl,cue('内扣'));
  assert.ok(curl<apex && apex<high);
  const [x0,y0]=nib(leaf.draw(posterStill()));
  const [x,yTip]=nib(leaf.draw(curl)),[x1,y1]=nib(leaf.draw(high));
  assert.ok(x<x0-20 && yTip<y0-15 && x1>x0 && y1>y0);
  assert.deepEqual(nib(leaf.draw(end)),[x0,y0]);
  const hook=leaf.draw(curl)[0].d.split(' C').at(-1).split(' ').map(Number);
  assert.ok(hook[2]>x && hook[3]>yTip);
  for(let f=release;f<curl-1;f+=.25) assert.ok(nib(leaf.draw(f+.25))[1]<nib(leaf.draw(f))[1]);
  assert.ok(rest-y(apex)>10 && y(impact)>rest+2 && y(impact)-rest<(rest-y(apex))/2);
  for(const [from,to,sign] of [[release,apex,-1],[apex,impact,1],[impact,land,-1]]) {
    for(let f=from;f<to;f+=.25) assert.ok(sign*(y(f+.25)-y(f))>0,`dot reversal at ${f}f`);
  }
  assert.equal(y(land),rest);
  for(const f of [release,cue('接点')]) assert.equal(leaf.partTiming.dot.tracks.at(-1).value(f),0);
  // Across the shrinking lower leaf, compare velocity on adjacent subframes.
  for(let f=leafLead+182;f<leafLead+187;f+=.125) {
    const a=nib(leaf.draw(f-.125)),b=nib(leaf.draw(f)),c=nib(leaf.draw(f+.125));
    assert.ok(Math.hypot(...a.map((x,i)=>x+c[i]-2*b[i]))<.2,`return kink at ${f}f`);
  }
});

test('the returning tip builds speed from the lift through both folded leaves',()=>{
  const [leaf]=posters.clips;
  const cue=title=>leaf.poses.find(p=>p.title===title).frame;
  const lift=cue('提弧'),fold=cue('收叶'),inside=cue('入圈');
  // Use short strides so a reversal at a leaf tip doesn't cancel the distance.
  const speed=f=>{
    const [x,y]=nib(leaf.draw(f-.125)),[u,v]=nib(leaf.draw(f+.125));
    return Math.hypot(x-u,y-v)*4;
  };
  assert.equal(inside-fold,12);
  assert.ok(speed(lift)<speed(fold-3) && speed(fold-3)<speed(inside-3));
  for(let f=fold-2;f<=inside-2;f+=.25) assert.ok(speed(f)>speed(lift),`braked at ${f}f`);
});

test('retraction compresses o once and passes its motion to P before the hold',()=>{
  const [leaf]=posters.clips;
  const end=leaf.duration,tuck=leaf.poses.find(p=>p.title==='收紧').frame;
  const [x,y]=nib(leaf.draw(0)),at=f=>nib(leaf.draw(f));
  assert.ok(at(tuck)[0]<x-5 && at(tuck)[1]<y-4);
  const inside=leaf.poses.find(p=>p.title==='入圈').frame;
  assert.equal(leaf.draw(inside)[0].d.split(' C').length,4);
  for(let f=inside;f<tuck;f+=.25) {
    assert.ok(at(f+.25)[0]<at(f)[0] && at(f+.25)[1]<at(f)[1]);
  }
  const handoff=leaf.poses.find(p=>p.title==='P 接力').frame;
  const settle=leaf.partTiming.ribbon.tracks.find(t=>t.title==='收笔余势').frames.at(-1);
  const [,height,roll]=leaf.partTiming.P.tracks;
  assert.deepEqual([tuck-inside,settle-tuck,handoff-tuck,end-handoff],[7,21,5,20]);
  assert.ok(height.value(handoff-2)>height.value(handoff) && roll.value(handoff-2)>roll.value(handoff));
  assert.ok(height.value(handoff)>height.value(tuck) && roll.value(handoff)<roll.value(tuck));
  assert.ok(roll.value(settle)<0);
  for(let f=handoff;f<end;f+=.25) assert.ok(roll.value(f+.25)>roll.value(f));
  for(let f=tuck;f<settle;f+=.25) {
    assert.ok(at(f+.25)[0]>at(f)[0] && at(f+.25)[1]>at(f)[1]);
  }
  assert.deepEqual(leaf.draw(settle)[0],leaf.draw(0)[0]);
  assert.deepEqual(leaf.draw(end),leaf.draw(0));
});

test('the scoop lifts n then a, nudges t and e, and catches a then n on return',()=>{
  const [leaf]=posters.clips;
  const letters=f=>leaf.draw(leafLead+f).slice(1,6),rest=letters(0);
  const moved=f=>letters(f).filter((p,i)=>p.transform!==rest[i].transform).map(p=>p.id);
  for(const f of [0,73,74,113,posterHold,160,180,leaf.duration-leafLead]) assert.deepEqual(letters(f),rest);
  assert.deepEqual(moved(75),['n']);
  assert.deepEqual(moved(76),['n','a']);
  assert.deepEqual(moved(78),['n','a','t']);
  assert.deepEqual(moved(89),['n','a','t','e']);
  assert.deepEqual(moved(103),['n','a']);
  assert.deepEqual(moved(108),['a']);
  assert.deepEqual(moved(161),['a']);
  assert.deepEqual(moved(168),['n','a']);
  assert.deepEqual(moved(176),['n']);
  const lift=id=>f=>leaf.partTiming[id].tracks[1].value(leafLead+f);
  assert.ok(lift('a')(89)>lift('n')(85) && lift('n')(85)>2*lift('e')(88));
  assert.ok(lift('a')(164)<lift('n')(168) && lift('n')(168)<lift('n')(85)/3);
});

test('letter timing reads the drawn pivot and roll between keys, in both languages',()=>{
  const leaf=posters.clips[0],en=posterStudy(false).clips[0];
  const pose=p=>{
    const xy=p.transform.split('translate(').at(-1).split(')')[0].split(' ').map(Number);
    return [...xy,Number(p.transform.match(/rotate\(([^)]+)\)/)?.[1]??0)];
  };
  for(const p of leaf.draw(0).slice(1)) {
    const {id}=p,[x,y]=pose(p),tracks=leaf.partTiming[id].tracks;
    const row=leaf.timing.find(t=>t.part===id);
    assert.deepEqual(tracks.map(t=>t.frames),en.partTiming[id].tracks.map(t=>t.frames));
    assert.ok(tracks.every(t=>t.frames.every((f,i)=>!i||f>t.frames[i-1])));
    for(let f=0;f<=leaf.duration;f+=.25) {
      const [dx,h,angle]=tracks.map(t=>t.value(f));
      const ink=leaf.draw(f).find(q=>q.id===id);
      assert.equal(row.value(f),h);
      assert.equal(ink.d,p.d);
      assert.deepEqual(pose(ink),[x+dx,y-h,angle||0]);
    }
  }
});

const sketches=explorations(true);
test('the four open studies join through their own rest drawing, including sequence wrap',()=>{
  assert.deepEqual(sketches.map(s=>[s.number,s.id,s.clips.length]),[
    ['05','tension',9],['06','meadow',4],['07','smile',3],['08','wool',6],
  ]);
  for(const s of sketches) {
    const rest=s.clips[0].draw(0);
    assert.equal(s.duration,s.clips.reduce((sum,c)=>sum+c.duration,0));
    for(const [i,c] of s.clips.entries()) {
      assert.equal(c.poses[0].frame,0);
      assert.equal(c.poses.at(-1).frame,c.duration);
      assert.ok(c.poses.every((p,j)=>!j||p.frame>c.poses[j-1].frame));
      for(const amount of [-100,0,100]) {
        assert.deepEqual(c.variation.draw(0,amount),rest,c.id);
        assert.deepEqual(c.variation.draw(c.duration,amount),rest,c.id);
      }
      assert.notDeepEqual(c.draw(c.cover),rest);
      for(const f of [0,.25,c.cover,c.duration-.25]) {
        const lap=locateGesture(s,s.duration+s.starts[i]+f);
        assert.equal(lap.clip,c);assert.equal(lap.local,f);
        assert.deepEqual(lap.clip.draw(lap.local),c.draw(f));
      }
    }
  }
});

test('gesture controls preserve fractional drawing, selectable parts and real timing keys',()=>{
  const en=explorations(false);
  for(const [j,s] of sketches.entries()) for(const [i,c] of s.clips.entries()) {
    const other=en[j].clips[i];
    assert.equal(other.id,c.id);assert.notEqual(other.title,c.title);
    const lanes=clip=>[...clip.timing,...Object.values(clip.partTiming).flatMap(part=>part.tracks)];
    assert.deepEqual(lanes(c).map(t=>t.frames),lanes(other).map(t=>t.frames));
    for(const t of lanes(c)) {
      if(t.part) assert.ok(c.partTiming[t.part]);
      if(t.computed) assert.deepEqual(t.frames,[]);
      const [a,b]=t.range??[t.frames[0],t.frames.at(-1)];
      assert.ok(a>=0&&a<b&&b<=c.duration);
      assert.ok(t.frames.every((k,n)=>!n||k>t.frames[n-1]));
      for(const f of [a,(a+b)/2,b,...t.frames]) assert.ok(Number.isFinite(t.value(f,100)));
    }
    const seen=new Set();let varies=false;
    for(let f=.375;f<c.duration;f+=3) {
      const ink=c.draw(f);
      assert.deepEqual(ink,other.variation.draw(f,0));
      const high=c.variation.draw(f,100),low=c.variation.draw(f,-100);
      if(!varies) varies=JSON.stringify(low)!==JSON.stringify(high);
      for(const p of [...ink,...high,...low]) {
        assert.ok(p.d && !/NaN|undefined|Infinity/.test(p.d+p.transform));
        if(c.partTiming[p.id]) seen.add(p.id);
        else assert.equal(p.id,'word'); // Stationary imprint below the meadow.
        assert.ok(controls(p.d).anchors);
      }
    }
    assert.ok(varies,c.id);assert.deepEqual(seen,new Set(Object.keys(c.partTiming)));
  }
});

test('bloom flight height leaves take-off, contact, grass and imprint unchanged',()=>{
  const [seesaw,surf,wrap,skip]=sketches[1].clips;
  const pos=art=>art.find(p=>p.id==='bloom').transform.match(/translate\(([-\d.]+) ([-\d.]+)/).slice(1).map(Number);
  for(const [c,a,b] of [[seesaw,38,73],[seesaw,88,121],[surf,111,145],[wrap,104,133],
    [skip,31,53],[skip,63,86],[skip,97,120],[skip,131,166]]) {
    for(const f of [a,b]) {
      assert.deepEqual(c.variation.draw(f,100),c.variation.draw(f,-100));
      const heights=[f-.125,f,f+.125].map(t=>pos(c.draw(t))[1]);
      assert.ok(Math.abs(heights[2]+heights[0]-2*heights[1])<.1,`${c.id} ${f}`);
    }
    const low=c.variation.draw((a+b)/2,-100),high=c.variation.draw((a+b)/2,100);
    assert.ok(pos(high)[1]<pos(low)[1]);assert.equal(pos(high)[0],pos(low)[0]);
    assert.deepEqual(low.filter(p=>p.id!=='bloom'),high.filter(p=>p.id!=='bloom'));
  }
});

test('smiling bends the mouth, not the S; unspooling keeps a single visible stroke',()=>{
  const smile=sketches[2].clips[2],script=a=>smile.variation.draw(111,a).find(p=>p.id==='script').d.split(' C');
  assert.deepEqual(script(-100).slice(0,12),script(100).slice(0,12));
  assert.notDeepEqual(script(-100),script(100));
  const wind=sketches[3].clips.find(c=>c.id==='wind');
  for(let f=30;f<155;f+=.25) {
    const [line]=wind.draw(f);
    assert.equal(line.d.match(/M/g).length,1);
    assert.ok(line.d.match(/C/g).length>=8);
  }
});

test('1OK pulls through once: no braking and relaunching in the open stroke',()=>{
  for(const c of sketches[0].clips) {
    const [span]=c.partTiming.thread.tracks;
    const speed=[];
    for(let f=1;f<=c.cover;f++) speed.push(span.value(f)-span.value(f-1));
    const peak=speed.indexOf(Math.max(...speed));
    // Allow the settling overshoot, but no second push before the hold.
    for(let i=1;i<speed.length;i++) {
      const delta=Math.max(0,speed[i])-Math.max(0,speed[i-1]);
      assert.ok((i<=peak?delta:-delta)>=-1e-6,`${c.id} ${i+1}f`);
    }
  }
});

test('Slack grows its bow with the gap instead of bending after the pull',()=>{
  const clip=sketches[0].clips.find(c=>c.id==='slack');
  const [span]=clip.partTiming.thread.tracks;
  for(const amount of [-100,0,100]) {
    const bow=f=>{
      const line=clip.variation.draw(f,amount).find(p=>p.id==='thread');
      const [x,y,a,b,c,d,u,v]=line.d.replace(/[MC]/g,'').split(' ').map(Number);
      // Signed vertical distance from the cubic midpoint to the tilted chord.
      return .375*(b+d-y-v-(a+c-x-u)*(v-y)/(u-x));
    };
    const full=bow(clip.cover);
    let previous=0;
    for(let f=0;f<clip.cover;f+=.5) {
      const reach=span.value(f)/span.value(clip.cover);
      if(reach<.1) continue;
      if(reach>=1) break;
      const depth=bow(f)/full;
      assert.ok(depth>previous && Math.abs(depth-reach)<.15,`${f}f at Bend ${amount}`);
      previous=depth;
    }
    assert.ok(previous>.85);
  }
});

test('the two Smile actors stay distinct through their orbits and landings',()=>{
  for(const clip of sketches[2].clips) {
    const eyes=['eye-left','eye-right'].map(id=>clip.partTiming[id].tracks);
    let stagger=0;
    for(let f=0;f<=clip.duration;f+=.5) {
      const [[l,x],[r,y]]=eyes.map(([lift,travel])=>[lift.value(f),travel.value(f)]);
      stagger=Math.max(stagger,Math.abs(l-r));
      assert.ok(Math.hypot(l-r,x-y)>12,`${clip.id} ${f}f`);
    }
    assert.ok(stagger>12);
  }
});

test('wool carries a curl around the body instead of sliding a cut on a fixed outline',()=>{
  const breathe=sketches[3].clips[0];
  const roots=[];
  for(let f=0;f<=breathe.duration;f+=.5) {
    const d=breathe.draw(f)[0].d;
    const segments=d.split(' C');
    assert.equal(segments.length,12);
    const p=segments[1].split(' ').slice(-2).map(Number);
    const prev=roots.at(-1);
    if(prev) assert.ok(Math.hypot(p[0]-prev[0],p[1]-prev[1])<6,`curl jump at ${f}f`);
    roots.push(p);
  }
  for(const axis of [0,1]) {
    const values=roots.map(p=>p[axis]);
    assert.ok(Math.max(...values)-Math.min(...values)>(axis?48:125));
  }
});
