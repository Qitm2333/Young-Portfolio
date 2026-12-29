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
  for(const study of [...library,lines,word,duet]) for(const clip of study.clips) {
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
