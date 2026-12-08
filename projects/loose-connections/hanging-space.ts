import * as THREE from 'three';
import { CordInteraction } from './hanging/CordInteraction';
import { DEFAULT_PHYSICS, type PhysicsSettings } from './hanging/physics';
import { FORMATS, compositionScale, hangingBaseY, hangingX, pieceHeight, type Format, type Motion, type Strand } from './score';

/** Resting composition and virtual link lengths, independent of the wind. */
export function hangingCards(format: Format, strands: Strand[], rise: number) {
  const { width, height } = FORMATS[format];
  return strands.flatMap((strand, strandIndex) => {
    const scale = compositionScale(format, strand);
    const x = hangingX(width, strandIndex, strands.length);
    let previousY = hangingBaseY(x, width, height, rise);
    let y = previousY + 44 * scale;
    return strand.pieces.map((piece, joint) => {
      const card = { piece, strandIndex, joint, x, y, linkLength: y - previousY, scale: scale * piece.size };
      previousY = y;
      y += (pieceHeight(piece) + 14) * scale;
      return card;
    });
  });
}

/** Local joint turns accumulate down an invisible chain; yaw only turns the graphic. */
export function windBellAngles(time: number, strand: number, joint: number, wind: number, motion: Motion) {
  const strength = Math.max(0, Math.min(100, wind)) / 100;
  const phase = strand * 1.37;
  const delayed = time - Math.max(0, joint + 1) * .18;
  const rate = motion === 'breathe' ? .4 : motion === 'wave' ? .78 : .68;
  const air = Math.sin(delayed * rate + phase) * .72 + Math.sin(delayed * .31 + phase * .7) * .28;
  const flutter = Math.sin(delayed * .91 + phase + joint * .2);
  return {
    pitch: strength * (joint < 0 ? .13 : .075) * (air * .75 + flutter * .25),
    yaw: joint < 0 ? 0 : strength * .9 * (air * .43 + Math.sin(delayed * .61 + phase + joint * .32 + .8) * .57),
    roll: strength * (joint < 0 ? .105 : .06) * air,
  };
}

export const restingBell = () => ({ pitch: 0, yaw: 0, roll: 0, pitchV: 0, yawV: 0, rollV: 0 });

/** A damped joint; small integration steps also keep the fastest tempo stable. */
export function stepWindBell(state: ReturnType<typeof restingBell>, target: ReturnType<typeof windBellAngles>, dt: number, joint: number, light = false, dampingRatio = light ? .32 : .78, stiffnessScale = 1) {
  const stiffness = (light ? 24 : joint < 0 ? 8 : 9 - Math.min(joint, 5) * .6) * stiffnessScale;
  const damping = 2 * Math.sqrt(stiffness) * dampingRatio;
  const steps = Math.max(1, Math.ceil(dt * 120));
  const step = dt / steps;
  for (let i = 0; i < steps; i++) for (const axis of ['pitch', 'yaw', 'roll'] as const) {
    const velocity = `${axis}V` as const;
    state[velocity] += ((target[axis] - state[axis]) * stiffness - state[velocity] * damping) * step;
    state[axis] += state[velocity] * step;
  }
}

