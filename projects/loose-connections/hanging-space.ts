import * as THREE from 'three';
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

/** Invisible, fixed-length links share their parents' rotation, like a hanging mobile. */
export function createHangingRig(format: Format, strands: Strand[], rise: number) {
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
  function step(time: number, dt: number, wind: number, motion: Motion, drive?: (strand: number, joint: number) => { roll?: number; pitch?: number }, dynamics?: { damping: number; stiffness: number }) {
    roots.forEach((root, i) => {
      const state = rootStates[i];
      const target = windBellAngles(time, i, -1, wind, motion);
      const force = drive?.(i, -1);
      target.roll += force?.roll ?? 0; target.pitch += force?.pitch ?? 0;
      stepWindBell(state, target, dt, -1, false, dynamics?.damping, dynamics?.stiffness);
      root.rotation.set(state.pitch, 0, state.roll, 'YXZ');
    });
    cards.forEach((card, i) => {
      const state = states[i];
      const target = windBellAngles(time, card.strandIndex, card.joint, wind, motion);
      const force = drive?.(card.strandIndex, card.joint);
      target.roll += force?.roll ?? 0; target.pitch += force?.pitch ?? 0;
      stepWindBell(state, target, dt, card.joint, false, dynamics?.damping, dynamics?.stiffness);
      pivots[i].rotation.set(state.pitch, 0, state.roll, 'YXZ');
      faces[i].rotation.y = state.yaw;
    });
    tassels.forEach((tassel, strand) => {
      const strength = Math.max(0, Math.min(100, wind)) / 100;
      const body = states[tassel.index];
      tassel.joints.forEach((joint, j) => {
        const delayed = time - j * .055;
        const target = {
          pitch: strength * .04 * Math.sin(delayed * 1.73 + strand * 1.37) - body.pitchV * .55,
          roll: strength * .055 * (Math.sin(delayed * 1.9 + strand * 1.37) * .75 + Math.sin(delayed * 2.71 + strand) * .25) - body.rollV * .7,
          yaw: 0,
        };
        const state = tassel.states[j];
        stepWindBell(state, target, dt, j, true);
        joint.rotation.set(state.pitch, 0, state.roll, 'YXZ');
      });
    });
  }
  place(rise);
  function reset() {
    [...rootStates, ...states, ...tassels.flatMap(tail => tail.states)].forEach(state => Object.assign(state, restingBell()));
    step(0, 0, 0, 'breeze');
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
  return { cards, roots, pivots, faces, states, tassels, place, step, reset, push };
}
