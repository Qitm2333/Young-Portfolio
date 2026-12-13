import * as THREE from 'three';
import { createHangingRig } from '../hanging-space';
import { FORMATS, compositionScale, type Format, type Motion, type Strand } from '../score';
import { AnchorMotion, DEFAULT_PHYSICS, type PhysicsSettings } from './physics';
import { addRadialWind, sampleWind, type WindSampler } from './WindField';
import { willowComposition } from './willow';
import { addDistanceFringe, outerPins } from './DistanceFringe';
import { createWillowWind, WILLOW_WARMUP_SECONDS } from './WillowWind';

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
  { number: '10', id: 'willow', zh: '柳枝', en: 'Willow', note: ['长长的线，小小的形状。一阵风，沿着枝梢走。', 'Long threads, small forms. A breeze travels down to the tips.'] },
] as const;
export type HangingVariation = typeof HANGING_VARIATIONS[number]['id'];
export type NewVariation = Exclude<HangingVariation, 'original'>;
export const initialVariation = (id: string | null): HangingVariation => HANGING_VARIATIONS.find(item => item.id === id)?.id ?? 'original';
export type StudySettings = { angle: number; focus: number; depth: number; mist: number; rotation: number; facing: number; nearBlur: boolean; growthRate: number };
export const DEFAULT_SETTINGS: StudySettings = { angle: 17, focus: 150, depth: 65, mist: 40, rotation: 1, facing: 70, nearBlur: true, growthRate: 1 };
export function defaultSettings(variation: HangingVariation): StudySettings {
  if (variation === 'depth') return { ...DEFAULT_SETTINGS, focus: 255, depth: 9, mist: 81, rotation: 8, facing: 25 };
  if (variation === 'below') return { ...DEFAULT_SETTINGS, rotation: 2.4 };
  if (variation === 'oblique') return { ...DEFAULT_SETTINGS, rotation: 2 };
  return { ...DEFAULT_SETTINGS, focus: variation === 'close' ? 50 : DEFAULT_SETTINGS.focus, depth: variation === 'close' ? 38 : DEFAULT_SETTINGS.depth };
}
export const defaultWind = (variation: HangingVariation) => ({ playground: 0, original: 100, depth: 60, below: 65, oblique: 65, balance: 70, close: 60, grow: 65, entrance: 50, willow: 100 })[variation];
export const DURATION = 24;
export const BIRTHS = [0, 3.2, 6.6, 10.2, 14];
export const growthBirth = (index: number) => BIRTHS[index] ?? BIRTHS.at(-1)! + (index - BIRTHS.length + 1) * 3.8;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const u = clamp(x); return u * u * u * (u * (u * 6 - 15) + 10); };
export const entranceX = (time: number, width: number) => (ease((time - .7) / 4.6) - 1) * width * .85;
export type Support = { parent: THREE.Object3D; points: THREE.Vector3[]; closed?: boolean; fine?: boolean };

