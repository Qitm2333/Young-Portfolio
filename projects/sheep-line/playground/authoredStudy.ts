import { makeLoop, type Clip, type Pose, type VectorKey, type VectorPoint } from './animation';

/** Hand-authored cubic poses, not sampled outlines. Ten anchors stay on the nose/main
 * stroke, four stay on the brow/lead-in. During coiling the brow's last anchor meets
 * the main stroke's first anchor. This preserves the two strokes' identities.
 * Each tuple contains position and a relative tangent. Only the nose elbow is split.
 */
type Knot = [x: number, y: number, tangentX: number, tangentY: number];
function pose(knots: Knot[], patch: Partial<Pose> = {}): Pose {
  const points: VectorPoint[] = knots.map(([x, y, dx, dy]) => ({ x, y, inX: -dx, inY: -dy, outX: dx, outY: dy, width: 9.5 }));
  return { points, opacity: 1, thickness: 1, x: 0, y: 0, rotation: 0, flatEnd: 0, ...patch };
}
const key = (frame: number, pose: Pose): VectorKey => ({ frame, pose, ease: 'flow' });

const face = pose([
  [194, 91, -7, -10], [168, 76, -14, 0], [137, 101, -10, 16], [114, 145, -7.5, 15],
  [90, 193, 7, .7], [105, 194.5, 5, .5], [120, 196, 5, .5], [134, 197.4, 4.5, .45],
]);
face.points[4].inX = 8;
face.points[4].inY = -16;
face.points.slice(4).forEach(p => { p.width = 11.5; });
// The nose tip uses a flat end cap.
face.flatEnd = 1;
const eyebrow = pose([[84, 84, 6, -7], [100, 72, 7, -3], [119, 70, 7, 1.5], [135, 82, 5, 6]]);

const release = pose([
  [147, 69, -9, 5], [125, 88, -8, 10], [108, 120, -5, 14], [98, 164, -1.4, 15],
  [96, 215, 6, -3], [109, 207, 4.5, -3], [122, 198, 4, -3], [134, 190, 4, -3],
]);
release.points[4].inX = -.6;
release.points[4].inY = -16;
const releasingBrow = pose([[78, 103, 2, -7], [84, 90, 3, -4], [96, 80, 5, -2.5], [111, 77, 5, 0]]);

const open = pose([
  [130, 79, -14, -1], [103, 127, -2, 26], [117, 186, 10, 9], [140, 193, 9, 0],
  [172, 178, 11, -13], [181, 144, 0, -13], [174, 119, -5, -7], [160, 114, -6, 1],
]);
// Exact ellipse segments for the open U eliminate bumps from redundant arc anchors.
const angles = [123, 90, 50, -10, -35, -62].map(a => a * Math.PI / 180);
for (let i = 0; i < angles.length; i++) {
  const a = angles[i], p = open.points[i + 2];
  p.x = 140 + 42 * Math.cos(a); p.y = 151 + 42 * Math.sin(a);
  const before = i ? 4 / 3 * Math.tan((angles[i - 1] - a) / 4) : .4;
  const after = i + 1 < angles.length ? 4 / 3 * Math.tan((a - angles[i + 1]) / 4) : .16;
  p.inX = -42 * Math.sin(a) * before; p.inY = 42 * Math.cos(a) * before;
  p.outX = 42 * Math.sin(a) * after; p.outY = -42 * Math.cos(a) * after;
}
const openBrow = pose([[70, 157, 6, 7], [89, 166, 12, 0], [129, 126, 12, -22], [130, 79, -14, -1]]);

