import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
after(() => server.close());
const { SYMBOL_STUDIES, cubicPoint, createPhysicalLine, sampleStrand, strandPath, stepPhysicalLine } = await server.ssrLoadModule('/projects/loose-connections/SymbolStrandsArtwork.tsx');
const { STUDIES } = await server.ssrLoadModule('/projects/loose-connections/studies.ts');

test('03 replaces Threads & Color with nine distinct symbol-strand studies', () => {
  assert.deepEqual(STUDIES.find(study => study.id === 'network'), { id: 'network', number: '03', zh: '符号长串', en: 'Symbol strands' });
  assert.equal(SYMBOL_STUDIES.length, 9);
  assert.deepEqual(SYMBOL_STUDIES.map(study => study.id), ['gesture', 'converge', 'braid', 'write', 'ripple', 'phrase', 'willow', 'tension', 'garland']);
  assert.deepEqual(SYMBOL_STUDIES.filter(study => study.kind === 'physics').map(study => study.id), ['willow', 'tension', 'garland']);
  assert.ok(SYMBOL_STUDIES.some(study => study.id === 'phrase'));
});

test('the physical strands preserve rigid symbols while producing independent constraint behaviour', () => {
  for (const kind of ['willow', 'tension', 'garland']) {
    const definition = { a: {x:.1,y:.2}, b: {x:.2,y:.8}, c: {x:.8,y:.8}, d: {x:.9,y:.2}, count:30, size:.5, color:0, phase:0, family:0 };
    const line = createPhysicalLine(definition,1080,1440,kind);
    const initial = line.points.map(p=>[p.x,p.y]);
    assert.equal(line.rest.length, line.points.length - 1);
    for(let i=1;i<=120;i++) stepPhysicalLine(line,kind,1/60,60);
    assert.ok(line.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
    assert.notDeepEqual(line.points.map(p=>[p.x,p.y]),initial,`${kind} responds to wind and gravity`);
    assert.ok(Math.abs(line.simulationTime - 2) < 1e-9);
    for(const pin of line.pins) assert.deepEqual([line.points[pin].x,line.points[pin].y],initial[pin],`${kind} keeps its supports fixed`);
    assert.ok(line.points.slice(1).some((p,i)=>Math.hypot(p.x-line.points[i].x,p.y-line.points[i].y)>1));
    const stretch=line.points.slice(1).map((p,i)=>Math.abs(Math.hypot(p.x-line.points[i].x,p.y-line.points[i].y)-line.rest[i])/line.rest[i]);
    assert.ok(Math.max(...stretch)<.03,`${kind} preserves rigid spacing between beads`);
    const secondFrame=line.points.map(p=>[p.x,p.y]);
    for(let i=1;i<=120;i++) stepPhysicalLine(line,kind,1/60,60);
    assert.notDeepEqual(line.points.map(p=>[p.x,p.y]),secondFrame,`${kind} has time-varying wind rather than a static bend`);
  }
  const curve={a:{x:0,y:0},b:{x:0,y:1},c:{x:1,y:1},d:{x:1,y:0}};
  assert.ok(Math.abs(cubicPoint(curve,.5).y-.75)<1e-12);
});

test('cord sampling and the rendered spline pass exactly through each symbol anchor', () => {
  const points = [{x:0,y:0},{x:10,y:8},{x:20,y:-4},{x:30,y:0}];
  for (let i=0;i<points.length;i++) {
    const sample=sampleStrand(points,i/(points.length-1));
    assert.deepEqual(sample,points[i]);
  }
  const path=strandPath(points);
  const between=sampleStrand(points,.5);
  assert.equal(between.x,15);
  assert.equal(between.y,2.25,'intermediate symbols use the cubic cord, not a straight line between nodes');
  for (const point of points.slice(1)) assert.ok(path.includes(`${point.x.toFixed(1)} ${point.y.toFixed(1)}`));
  assert.equal((path.match(/ C/g)||[]).length,points.length-1);
});
