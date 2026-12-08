import * as THREE from 'three';
import { createHangingRig } from '../hanging-space';
import { FORMATS, compositionScale, pieceHeight, type Format, type Motion, type Strand } from '../score';
import { AnchorMotion, DEFAULT_PHYSICS, supportForce, type PhysicsSettings, type SupportForce } from './physics';

export const HANGING_VARIATIONS = [
  { number: '00', id: 'playground', zh: 'Playground', en: 'Playground', note: ['拖动顶部挂点，观察下端的滞后、拉伸与回摆。这里调整的物理参数供所有悬挂演绎共用。', 'Drag the top anchor. Watch the lag, stretch and rebound. Physics settings apply to every hanging study.'] },
  { number: '01', id: 'original', zh: '原始悬挂', en: 'Original', note: ['一点联结，一点自由。', 'A little structure. A little freedom.'] },
  { number: '02', id: 'depth', zh: '环形纵深', en: 'In the round', note: ['绕进空间，让远处的色彩融进空气。', 'A circle of color, receding into the air.'] },
  { number: '03', id: 'below', zh: '仰视回旋', en: 'Looking up', note: ['抬起头，等一阵风把它慢慢转过来。', 'Look up. Let the breeze turn it slowly.'] },
  { number: '03-2', id: 'oblique', zh: '斜视回旋', en: 'Oblique orbit', note: ['留一点倾角，看色彩慢慢转过来。', 'A little tilt. Color turning slowly.'] },
  { number: '04', id: 'balance', zh: '偏心平衡', en: 'Off balance', note: ['轻与重，在不对称中找到平衡。', 'Small and large, finding an uneven balance.'] },
  { number: '07', id: 'close', zh: '近景切片', en: 'A closer look', note: ['走近一点，形状从画幅之外延伸进来。', 'Move closer. Let the forms reach beyond the frame.'] },
  { number: '08', id: 'grow', zh: '长成书签', en: 'Becoming', note: ['一个，再一个，长成一枚书签。', 'One form, then another. A bookmark takes shape.'] },
  { number: '09', id: 'entrance', zh: '横向拉入', en: 'Drawn in', note: ['轻轻拉进来，等余下的摆动慢慢停住。', 'Draw it into view. Let the motion linger.'] },
] as const;
export type HangingVariation = typeof HANGING_VARIATIONS[number]['id'];
export type NewVariation = Exclude<HangingVariation, 'original'>;
export const initialVariation = (id: string | null): HangingVariation => HANGING_VARIATIONS.find(item => item.id === id)?.id ?? 'original';
export type StudySettings = { angle: number; focus: number; depth: number; mist: number; rotation: number; spread: number; facing: number; nearBlur: boolean };
export const DEFAULT_SETTINGS: StudySettings = { angle: 17, focus: 150, depth: 65, mist: 40, rotation: 1, spread: 100, facing: 70, nearBlur: true };
export function defaultSettings(variation: HangingVariation): StudySettings {
  if (variation === 'depth') return { ...DEFAULT_SETTINGS, focus: 255, depth: 9, mist: 81, rotation: 8, facing: 25 };
  return { ...DEFAULT_SETTINGS, focus: variation === 'close' ? 50 : DEFAULT_SETTINGS.focus };
}
export const defaultWind = (variation: HangingVariation) => variation === 'playground' ? 0 : variation === 'depth' ? 60 : 100;
export const DURATION = 24;
export const BIRTHS = [0, 3.2, 6.6, 10.2, 14];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const u = clamp(x); return u * u * u * (u * (u * 6 - 15) + 10); };
export const entranceX = (time: number, width: number) => (ease((time - .7) / 4.6) - 1) * width * .85;
export type Support = { parent: THREE.Object3D; points: THREE.Vector3[]; closed?: boolean; fine?: boolean };

