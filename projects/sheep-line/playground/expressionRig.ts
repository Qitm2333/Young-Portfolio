import type { Node, XY } from './idleShape';

// Local face-space poses, shared by both lower-left studies. A turn changes
// perspective; a nod can straighten the bridge without flattening the brows.
type Pose = {
  arch: [XY, XY, XY, XY]; // outer edge → inner edge
  bridge: [XY, XY, XY, XY]; // other brow → top of bridge
  root: XY; eyes: [XY, XY]; tipAngle: number; eyeAngle: number;
};
const rest: Pose = {
  arch: [[83.8,84.3],[96,67.3],[122,60.7],[135,81.9]], bridge: [[194.1,91.2],[181.2,72.4],[154.6,66.9],[138,100]],
  root: [89.7,193.9], eyes: [[112,106.5],[158.5,113.8]], tipAngle: 6, eyeAngle: 8.9,
};
const left: Pose = {
  arch: [[58,67],[72,54],[99,59],[100,86]], bridge: [[161,110],[143,109],[127,104],[113,97]],
  root: [64,196], eyes: [[80,107],[127,111]], tipAngle: 13, eyeAngle: 9,
};
const right: Pose = {
  arch: [[74,83],[90,67],[110,74],[128,91]], bridge: [[193,88],[172,97],[156,97],[138,93]],
  root: [137,203], eyes: [[116,111],[163,112]], tipAngle: -12, eyeAngle: 0,
};
const mix = (a: XY, b: XY, t: number): XY => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
export function turnPose(look: number, press: number, pitch: number) {
  const turn = look/100, nod = pitch/100, squash = Math.max(0,press/100), arch = Math.max(0,-press/100);
  // One quadratic through all three poses. Switching between two straight
  // blends at zero would put a corner in the middle of a fast head shake.
  const sweep = (a: number, b: number, c: number) => b + turn*((c-a) + turn*(a+c-2*b))/2;
  const yaw = (a: XY, b: XY, c: XY): XY => [sweep(a[0],b[0],c[0]),sweep(a[1],b[1],c[1])];
  const point = (id: 'arch' | 'bridge', i: number, flat: XY): XY => {
    const [px,py] = yaw(left[id][i],rest[id][i],right[id][i]);
    // As the face turns left the inner brow leads the outer corner. Ease
    // the lead away at both ends, including the passage through neutral.
    const lead = turn < 0 ? 16*turn**2*(1+turn)**2 : 0;
    const x = px - lead*(id === 'arch' ? [10,9,8,7] : [3,5,7,10])[i];
    const y = py - lead*(id === 'arch' ? [3,3,3,2] : [-4,-2,3,6])[i];
    // A pressed brow can stay flat while the face starts to turn underneath.
    const lowered: XY = [flat[0]+(x-rest[id][i][0])*.62, flat[1]+(y-rest[id][i][1])*.16];
    // Negative brow values lift the first arch and relax the second one.
    // The brow never drags the tip or moves the eyes.
    const raised = id === 'arch' ? [-12,-22,-13,2] : [4,27,32,-3];
    return mix([x,y+raised[i]*arch],lowered,squash);
  };
  const brow: Node[] = [{ at: point('arch',0,[62,91]), outgoing: point('arch',1,[79,95]) },
    { at: point('arch',3,[121,98]), incoming: point('arch',2,[102,98]) }];
  const [x,y] = point('bridge',3,[121,98]);
  const [rx,ry] = yaw(left.root,rest.root,right.root);
  const bx = rx + (21 + turn*turn*11)*nod + 21*nod*(1-nod) + 10*turn*turn*(1-turn*turn), by = ry+6*nod;
  const along = (t: number): XY => [x+t*(bx-x), y+t*(by-y)];
  const nose: Node[] = [{ at: point('bridge',0,[177,95]), outgoing: point('bridge',1,[161,98]) },
    { at: [x,y], incoming: point('bridge',2,[141,99]), outgoing: along(1/3) }, { at: [bx,by], incoming: along(2/3) }];
  // Rotate the flat terminal rigidly so it never gets shorter at a reversal.
  const angle = (sweep(left.tipAngle,rest.tipAngle,right.tipAngle)-28*nod + 13*nod*(1-nod))*Math.PI/180;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const local = (u: number, v: number): XY => [bx + dx*u - dy*v, by + dy*u + dx*v];
  const tip: Node[] = [{at: local(1,-6.5)}, {at: local(46,-6.3)}, {at: local(46,6.3)},
    {at: local(0,5.4), outgoing: local(-7,4.5)}, {at: local(-3.5,-3.4)}];
  const eyes = rest.eyes.map((p,i) => {
    const [ex,ey] = yaw(left.eyes[i],p,right.eyes[i]);
    return [ex - nod*17*(1-turn*turn*.6) + 12*nod*(1-nod), ey + nod*(i ? -5 : 0)] as XY;
  });
  return { brow, nose, tip, eyes, angle: sweep(left.eyeAngle,rest.eyeAngle,right.eyeAngle)-11*nod + 19*nod*(1-nod) };
}
