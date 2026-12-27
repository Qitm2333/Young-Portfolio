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
export function turnPose(look: number, press: number, pitch: number, tilt = 0) {
  const turn = look/100, nod = pitch/100, squash = Math.max(0,press/100), arch = Math.max(0,-press/100);
  // One quadratic through all three poses. Switching between two straight
  // blends at zero would put a corner in the middle of a fast head shake.
  const sweep = (a: number, b: number, c: number) => b + turn*((c-a) + turn*(a+c-2*b))/2;
  const yaw = (a: XY, b: XY, c: XY): XY => [sweep(a[0],b[0],c[0]),sweep(a[1],b[1],c[1])];
  const point = (id: 'arch' | 'bridge', i: number, flat: XY): XY => {
    const [px,py] = yaw(left[id][i],rest[id][i],right[id][i]);
    // As the face turns left the inner brow leads the outer corner. Ease
    // the lead away at both ends, including the passage through neutral.
    const lead = turn < 0 ? 6*turn**2*(1+turn)**2 : 0;
    const x = px - lead*(id === 'arch' ? [10,9,8,7] : [3,5,7,10])[i];
    const y = py - lead*(id === 'arch' ? [3,3,3,2] : [-4,-2,3,6])[i];
    // A pressed brow can stay flat while the face turns underneath. At a
    // neutral turn, however, retain the idle rig's authored bridge: pressing
    // changes only its two upper handles, never pulls the bridge endpoints.
    const lowered: XY = [flat[0]+(x-rest[id][i][0])*.62, flat[1]+(y-rest[id][i][1])*.16];
    // Negative brow values lift the first arch and relax the second one.
    // The brow never drags the tip or moves the eyes.
    const raised = id === 'arch' ? [-12,-22,-13,2] : [4,27,32,-3];
    const neutralOffsets: Record<'arch' | 'bridge', XY[]> = {
      arch: [[0,0],[0,6],[-3.5,11.5],[0,0]],
      bridge: [[0,0],[-2.6,5],[-6.8,7.4],[0,0]],
    };
    const offsets = neutralOffsets[id];
    const neutralPressed: XY = [x+offsets[i][0]*squash, y+offsets[i][1]*squash];
    const turned = mix([x,y+raised[i]*arch],lowered,squash);
    // Join the authored idle controls at neutral, then gradually let the
    // turned/flattened pose take over as look or pitch leaves that pose.
    return mix(neutralPressed, turned, Math.max(Math.abs(turn),Math.abs(nod)));
  };
  // Chin up + pressed brow makes the angled, almost ruler-straight frown.
  // Keep this combination local so the idle arch and the bowed dip are unchanged.
  const raisedChin = Math.min(1, Math.max(0, -nod / .3));
  // Correct the steep rising silhouette in head space, leaving the ordinary
  // tilt range (including the idle and shake loops) completely untouched.
  const steep = Math.max(0,Math.min(1,(tilt-5)/5,pitch/5));
  const stretch = steep;
  const pinch = raisedChin * Math.min(1, squash);
  const brow: Node[] = [{ at: point('arch',0,[62,91]), outgoing: point('arch',1,[79,95]) },
    { at: point('arch',3,[121,98]), incoming: point('arch',2,[102,98]) }];
  brow[0].at = mix(mix(brow[0].at,[69,65],pinch),[92,74],stretch);
  brow[0].outgoing = mix(mix(brow[0].outgoing!,[86,71],pinch),[105,56],stretch);
  brow[1].incoming = mix(mix(brow[1].incoming!,[102,76],pinch),[126,59],stretch);
  brow[1].at = mix(mix(brow[1].at,[115,80],pinch),[138,73],stretch);
  const [x,y] = mix(mix(point('bridge',3,[121,98]),[128,81],pinch),[144,81],stretch);
  const [rx,ry] = yaw(left.root,rest.root,right.root);
  const [bx,by] = mix([rx + 12.8*raisedChin + (21 + turn*turn*11)*nod + 21*nod*(1-nod), ry+6*nod+raisedChin],[104,192],stretch);
  // Preserve the authored neutral bridge bulge instead of replacing its two
  // hand-shaped Bézier handles with points on a straight endpoint chord.
  const along = (t: number): XY => {
    const base: XY | undefined = t === 1/3 ? [121.9,129.5] : t === 2/3 ? [106.7,163.1] : undefined;
    const chord: XY = [138+t*(89.7-138), 100+t*(193.9-100)];
    const bulge = base ? [base[0]-chord[0], base[1]-chord[1]] : [0,0];
    const keep = 1-Math.min(1,Math.abs(turn));
    return [x+t*(bx-x)+bulge[0]*keep, y+t*(by-y)+bulge[1]*keep];
  };
  const nose: Node[] = [{ at: point('bridge',0,[177,95]), outgoing: point('bridge',1,[161,98]) },
    { at: [x,y], incoming: point('bridge',2,[141,99]), outgoing: along(1/3) }, { at: [bx,by], incoming: along(2/3) }];
  nose[0].at = mix(mix(nose[0].at,[177,77],pinch),[195,74],stretch);
  nose[0].outgoing = mix(mix(nose[0].outgoing!,[161,78],pinch),[181,45],stretch);
  nose[1].incoming = mix(mix(nose[1].incoming!,[145,80],pinch),[156,60],stretch);
  // Rotate the flat terminal rigidly so it never gets shorter at a reversal.
  const angle = (sweep(left.tipAngle,rest.tipAngle,right.tipAngle)+19*stretch-11.3*raisedChin-28*nod + 13*nod*(1-nod))*Math.PI/180;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const local = (u: number, v: number): XY => [bx + dx*u - dy*v, by + dy*u + dx*v];
  const neutralTip: XY[] = [[90,186.2],[135.6,191.5],[134.3,204.1],[89,199.3],[86.1,190.4]];
  const extent=46-11*stretch;
  const turnedTip: XY[] = [local(1,-6.5),local(extent,-6.3),local(extent,6.3),local(0,5.4),local(-3.5,-3.4)];
  const turnAmount = Math.min(1, Math.max(Math.abs(turn), Math.abs(nod), raisedChin, stretch));
  // Interpolate the terminal in bridge-local space. Blending world positions
  // would apply the turn twice and separate the heel at intermediate angles.
  const attach = ([x,y]: XY): XY => [x+(bx-rest.root[0]),y+(by-rest.root[1])];
  const points = neutralTip.map((p,i) => mix(attach(p),turnedTip[i],turnAmount));
  const tip: Node[] = points.map(at => ({ at }));
  tip[3].outgoing = mix(attach([82.5,198.2]),local(-7,4.5),turnAmount);
  const eyes = rest.eyes.map((p,i) => {
    const [ex,ey] = yaw(left.eyes[i],p,right.eyes[i]);
    return mix(mix([ex - nod*17*(1-turn*turn*.6) + 12*nod*(1-nod), ey + nod*(i ? -5 : 0)], i ? [141,114] : [94,111], raisedChin),i ? [168,112] : [120,105],stretch);
  });
  return { brow, nose, tip, eyes, stretch, angle: 19*stretch + sweep(left.eyeAngle,rest.eyeAngle,right.eyeAngle)-11*nod + 19*nod*(1-nod) };
}