/** Each study changes the suspension or viewpoint, while sharing the original joint physics. */
export function createVariation(id: NewVariation, format: Format, source: Strand[], rise: number, getPhysics: () => PhysicsSettings = () => DEFAULT_PHYSICS) {
  const { width: w, height: h } = FORMATS[format], d = Math.min(w, h);
  const group = new THREE.Group();
  const sources: number[] = [];
  const strands: Strand[] = [];
  function take(index: number, count?: number) {
    sources.push(index % source.length);
    const strand = source[index % source.length];
    strands.push({ ...strand, pieces: strand.pieces.slice(0, count).map(piece => ({ ...piece })) });
  }
  const ring = id === 'depth' || id === 'below' || id === 'oblique';
  if (ring) for (let i = 0; i < (id === 'below' ? 14 : 8); i++) take(i, id !== 'depth' ? 4 : undefined);
  else if (id === 'balance') for (let i = 0; i < 4; i++) take(i, 3);
  else if (id === 'grow' || id === 'entrance' || id === 'playground') take(0);
  else for (let i = 0; i < 4; i++) take(i, 3);
  if (id === 'grow') {
    while (strands[0].pieces.length < BIRTHS.length) strands[0].pieces.push({ ...source[1 % source.length].pieces[0] });
    strands[0].pieces = strands[0].pieces.slice(0, BIRTHS.length);
  }
  const rig = createHangingRig(format, strands, rise, getPhysics);
  const mounts = rig.roots.map(root => {
    const mount = new THREE.Group();
    root.position.set(0, 0, 0);
    mount.add(root); group.add(mount);
    return mount;
  });
  const supports: Support[] = [];
  const beams: THREE.Group[] = [];
  const carrier = id === 'entrance' ? new THREE.Group() : undefined;
  if (carrier) group.add(carrier);
  const point = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
  const line = (parent: THREE.Object3D, points: THREE.Vector3[], fine = false, closed = false) => supports.push({ parent, points, fine, closed });
  const baseline = format === 'portrait' ? h * .13 : h * .22;
  let spin = 0, angularVelocity = 0, previousTime = 0, visibleCount = 1;

  if (id === 'below') {
    // Both rings are horizontal; every cord's rest direction is world gravity.
    for (let circle = 0; circle < 2; circle++) {
      const radius = d * (circle ? .135 : .29), y = h * (circle ? .13 : .045);
      const count = circle ? 6 : 8, first = circle ? 8 : 0;
      for (let j = 0; j < count; j++) {
        const angle = j / count * Math.PI * 2 + (circle ? Math.PI / 6 : 0);
        const mount = mounts[first + j];
        mount.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        mount.rotation.y = Math.PI / 2 - angle;
        mount.scale.setScalar(circle ? .77 : .88);
      }
      line(group, Array.from({ length: 97 }, (_, i) => {
        const angle = i / 96 * Math.PI * 2; return point(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      }), false, true);
    }
  } else if (ring) {
    const rx = (id === 'depth' ? d : w) * .285, rz = id === 'depth' ? rx / Math.sqrt(1 + .24 ** 2) : d * .245;
    group.position.y = baseline;
    mounts.forEach((mount, i) => {
      const angle = i / mounts.length * Math.PI * 2 + Math.PI / 8;
      mount.position.set(Math.cos(angle) * rx, Math.sin(angle) * rz * .24, Math.sin(angle) * rz);
      mount.scale.setScalar(id === 'oblique' ? .88 : .84);
      mount.rotation.y = id === 'oblique' ? angle : Math.cos(angle) * .17;
    });
    line(group, Array.from({ length: 97 }, (_, i) => {
      const a = i / 96 * Math.PI * 2;
      return point(Math.cos(a) * rx, Math.sin(a) * rz * .24, Math.sin(a) * rz);
    }), false, true);
  } else if (id === 'balance') {
    group.position.y = h * .25;
    const main = new THREE.Group(); group.add(main); beams.push(main);
    line(main, [point(-w * .2, 0), point(w * .2, 0)]);
    line(group, [point(0, h * .2), point(0, 0)], true);
    for (let side = 0; side < 2; side++) {
      const x = (side ? 1 : -1) * w * .2, y = -h * (side ? .2 : .1);
      line(main, [point(x, 0), point(x, y, side ? 45 : -40)], true);
      const branch = new THREE.Group(); branch.position.set(x, y, side ? 45 : -40); main.add(branch); beams.push(branch);
      line(branch, [point(-w * .085, 0), point(w * .085, 0)]);
      for (let j = 0; j < 2; j++) {
        const index = side * 2 + j;
        branch.add(mounts[index]); mounts[index].position.set((j ? 1 : -1) * w * .085, 0, 0);
        mounts[index].scale.setScalar(index === 0 ? 1.12 : .82);
      }
    }
  } else if (id === 'close') {
    const positions = [[-.45, .26, 330, 2.35], [-.12, .17, 25, 1.12], [.19, .08, 80, 1.18], [.37, .24, -240, .77]];
    positions.forEach(([x, y, z, scale], i) => { mounts[i].position.set(x * w, y * h, z); mounts[i].scale.setScalar(scale); });
    line(group, [point(-w * .7, h * .3, 330), ...mounts.map(mount => mount.position.clone()), point(w * .6, h * .24, -240)]);
  } else {
    mounts[0].position.set(0, h * (format === 'portrait' ? .31 : .35), 0);
    mounts[0].scale.setScalar(format === 'portrait' ? 1.52 : 1.22);
    if (id === 'entrance') {
      carrier!.add(mounts[0]);
      carrier!.position.x = entranceX(0, w);
      line(carrier!, [point(-w * .85, mounts[0].position.y), point(w * .85, mounts[0].position.y)]);
    } else {
      if (id === 'playground') { /* The anchor itself is the movable support. */ }
      else if (id === 'grow') line(group, [point(0, h * .55), mounts[0].position.clone()], true);
      else line(group, [point(-w * .65, mounts[0].position.y), point(w * .65, mounts[0].position.y)]);
    }
  }
  const rest = mounts.map(mount => mount.position.clone());
  const anchorMotion = new AnchorMotion(); anchorMotion.reset(rest[0]);
  const orientations = mounts.map(mount => mount.quaternion.clone());
  const scaleOf = (i: number) => compositionScale(format, strands[i]);
  if (id === 'grow') {
    rig.roots[0].add(rig.tassels[0].base);
    rig.tassels[0].base.position.set(0, -(44 + pieceHeight(strands[0].pieces[0]) + 14) * scaleOf(0), 0);
  }
  const tailTarget = new THREE.Vector3(), faceQuaternion = new THREE.Quaternion(), rootQuaternion = new THREE.Quaternion();
  const ringAxis = new THREE.Vector3(0, 1, id === 'depth' ? -.24 : 0).normalize();
  const inverseOrbit = new THREE.Quaternion();
  const radius = new THREE.Vector3(), tangent = new THREE.Vector3(), supportAcceleration = new THREE.Vector3();
  const supportHeading = new THREE.Quaternion();
  const supportForces: SupportForce[] = mounts.map(() => ({ pitch: 0, roll: 0, load: 1 }));
  const previousMounts = mounts.map(() => new THREE.Vector3());
  const previousVelocities = mounts.map(() => new THREE.Vector3());
  const measuredVelocity = new THREE.Vector3();
  let sampledSupports = false;
  let interaction = 0, interactionV = 0;
  function interact(dx: number) { interactionV = THREE.MathUtils.clamp(interactionV + dx * .008, -2, 2); rig.push(0, 0, dx * .002); }
  function update(time: number, dt: number, wind: number, motion: Motion, _variation: number, rotation = 1, spread = 100) {
    const physics = getPhysics();
    const strength = wind / 100;
    let localWind = wind * .62;
    // The light tail follows the last visible form, including during its growth.
    if (id === 'grow') rig.tassels[0].index = Math.max(0, BIRTHS.filter(birth => time >= birth).length - 1);
    const epsilon = .01;
    const acceleration = id === 'entrance' ? (entranceX(time + epsilon, w) - 2 * entranceX(time, w) + entranceX(time - epsilon, w)) / (epsilon * epsilon) : 0;
    if (ring) {
      const target = rotation * (.055 + Math.sin(time * .29) * .023 + Math.sin(time * .83) * .009);
      const previousVelocity = angularVelocity;
      angularVelocity += (target - angularVelocity) * (1 - Math.exp(-dt * .45));
      const angularAcceleration = dt > 0 ? (angularVelocity - previousVelocity) / dt : 0;
      spin += angularVelocity * dt;
      if (id === 'depth') {
        // Spin within the support plane. Its normal, and therefore the chosen view, stays fixed.
        group.quaternion.setFromAxisAngle(ringAxis, spin);
      } else group.rotation.y = spin;
      if (id !== 'below') {
        inverseOrbit.copy(group.quaternion).invert();
        mounts.forEach((mount, i) => {
          // A moving suspension point carries the cord around, without twisting it
          // through a full turn. Wind and the facing spring turn the paper freely.
          mount.quaternion.copy(inverseOrbit).multiply(orientations[i]);
        });
      }
      mounts.forEach((_, i) => {
        radius.copy(rest[i]).applyQuaternion(group.quaternion);
        tangent.crossVectors(ringAxis, radius);
        // a = α × r + ω × (ω × r). Both terms act even in still air.
        const outwardStrength = id === 'below' ? THREE.MathUtils.clamp(spread, 0, 200) / 100 : 1;
        supportAcceleration.crossVectors(ringAxis, tangent).multiplyScalar(angularVelocity ** 2 * outwardStrength)
          .addScaledVector(tangent, angularAcceleration);
        // Effective gravity: g - a_support. The overhead view keeps its heading
        // on the rotating ring; the other views keep the cord untwisted.
        supportHeading.copy(orientations[i]);
        if (id === 'below') supportHeading.premultiply(group.quaternion);
        supportForces[i] = supportForce(supportAcceleration, supportHeading, d, physics);
      });
    }
    if (id === 'playground') {
      anchorMotion.step(dt); mounts[0].position.copy(anchorMotion.position);
      supportForces[0] = supportForce(anchorMotion.acceleration, orientations[0], d, physics);
    }
    if (id === 'entrance') {
      carrier!.position.x = entranceX(time, w);
      supportAcceleration.set(acceleration, 0, 0);
      supportForces[0] = supportForce(supportAcceleration, orientations[0], d, physics);
    }
    if (dt) { interactionV += (-interaction * 2.8 - interactionV * 1.2) * dt; interaction += interactionV * dt; }
    if (id === 'balance') beams.forEach((beam, i) => {
      beam.rotation.z = Math.sin(time * (.31 + i * .055) + i * 1.3) * .045 * strength + interaction * (i === 0 ? .18 : i === 1 ? 1 : -.7);
      beam.rotation.y = Math.sin(time * .17 + i) * .22 * strength + interaction * .5;
    });
    if (id === 'balance') {
      group.updateMatrixWorld(true);
      mounts.forEach((mount, i) => {
        mount.getWorldPosition(radius);
        if (dt > 0 && sampledSupports) {
          measuredVelocity.subVectors(radius, previousMounts[i]).divideScalar(dt);
          supportAcceleration.subVectors(measuredVelocity, previousVelocities[i]).divideScalar(dt).clampLength(0, d * 10);
          supportForces[i] = supportForce(supportAcceleration, mount.getWorldQuaternion(supportHeading), d, physics);
          previousVelocities[i].copy(measuredVelocity);
        }
        if (dt > 0 || !sampledSupports) previousMounts[i].copy(radius);
      });
      if (dt > 0) sampledSupports = true;
    }
    // Every support drives the same coupled chain. No prescribed per-link angles.
    rig.step(time, dt, id === 'entrance' ? localWind * .08 : localWind, motion, strand => supportForces[strand]);
    rig.cards.forEach((card, i) => {
      if (id !== 'grow') return;
      const u = clamp((time - BIRTHS[card.joint]) / .48);
      const reveal = card.joint === 0 ? 1 : ease(u);
      rig.faces[i].visible = reveal > 0;
      rig.faces[i].scale.setScalar(.65 + reveal * .35);
      // A newly attached form drops onto its fixed-length link, then recoils.
      const age = Math.max(0, time - BIRTHS[card.joint]);
      rig.pivots[i].position.y += card.joint ? 24 * scaleOf(0) * Math.exp(-age * 4.5) * Math.cos(age * 13) : 0;
      rig.faces[i].userData.reveal = reveal;
    });
    if (id === 'grow') {
      let tug = 0;
      BIRTHS.slice(1).forEach(birth => {
        const age = time - birth;
        if (age >= 0) tug += 42 * Math.exp(-age * 3.8) * Math.sin(age * 12);
      });
      rig.pivots[0].position.y -= tug;
      const count = BIRTHS.filter(birth => time >= birth).length;
      if (count > visibleCount && dt && previousTime < time) {
        const piece = strands[0].pieces[count - 1];
        rig.push(0, .3 * piece.size, (count % 2 ? 1 : -1) * 1.3 * piece.size);
        const arriving = count - 1;
        rig.states[arriving].rollV += (count % 2 ? -1 : 1) * 1.9 * piece.size;
      }
      visibleCount = count;
      const last = Math.max(0, count - 1), face = rig.faces[last];
      group.updateMatrixWorld(true);
      tailTarget.set(0, -(pieceHeight(strands[0].pieces[last]) + 14) * scaleOf(0), 0);
      face.localToWorld(tailTarget); rig.roots[0].worldToLocal(tailTarget);
      rig.tassels[0].base.position.lerp(tailTarget, dt ? 1 - Math.exp(-dt * 14) : time === 0 ? 1 : 0);
      face.getWorldQuaternion(faceQuaternion); rig.roots[0].getWorldQuaternion(rootQuaternion);
      rig.tassels[0].base.quaternion.copy(rootQuaternion.invert().multiply(faceQuaternion));
    }
    previousTime = time;
  }
  function reset() {
    rig.reset(); interaction = 0; interactionV = 0; spin = 0; angularVelocity = 0; visibleCount = 1; previousTime = 0;
    group.rotation.set(0, 0, 0);
    mounts.forEach((mount, i) => { mount.position.copy(rest[i]); mount.quaternion.copy(orientations[i]); });
    anchorMotion.reset(rest[0]); sampledSupports = false;
    previousVelocities.forEach(velocity => velocity.set(0, 0, 0));
    supportForces.forEach(force => { force.pitch = 0; force.roll = 0; force.load = 1; });
    update(0, 0, 0, 'breeze', rise);
  }
  const lookAt = new THREE.Vector3(0, id === 'oblique' ? -h * .02 : 0, 0);
  function dragAnchor(position: THREE.Vector3) {
    if (id !== 'playground') return;
    anchorMotion.target.set(THREE.MathUtils.clamp(position.x, -w * .34, w * .34), THREE.MathUtils.clamp(position.y, h * .06, h * .42), THREE.MathUtils.clamp(position.z, -d * .25, d * .25));
  }
  return { id, strands, sources, rig, group, mounts, supports, carrier, scaleOf, update, reset, interact, dragAnchor, lookAt, focus: id === 'depth' || id === 'close' };
}
