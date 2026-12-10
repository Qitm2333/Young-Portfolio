import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server=await createServer({logLevel:'silent',server:{middlewareMode:true},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}});
after(()=>server.close());
const {layoutPhrase,atDistance,pathLengths,cordSegments}=await server.ssrLoadModule('/projects/loose-connections/strands/phrase-layout.ts');
const {phraseWords}=await server.ssrLoadModule('/projects/loose-connections/PhraseStrandArtwork.tsx');
test('words occupy measured lengths, and symbol footprints never enter their reserved intervals',()=>{
 for(const widths of [[],[54],[24,110,155,47,136],[350,290,180,410,220]]){
  const slots=layoutPhrase(1500,widths.map(width=>({width,height:50})),1080,4);
  const words=slots.filter(x=>x.kind==='text'),symbols=slots.filter(x=>x.kind==='symbol');
  assert.equal(words.length,widths.length);
  words.forEach((word,i)=>assert.ok(word.end-word.start>=widths[i]+55));
  for(const symbol of symbols)for(const word of words)assert.ok(symbol.end<=word.start||symbol.start>=word.end);
  assert.ok(slots.every(x=>Number.isFinite(x.at)&&x.end>=x.start));
 }
});
test('long content extends the strand instead of shrinking the words',()=>{
 const short=layoutPhrase(800,[{width:80,height:50}],1080),long=layoutPhrase(800,[{width:700,height:50},{width:650,height:50}],1080);
 assert.ok(long.at(-1).end>short.at(-1).end);
 assert.equal(long.filter(x=>x.kind==='text')[0].size,1);
});
test('cord has real breaks for word intervals; empty input is a continuous graphical strand',()=>{
 const points=[{x:0,y:0},{x:500,y:0},{x:1000,y:0}],lengths=pathLengths(points);
 const slots=layoutPhrase(1000,[{width:200,height:50}],1080);
 const text=slots.find(x=>x.kind==='text'),segments=cordSegments(points,lengths,slots);
 assert.equal(segments.length,2);assert.equal(segments[0].at(-1).x,text.start);assert.equal(segments[1][0].x,text.end);
 assert.equal(cordSegments(points,lengths,layoutPhrase(1000,[],1080)).length,1);
 assert.deepEqual(atDistance(points,lengths,750),{x:750,y:0});
});
test('Chinese phrases are not broken into a dangling final character',()=>{
 assert.deepEqual(phraseWords('留一点空隙，慢慢生长').map(x=>x.text),['留一点空隙','慢慢生长']);
 assert.deepEqual(phraseWords('a little room to grow').map(x=>x.text),['a','little','room','to','grow']);
 assert.equal(phraseWords('   ').length,0);
});