/** Invisible links share their parents' rotation, with optional shared cord stretch. */
export function createHangingRig(format: Format, strands: Strand[], rise: number, getPhysics: () => PhysicsSettings = () => DEFAULT_PHYSICS) {
  const { width, height } = FORMATS[format];
  const cards = hangingCards(format, strands, rise);
  const roots = strands.map(() => new THREE.Group());
  const tails = [...roots];
  const faces: THREE.Group[] = [];
  const pivots = cards.map(card => {
    const pivot = new THREE.Group();
    pivot.position.y = -card.linkLength;
    tails[card.strandIndex].add(pivot);
    tails[card.strandIndex] = pivot;
    const face = new THREE.Group();
    pivot.add(face);
    faces.push(face);
    return pivot;
  });
  const rootStates = roots.map(restingBell);
  const states = cards.map(restingBell);
  const extensions = cards.map(() => ({ position: 0, velocity: 0 }));
  const strandIndices = strands.map((_, strand) => cards.flatMap((card, i) => card.strandIndex === strand ? [i] : []));
  const interactions = strandIndices.map(indices => new CordInteraction(
    indices.map(i => cards[i].linkLength), indices.map(i => cards[i].piece.size ** 2), Math.min(width, height) * .7,
  ));
  const pluckDirection = new THREE.Vector3(), viewQuaternion = new THREE.Quaternion(), mountInverse = new THREE.Quaternion();
  const tassels = strands.map((strand, strandIndex) => {
    const scale = compositionScale(format, strand);
    const index = cards.reduce((last, card, i) => card.strandIndex === strandIndex ? i : last, -1);
    const base = new THREE.Group();
    base.position.y = -(pieceHeight(strand.pieces[strand.pieces.length - 1]) + 14) * scale;
    faces[index].add(base);
    let parent = base;
    const joints = Array.from({ length: 6 }, (_, j) => {
      const joint = new THREE.Group();
      joint.position.y = j === 0 ? 0 : -9 * scale;
      parent.add(joint); parent = joint;
      return joint;
    });
    const tip = new THREE.Group();
    tip.position.y = -9 * scale;
    parent.add(tip);
    return { base, joints, tip, states: joints.map(restingBell), scale, index };
  });
  function place(rise: number) {
    roots.forEach((root, i) => {
      const x = hangingX(width, i, roots.length);
      root.position.set(x - width / 2, height / 2 - hangingBaseY(x, width, height, rise), Math.sin(x / width * Math.PI) * 14);
    });
  }
  function step(time: number, dt: number, wind: number, motion: Motion, drive?: (strand: number, joint: number) => { roll?: number; pitch?: number; load?: number }) {
    const physics = getPhysics();
    const stiffness = .75 * physics.stiffness * physics.gravity;
    roots.forEach((root, i) => {
      const state = rootStates[i];
      const target = windBellAngles(time, i, -1, wind, motion);
      stepWindBell(state, target, dt, -1, false, physics.damping, stiffness);
      root.rotation.set(state.pitch, 0, state.roll, 'YXZ');
    });
    cards.forEach((card, i) => {
      const state = states[i];
      const target = windBellAngles(time, card.strandIndex, card.joint, wind, motion);
      const force = drive?.(card.strandIndex, card.joint);
      stepWindBell(state, target, dt, card.joint, false, physics.damping, stiffness);
      const extension = extensions[i], targetExtension = physics.elasticity / 100 * Math.min(3, force?.load ?? 1);
      const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
      for (let j = 0; j < steps; j++) {
        extension.velocity += ((targetExtension - extension.position) * 24 * physics.stiffness - extension.velocity * 2 * Math.sqrt(24 * physics.stiffness) * physics.damping) * h;
        extension.position += extension.velocity * h;
      }
      pivotLength(i, extension.position);
      pivots[i].rotation.set(state.pitch, 0, state.roll, 'YXZ');
      faces[i].rotation.y = state.yaw;
    });
    interactions.forEach((cord, strand) => {
      const support = drive?.(strand, -1);
      cord.step(dt, physics.gravity * physics.stiffness, physics.damping / .5, { pitch: support?.pitch ?? 0, roll: support?.roll ?? 0 });
      roots[strand].rotateX(cord.pitch[0]); roots[strand].rotateZ(cord.roll[0]);
      strandIndices[strand].forEach((index, joint) => {
        if (joint + 1 >= cord.pitch.length) return;
        pivots[index].rotateX(cord.pitch[joint + 1] - cord.pitch[joint]);
        pivots[index].rotateZ(cord.roll[joint + 1] - cord.roll[joint]);
      });
    });
    tassels.forEach((tassel, strand) => {
      const strength = Math.max(0, Math.min(100, wind)) / 100;
      const body = states[tassel.index];
      const cord = interactions[strand];
      const node = cards[tassel.index].joint;
      const pitchV = body.pitchV + cord.pitchV[node], rollV = body.rollV + cord.rollV[node];
      const speed = Math.hypot(pitchV, rollV);
      // The tail already inherits the last form's motion. Share one bounded bend
      // across its links; applying the full pluck to each link coils the tail up.
      const bend = .65 * Math.tanh(speed * .65) / Math.max(speed, 1e-9) / tassel.joints.length;
      tassel.joints.forEach((joint, j) => {
        const delayed = time - j * .055;
        const target = {
          pitch: strength * .04 * Math.sin(delayed * 1.73 + strand * 1.37) - pitchV * bend,
          roll: strength * .055 * (Math.sin(delayed * 1.9 + strand * 1.37) * .75 + Math.sin(delayed * 2.71 + strand) * .25) - rollV * bend,
          yaw: 0,
        };
        const state = tassel.states[j];
        stepWindBell(state, target, dt, j, true, physics.tailDamping, physics.stiffness * physics.gravity);
        joint.rotation.set(state.pitch, 0, state.roll, 'YXZ');
      });
    });
  }
  place(rise);
  function pivotLength(index: number, extension: number) {
    pivots[index].position.y = -cards[index].linkLength * (1 + Math.max(0, Math.min(.6, extension)));
  }
  function reset() {
    interactions.forEach(cord => cord.reset());
    [...rootStates, ...states, ...tassels.flatMap(tail => tail.states)].forEach(state => Object.assign(state, restingBell()));
    extensions.forEach(state => { state.position = 0; state.velocity = 0; });
    step(0, 0, 0, 'breeze');
  }
  function pluck(index: number, pitch: number, roll: number) {
    const card = cards[index], cord = interactions[card.strandIndex];
    const inertia = getPhysics().inertia;
    cord.pluck(card.joint, pitch * inertia, roll * inertia);
  }
  function pluckFromView(index: number, dx: number, dy: number, camera: THREE.Camera) {
    pluckDirection.set(dx, -dy, 0).applyQuaternion(camera.getWorldQuaternion(viewQuaternion));
    const mount = roots[cards[index].strandIndex].parent;
    if (mount) pluckDirection.applyQuaternion(mount.getWorldQuaternion(mountInverse).invert());
    pluck(index, -pluckDirection.z * .035, pluckDirection.x * .035);
  }
  function push(strand: number, pitch: number, roll: number) {
    rootStates[strand].pitchV += pitch;
    rootStates[strand].rollV += roll;
    cards.forEach((card, i) => {
      if (card.strandIndex === strand) {
        states[i].pitchV += pitch * .3 / (card.joint + 1);
        states[i].rollV += roll * .3 / (card.joint + 1);
      }
    });
  }
  return { cards, roots, pivots, faces, states, tassels, place, step, reset, push, pluck, pluckFromView };
}