// Ten persistent roles along the main line leave explicit control over the
// little valley between the two loops. Without it a long diagonal replaces the U.
const leftTall = pose([
  [141, 65, -13, -2], [111, 126, -3, 28], [136, 180, 11, 0],
  [160, 150, 0, 8], [176, 181, 10, 0], [195, 162, 7, -9],
  [207, 137, 3, -11], [208, 114, -1, -7], [206, 106, -1, -3], [203, 100, -2, -3],
]);
leftTall.points[3].inX = -3; leftTall.points[3].inY = 11;
const leftBrow = pose([[75, 157, 2, 10], [97, 181, 18, 0], [148, 126, 12, -28], [141, 65, -13, -2]]);
const leftLow = { ...leftTall, points: leftTall.points.map(p => ({ ...p })) };
leftLow.points[5] = { ...leftLow.points[5], x: 193, y: 174, outX: 6, outY: -6, inX: -6, inY: 6 };
leftLow.points[6] = { ...leftLow.points[6], x: 202, y: 160, outX: 2, outY: -6, inX: -2, inY: 6 };
leftLow.points[7] = { ...leftLow.points[7], x: 206, y: 146, outX: 1, outY: -4, inX: -1, inY: 4 };
leftLow.points[8] = { ...leftLow.points[8], x: 207, y: 139, outX: 0, outY: -2.5, inX: 0, inY: 2.5 };
leftLow.points[9] = { ...leftLow.points[9], x: 208, y: 133, outX: 0, outY: -2.5, inX: 0, inY: 2.5 };
const rightTall = pose([
  [100, 94, -14, -1], [79, 144, -2, 24], [113, 180, 15, 0],
  [143, 157, 0, 8], [153, 180, 9, 0], [184, 129, 11, -25],
  [180, 80, -15, -1], [157, 130, -2, 24], [179, 180, 17, 0], [207, 155, 4, -12],
]);
rightTall.points[3].inX = -4; rightTall.points[3].inY = 11;
const rightBrow = pose([[120, 126, -1, -8], [115, 108, -3, -5], [108, 98, -4, -2], [100, 94, -4.5, -.3]]);
const doubleLoop = pose([
  [126, 76, -12, 0], [103, 132, -2, 25], [123, 181, 12, 0],
  [151, 158, 0, 8], [159, 180, 8, 0], [183, 136, 8, -23],
  [181, 100, -11, 0], [162, 142, -2, 20], [180, 181, 15, 0], [207, 158, 4, -8],
]);
doubleLoop.points[3].inX = -4; doubleLoop.points[3].inY = 10;
const doubleBrow = pose([[70, 178, 8, 0], [99, 165, 10, -9], [126, 125, 10, -24], [126, 76, -12, 0]]);
const doubleOpen = { ...doubleLoop, points: doubleLoop.points.map(p => ({ ...p })) };
doubleOpen.points[0] = { ...doubleOpen.points[0], x: 124, y: 70 };
const openDoubleBrow = pose([[113, 150, 8, -8], [128, 131, 6, -12], [135, 103, 2, -14], [124, 70, -12, 0]]);
const gather = pose([
  [101, 129, -7, -5], [84, 156, -2, 14], [104, 181, 12, 0],
  [128, 162, 0, 7], [139, 179, 8, 0], [176, 150, 10, -15],
  [173, 119, -10, -9], [151, 146, -1, 17], [171, 178, 15, -2], [192, 137, -4, -9],
]);
gather.points[3].inX = -4; gather.points[3].inY = 9;
const gatherBrow = pose([[83, 161, -2, -6], [82, 150, 2, -6], [100, 146, 3, -9], [101, 129, -7, -5]]);
const spiral = pose([
  [133, 147, 13, 3], [175, 141, 18, -7], [195, 107, 2, -19], [180, 82, -12, -3],
  [177, 99, 6, 9], [205, 101, 12, -7], [209, 66, -17, -27], [129, 93, -1, 16],
]);
spiral.points[7].inX = 2;
spiral.points[7].inY = -44;
const spiralBrow = pose([[88, 163, 7, 9], [106, 172, 8, 0], [125, 162, 6, -6], [133, 147, 2, -9]]);
const unfurl = pose([
  [193, 91, -7, -10], [170, 78, -14, 0], [141, 103, -9, 15], [117, 147, -8, 16],
  [105, 191, -.5, 12], [108, 207, 3, 4], [118, 214, 4, 2], [131, 217, 4, 1],
]);
const returningBrow = pose([[91, 67, 5, -7], [105, 59, 6, -2], [123, 61, 6, 3], [137, 76, 4, 7]]);
const angry = pose([
  [194, 78, -5, .3], [167, 80, -9, .6], [137, 82, -5, 14], [113, 136, -7, 20],
  [91, 200, 7, -.3], [105, 199.3, 4.7, -.2], [120, 198.6, 5, -.2], [134, 198, 4.5, -.2],
], { flatEnd: 1 });
angry.points[2].inX = 10;
angry.points[2].inY = -.7;
angry.points[4].inX = 6.5;
angry.points[4].inY = -20;
const angryBrow = pose([[84, 74, 5.3, 1.8], [100, 79.3, 5.3, 1.8], [116, 84.7, 5.3, 1.8], [132, 90, 5.3, 1.8]]);
const softAngry = pose(angry.points.map(p => [p.x, p.y, p.outX, p.outY] as Knot), { flatEnd: 1 });
softAngry.points = angry.points.map(p => ({ ...p }));
softAngry.points[0].y += 7; softAngry.points[1].y -= 3; softAngry.points[2].y -= 1;
const softBrow = pose([[84, 79, 5, -1.5], [100, 77, 5, 0], [116, 79, 5, 1], [132, 85, 5, 2]]);