/** Each study changes the suspension or viewpoint, while sharing world-space rope physics. */
export function createVariation(id: NewVariation, format: Format, source: Strand[], rise: number, getPhysics: () => PhysicsSettings = () => DEFAULT_PHYSICS, levelRings = false, layoutMode?: 'motion' | 'distance' | 'willow-depth') {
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
  const willow = id === 'willow' ? willowComposition(format, source, layoutMode === 'willow-depth') : undefined;
  if (willow) { strands.push(...willow.strands); sources.push(...willow.sources); }
  else if (ring) for (let i = 0; i < (id === 'below' ? 14 : outerPins); i++) take(i, id === 'depth' || layoutMode === 'motion' ? undefined : 4);
  else if (id === 'balance') for (let i = 0; i < 4; i++) take(i, 3);
  else if (id === 'grow' || id === 'entrance' || id === 'playground') take(0);
  else for (let i = 0; i < 4; i++) take(i, 3);
  const growthForms = source.flatMap(strand => strand.pieces).map(piece => ({ ...piece }));
  if (id === 'grow') strands[0].pieces = [growthForms[0]];
  const fringe = id === 'depth' && layoutMode === 'distance';
  const layout = fringe ? addDistanceFringe(strands, sources, format) : willow?.layout;
  const rig = createHangingRig(format, strands, rise, getPhysics, layout);
  if (id === 'grow') rig.setElasticSupport(0, true);
  const growth = { age: 0, count: 1, retired: 0, cameraY: 0, cameraV: 0 };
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
  let spin = 0, angularVelocity = 0;

  if (willow) {
    willow.mounts.forEach((pose, i) => {
      mounts[i].position.set(pose.x, pose.y, pose.z);
      mounts[i].rotation.y = pose.yaw;
    });
  } else if (id === 'below') {
    // Both rings are horizontal; every cord's rest direction is world gravity.
    for (let circle = 0; circle < 2; circle++) {
      const raised = circle === 1 && !levelRings;
      const y = h * (raised ? .13 : .045);
      // Preserve the inner hoop's apparent radius when lowering it toward the camera.
      const radius = d * (circle ? (levelRings ? .121 : .135) : .275);
      const count = circle ? 6 : 8, first = circle ? 8 : 0;
      for (let j = 0; j < count; j++) {
        const angle = j / count * Math.PI * 2 + (circle ? Math.PI / 6 : 0);
        const mount = mounts[first + j];
        mount.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        mount.rotation.y = Math.PI / 2 - angle;
        mount.scale.setScalar(raised ? .92 : .84);
      }
      line(group, Array.from({ length: 97 }, (_, i) => {
        const angle = i / 96 * Math.PI * 2; return point(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      }), false, true);
    }
  } else if (ring) {
    const rx = (id === 'depth' ? d * .305 : w * .285), rz = id === 'depth' ? rx / Math.sqrt(1 + .24 ** 2) : d * .245;
    group.position.y = baseline;
    function hoop(first: number, count: number, radius: number, phase: number) {
      for (let j = 0; j < count; j++) {
        const mount = mounts[first + j];
        const angle = j / count * Math.PI * 2 + phase;
        mount.position.set(Math.cos(angle) * rx, Math.sin(angle) * rz * .24, Math.sin(angle) * rz).multiplyScalar(radius);
        mount.scale.setScalar(id === 'oblique' ? .94 : .96);
        mount.rotation.y = id === 'oblique' ? angle : Math.cos(angle) * .17;
      }
      line(group, Array.from({ length: 97 }, (_, i) => {
        const a = i / 96 * Math.PI * 2;
        return point(Math.cos(a) * rx, Math.sin(a) * rz * .24, Math.sin(a) * rz).multiplyScalar(radius);
      }), false, true);
    }
    hoop(0, outerPins, 1, Math.PI / 8);
    if (fringe) hoop(outerPins, mounts.length - outerPins, .55, Math.PI / 10);
  } else if (id === 'balance') {
    group.position.y = h * .22;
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
        mounts[index].scale.setScalar(index === 0 ? 1.22 : index === 2 ? 1.04 : .9);
      }
    }
  } else if (id === 'close') {
    const positions = [[-.38, .26, 285, 2.05], [-.1, .18, 25, 1.24], [.22, .08, 80, 1.36], [.4, .25, -220, .9]];
    positions.forEach(([x, y, z, scale], i) => { mounts[i].position.set(x * w, y * h, z); mounts[i].scale.setScalar(scale); });
    line(group, [point(-w * .7, h * .3, 285), ...mounts.map(mount => mount.position.clone()), point(w * .6, h * .24, -220)]);
  } else {
    mounts[0].position.set(0, h * (format === 'portrait' ? .31 : .35), 0);
    mounts[0].scale.setScalar(format === 'portrait' ? 1.52 : 1.22);
    if (id === 'entrance') {
      carrier!.add(mounts[0]);
      carrier!.position.x = entranceX(0, w);
      line(carrier!, [point(-w * .85, mounts[0].position.y), point(w * .85, mounts[0].position.y)]);
    } else {
      if (id === 'playground') { /* The anchor itself is the movable support. */ }
      else if (id === 'grow') { /* The upper tether follows the elastic attachment. */ }
      else line(group, [point(-w * .65, mounts[0].position.y), point(w * .65, mounts[0].position.y)]);
    }
  }
  const rest = mounts.map(mount => mount.position.clone());
  const anchorMotion = new AnchorMotion(); anchorMotion.reset(rest[0]);
  const orientations = mounts.map(mount => mount.quaternion.clone());
  const fixedScales = layout?.scales ?? strands.map(strand => compositionScale(format, strand));
  const scaleOf = (i: number) => fixedScales[i];
  const ringAxis = new THREE.Vector3(0, 1, id === 'depth' ? -.24 : 0).normalize();
  const inverseOrbit = new THREE.Quaternion();
  const center = new THREE.Vector3();
  let radialStrength = 0;
  const radialAir: WindSampler = (position, _time, target) => addRadialWind(position, center, d, angularVelocity, radialStrength, getPhysics().windRadial / 100, target);
  const localWillowWind = willow ? createWillowWind(d) : undefined;
  let willowMotion: Motion = 'breeze';
  const willowAir: WindSampler = (position, time, target) => localWillowWind!(position, time, radialStrength, willowMotion, getPhysics(), target);
  const beamMotion = beams.map(() => ({ roll: 0, yaw: 0, rollV: 0, yawV: 0 }));
  const air = new THREE.Vector3(), beamPoint = new THREE.Vector3();
  function interact(dx: number) {
    beamMotion.forEach((state, i) => { state.rollV += dx * .0015 * (i === 0 ? .3 : i === 1 ? 1 : -.7); state.yawV += dx * .0008; });
  }
  function update(time: number, dt: number, wind: number, motion: Motion, _variation: number, rotation = 1, growthRate = 1, spinResponse = .65) {
    if (id === 'grow' && dt > 0) {
      growth.age += dt * growthRate;
      while (growth.age + 1e-9 >= growthBirth(growth.count)) {
        rig.append(growthForms[growth.count % growthForms.length]); growth.count++;
      }
      // Retiring a form promotes its displaced position into the next support.
      // Gently return that offscreen support to the original axis, so wind
      // keeps bending the cord without accumulating a permanent sideways drift.
      const recenter = Math.exp(-dt * .7);
      rig.roots[0].position.x *= recenter;
      rig.roots[0].position.z *= recenter;
    }
    if (ring) {
      const target = rotation * .065, response = -Math.expm1(-dt * spinResponse);
      spin += target * dt + (angularVelocity - target) * response / spinResponse;
      angularVelocity += (target - angularVelocity) * response;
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
    }
    if (id === 'playground') {
      anchorMotion.step(dt); mounts[0].position.copy(anchorMotion.position);
    }
    if (id === 'entrance') carrier!.position.x = entranceX(time, w);
    if (id === 'balance' && dt > 0) beams.forEach((beam, i) => {
      // The support responds to the same spatial air field as its hanging cords.
      // Joint momentum remains after a swipe or after the wind switches off.
      const state = beamMotion[i], physics = getPhysics();
      beam.getWorldPosition(beamPoint);
      sampleWind(beamPoint, time - dt / 2, d, wind / 100, motion, physics, air);
      const steps = Math.ceil(dt * 120), h = dt / steps;
      for (let j = 0; j < steps; j++) {
        state.rollV += (air.x / d * .35 / physics.inertia - state.roll * 2.8 * physics.gravity) * h;
        state.yawV += (air.z / d * .6 / physics.inertia - state.yaw * .85) * h;
        const decay = Math.exp(-(physics.damping + .4) * h);
        state.rollV *= decay; state.yawV *= decay;
        state.roll += state.rollV * h; state.yaw += state.yawV * h;
      }
      beam.rotation.set(0, state.yaw, state.roll);
    });
    group.getWorldPosition(center);
    radialStrength = wind / 100;
    willowMotion = motion;
    rig.step(time, dt, wind, motion, id === 'below' ? radialAir : willow ? willowAir : undefined);
    if (id === 'grow' && dt > 0) {
      const rope = rig.ropes[0]!, bottom = rope.particles[rope.bodies.at(-1)!.bottom].position;
      const target = Math.min(0, bottom.y + h * .16);
      // A faster critically damped follow: ease into each descent, then settle
      // before the next form arrives without adding a second camera bounce.
      const response = 7, offset = growth.cameraY - target;
      const momentum = growth.cameraV + response * offset;
      const decay = Math.exp(-response * dt);
      growth.cameraY = target + (offset + momentum * dt) * decay;
      growth.cameraV = (growth.cameraV - response * momentum * dt) * decay;
      if (rig.cards.length > 14 && rope.particles[rope.bodies[1].bottom].position.y > growth.cameraY + h * .65) {
        rig.retireFirst(); growth.retired++;
        rig.step(time, 0, wind, motion);
      }
    }
  }
  function reset() {
    if (id === 'grow') {
      rig.resetGrowth(growthForms[0]);
      Object.assign(growth, { age: 0, count: 1, retired: 0, cameraY: 0, cameraV: 0 });
    }
    rig.reset(); spin = 0; angularVelocity = 0;
    group.rotation.set(0, 0, 0);
    mounts.forEach((mount, i) => { mount.position.copy(rest[i]); mount.quaternion.copy(orientations[i]); });
    anchorMotion.reset(rest[0]);
    if (carrier) carrier.position.x = entranceX(0, w);
    beams.forEach(beam => beam.rotation.set(0, 0, 0));
    beamMotion.forEach(state => { state.roll = state.yaw = state.rollV = state.yawV = 0; });
    update(0, 0, 0, 'breeze', rise);
  }
  function warmup(wind: number, motion: Motion) {
    if (!willow) return;
    // Evolve real rope positions AND velocities before the first visible frame.
    // Negative simulation time joins playback at zero without a wind-phase jump.
    const frames = WILLOW_WARMUP_SECONDS * 60;
    for (let frame = 1; frame <= frames; frame++) {
      update((frame - frames) / 60, 1 / 60, wind, motion, rise);
    }
  }
  const lookAt = new THREE.Vector3(0, id === 'oblique' ? -h * .02 : 0, 0);
  function dragAnchor(position: THREE.Vector3) {
    if (id !== 'playground') return;
    anchorMotion.target.set(THREE.MathUtils.clamp(position.x, -w * .34, w * .34), THREE.MathUtils.clamp(position.y, h * .06, h * .42), THREE.MathUtils.clamp(position.z, -d * .25, d * .25));
  }
  return { id, strands, sources, rig, group, mounts, supports, carrier, scaleOf, update, reset, warmup, interact, dragAnchor, lookAt, growth, get angularVelocity() { return angularVelocity; }, focus: id === 'depth' || id === 'close' };
}