function eye(x: number, y: number, rx: number, ry: number, opacity = 1): Pose {
  const k = .55228475;
  return pose([[x, y - ry, rx * k, 0], [x + rx, y, 0, ry * k], [x, y + ry, -rx * k, 0], [x - rx, y, 0, -ry * k]], { opacity });
}
function allocateBridge(p: Pose) {
  if (p.points.length === 10) return;
  function split(a: VectorPoint, b: VectorPoint, t: number): VectorPoint[] {
    const lerp = (a: {x: number; y: number}, b: {x: number; y: number}) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const c1 = { x: a.x + a.outX, y: a.y + a.outY }, c2 = { x: b.x + b.inX, y: b.y + b.inY };
    const q0 = lerp(a, c1), q1 = lerp(c1, c2), q2 = lerp(c2, b);
    const r0 = lerp(q0, q1), r1 = lerp(q1, q2), m = lerp(r0, r1);
    return [{ ...a, outX: q0.x - a.x, outY: q0.y - a.y },
      { ...m, inX: r0.x - m.x, inY: r0.y - m.y, outX: r1.x - m.x, outY: r1.y - m.y, width: a.width + (b.width - a.width) * t },
      { ...b, inX: q2.x - b.x, inY: q2.y - b.y }];
  }
  const [a, b, c] = split(p.points[2], p.points[3], 1 / 3);
  const [d, e, f] = split(b, c, .5);
  p.points.splice(2, 2, a, d, e, f);
}
[face, release, open, spiral, unfurl, angry, softAngry].forEach(allocateBridge);
// The finishing handle follows the last arc instead of curling back into it.
// This is authored geometry, retained as ordinary editable handles in each key.
for (const p of [leftTall, leftLow, rightTall, doubleLoop, doubleOpen, gather]) {
  const end = p.points[p.points.length - 1], before = p.points[p.points.length - 2];
  end.inX = (before.x - end.x) * .35; end.inY = (before.y - end.y) * .35;
}
const mainKeys = [key(0, face), key(120, face), key(128, release), key(135, open), key(146, rightTall), key(155, leftTall), key(166, doubleOpen), key(174, rightTall), key(183, leftLow), key(195, doubleLoop), key(204, gather), key(212, spiral), key(220, unfurl), key(235, angry), key(250, softAngry), key(264, face), key(305, face)];
const browKeys = [key(0, eyebrow), key(120, eyebrow), key(128, releasingBrow), key(135, openBrow), key(146, rightBrow), key(155, leftBrow), key(166, openDoubleBrow), key(174, rightBrow), key(183, leftBrow), key(195, doubleBrow), key(204, gatherBrow), key(212, spiralBrow), key(220, returningBrow), key(235, angryBrow), key(250, softBrow), key(264, eyebrow), key(305, eyebrow)];

export const authoredClip: Clip = {
  id: 'notion-study', name: { zh: '关键姿态研究', en: 'Key pose study' }, duration: 305,
  tracks: [
    { id: 'main', name: { zh: '主线', en: 'Main line' }, kind: 'stroke', keys: mainKeys },
    { id: 'brow', name: { zh: '眉线 · 引线', en: 'Brow · lead-in' }, kind: 'stroke', keys: browKeys },
    ...(['eye-left', 'eye-right'] as const).map((id, i) => ({
      id, name: { zh: i ? '右眼' : '左眼', en: i ? 'Right eye' : 'Left eye' }, kind: 'fill' as const,
      keys: [key(0, eye(i ? 159 : 112, i ? 113 : 106, 10.2, 10.2)),
        key(120, eye(i ? 159 : 112, i ? 113 : 106, 10.2, 10.2)),
        key(128, eye(i ? 145 : 101, 134, 11, 3.5)),
        key(135, eye(i ? 160 : 70, i ? 114 : 157, 3, 2, 0)),
        key(204, eye(i ? 192 : 83, i ? 137 : 181, 3, 2, 0)),
        key(212, eye(i ? 182 : 130, i ? 107 : 94, 3, 2, 0)),
        key(220, eye(i ? 159 : 112, i ? 113 : 106, 10.2, 10.2)),
        key(235, eye(i ? 148 : 105, 116, 10, 3.3)),
        key(250, eye(i ? 153 : 108, 114, 10, 4.5)),
        key(264, eye(i ? 159 : 112, i ? 113 : 106, 10.2, 10.2)),
        key(305, eye(i ? 159 : 112, i ? 113 : 106, 10.2, 10.2)),
      ],
    })),
  ],
};
// Only the three large turns use a rotating coordinate system. All ordinary
// coils retain the same editable cubic anchors and the continuous interpolation.
for (const track of authoredClip.tracks) {
  for (const [frame, angle, x, y] of [[128, -70, 130, 145], [204, -98, 150, 130], [212, -168, 150, 130]]) {
    const outgoing = track.keys.find(k => k.frame === frame);
    if (outgoing) { outgoing.ease = 'turn'; outgoing.turn = { angle, x, y }; }
  }
}
// The finishing curl travels around the outside before returning. Only the
// second loop turns. Earlier anchors keep their normal eased path.
for (const track of authoredClip.tracks.filter(t => t.kind === 'stroke')) {
  for (const [frame, angle, x, y] of [[135, -70, 220, 140], [146, 75, 235, 135], [155, -75, 235, 135], [174, 65, 235, 150], [183, -65, 235, 150]]) {
    const outgoing = track.keys.find(k => k.frame === frame)!;
    if (track.id === 'main') { outgoing.ease = 'turn'; outgoing.turn = { angle, x, y, range: [5, 9] }; }
    else { outgoing.ease = 'ease'; delete outgoing.turn; }
  }
}
// A separately editable cycle adds an authored 36-frame return to the starting pose.
export const authoredLoop = makeLoop(authoredClip, 135, 195, 36);
