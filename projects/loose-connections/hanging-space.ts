import * as THREE from 'three';
import { sampleWind, type WindSampler } from './hanging/WindField';
import { RopeSimulation } from './hanging/RopeSimulation';
import { DEFAULT_PHYSICS, type PhysicsSettings } from './hanging/physics';
import { FORMATS, compositionScale, hangingBaseY, hangingX, pieceHeight, type Format, type Motion, type Strand, type Piece } from './score';

export type HangingLayout = { scales?: number[]; gaps?: number[][] };

/** Resting composition and virtual link lengths, independent of the wind. */
export function hangingCards(format: Format, strands: Strand[], rise: number, layout: HangingLayout = {}) {
  const { width, height } = FORMATS[format];
  return strands.flatMap((strand, strandIndex) => {
    const scale = layout.scales?.[strandIndex] ?? compositionScale(format, strand);
    const gap = (joint: number) => layout.gaps?.[strandIndex]?.[joint] ?? (joint ? 14 : 44);
    const x = hangingX(width, strandIndex, strands.length);
    let previousY = hangingBaseY(x, width, height, rise);
    let y = previousY + gap(0) * scale;
    return strand.pieces.map((piece, joint) => {
      const card = { piece, strandIndex, joint, x, y, linkLength: y - previousY, scale: scale * piece.size };
      previousY = y;
      y += (pieceHeight(piece) + gap(joint + 1)) * scale;
      return card;
    });
  });
}

const restingBell = () => ({ pitch: 0, yaw: 0, roll: 0, pitchV: 0, yawV: 0, rollV: 0 });

/** World-space ropes carry rigid paper spans; the render hierarchy only follows them. */
export function createHangingRig(format: Format, strands: Strand[], rise: number, getPhysics: () => PhysicsSettings = () => DEFAULT_PHYSICS, layout: HangingLayout = {}) {
  const { width, height } = FORMATS[format], dimension = Math.min(width, height);
  const cards = hangingCards(format, strands, rise, layout);
  const scales = strands.map((strand, i) => layout.scales?.[i] ?? compositionScale(format, strand));
  const roots = strands.map(() => new THREE.Group()), parents = [...roots];
  const faces: THREE.Group[] = [];
  const pivots = cards.map(card => {
    const pivot = new THREE.Group(); pivot.position.y = -card.linkLength;
    parents[card.strandIndex].add(pivot); parents[card.strandIndex] = pivot;
    const face = new THREE.Group(); pivot.add(face); faces.push(face); return pivot;
  });
  const states = cards.map(restingBell);
  const indices = strands.map((_, strand) => cards.flatMap((card, i) => card.strandIndex === strand ? [i] : []));
  const counts = indices.map(list => list.length);
  const ropes: (RopeSimulation | undefined)[] = roots.map(() => undefined);
  const headings = roots.map(() => new THREE.Quaternion());
  const headingMotion = roots.map(() => ({ angle: 0, target: 0, velocity: 0 }));
  const elasticSupports = strands.map(() => false);
  const twists = cards.map(() => ({ angle: 0, velocity: 0 }));
  const tassels = strands.map((strand, strandIndex) => {
    const scale = scales[strandIndex], index = indices[strandIndex].at(-1)!;
    const base = new THREE.Group(); base.position.y = -(pieceHeight(cards[index].piece) + 14) * scale;
    faces[index].add(base);
    let parent = base;
    const joints = Array.from({ length: 6 }, (_, j) => {
      const joint = new THREE.Group(); joint.position.y = j ? -9 * scale : 0;
      parent.add(joint); parent = joint; return joint;
    });
    const tip = new THREE.Group(); tip.position.y = -9 * scale; parent.add(tip);
    return { base, joints, tip, states: joints.map(restingBell), scale, index };
  });
  const anchor = new THREE.Vector3(), scaleVector = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const direction = new THREE.Vector3(), quaternion = new THREE.Quaternion(), inverse = new THREE.Quaternion();
  const windVelocity = new THREE.Vector3(), impulse = new THREE.Vector3(), viewQuaternion = new THREE.Quaternion();
  const supportNormal = new THREE.Vector3(), supportQuaternion = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

  function supportHeading(root: THREE.Object3D) {
    root.getWorldQuaternion(supportQuaternion);
    supportNormal.set(0, 0, 1).applyQuaternion(supportQuaternion);
    return Math.atan2(supportNormal.x, supportNormal.z);
  }

  function turnHeading(strand: number, dt: number, physics: PhysicsSettings) {
    if (dt <= 0) return;
    const state = headingMotion[strand], raw = supportHeading(roots[strand]);
    const target = state.target + Math.atan2(Math.sin(raw - state.target), Math.cos(raw - state.target));
    const steps = Math.ceil(dt * 120), h = dt / steps;
    const stiffness = 7 / physics.inertia, damping = 1.4 * Math.sqrt(stiffness) + physics.damping * .5;
    for (let i = 1; i <= steps; i++) {
      const movingTarget = THREE.MathUtils.lerp(state.target, target, i / steps);
      state.velocity += (movingTarget - state.angle) * stiffness * h;
      state.velocity *= Math.exp(-damping * h);
      state.angle += state.velocity * h;
    }
    state.target = target;
    headings[strand].setFromAxisAngle(up, state.angle);
  }

  function build(strand: number) {
    const root = roots[strand], old = ropes[strand];
    root.updateWorldMatrix(true, false); root.getWorldPosition(anchor); root.getWorldScale(scaleVector);
    const scale = scales[strand] * scaleVector.x;
    const rope = new RopeSimulation(dimension, 4 * scale ** 2);
    if (!old) {
      const angle = supportHeading(root);
      Object.assign(headingMotion[strand], { angle, target: angle, velocity: 0 });
      headings[strand].setFromAxisAngle(up, angle);
    }
    rope.addParticle(anchor, 0, 0);
    function cord(from: number, length: number, steps: number, tail = false) {
      const list = [from];
      for (let j = 1; j <= steps; j++) {
        const start = rope.particles[from].position;
        const index = rope.addParticle(start.clone().addScaledVector(down, length * j / steps), .012 * scale ** 2, .001 * scale ** 2, false, tail);
        rope.connect(index - 1, index, length / steps, 'cord'); list.push(index);
        if (j > 1) rope.connect(index - 2, index, length * 2 / steps, 'bend');
      }
      return list;
    }
    let last = 0;
    for (let j = 0; j < counts[strand]; j++) {
      const card = cards[indices[strand][j]], bodyMass = card.piece.size ** 2 * scale ** 2;
      const gap = layout.gaps?.[strand]?.[j] ?? (j ? 14 : 44);
      const points = cord(last, gap * scale, j ? 2 : 3);
      if (!j) rope.head.push(...points.slice(1));
      const top = points.at(-1)!;
      Object.assign(rope.particles[top], { mass: bodyMass * .5, area: bodyMass * .12, paper: true });
      const bottom = rope.addParticle(rope.particles[top].position.clone().addScaledVector(down, pieceHeight(card.piece) * scale), bodyMass * .5, bodyMass * .12, true);
      rope.connect(top, bottom, pieceHeight(card.piece) * scale, 'paper'); rope.bodies.push({ top, bottom });
      if (old?.bodies[j]) {
        // Existing nodes retain their positions and momenta when a form is born.
        for (let i = last + 1; i <= bottom; i++) {
          rope.particles[i].position.copy(old.particles[i].position);
          rope.particles[i].previous.copy(old.particles[i].position);
          rope.particles[i].velocity.copy(old.particles[i].velocity);
        }
      }
      last = bottom;
    }
    const base = cord(last, 14 * scale, 2, true).at(-1)!;
    const tail = cord(base, 54 * scale, 6, true); rope.tail.push(...tail);
    const tip = rope.particles[tail.at(-1)!]; tip.mass = .065 * scale ** 2; tip.area = .0015 * scale ** 2; tip.endpoint = true;
    // Bending belongs to the continuous cord, including where it enters and
    // leaves a paper span. Previously only the short empty gaps resisted bending.
    const spans = rope.constraints.filter(constraint => constraint.kind !== 'bend');
    const existing = new Set(rope.constraints.filter(constraint => constraint.kind === 'bend').map(constraint => `${constraint.a}:${constraint.b}`));
    for (let i = 1; i < spans.length; i++) {
      const first = spans[i - 1], second = spans[i];
      if (!existing.has(`${first.a}:${second.b}`)) rope.connect(first.a, second.b, first.length + second.length, 'bend');
    }
    rope.reset(anchor); // Initialize the pin, then restore existing momentum.
    if (old) {
      rope.particles[0].position.copy(old.particles[0].position);
      rope.particles[0].velocity.copy(old.particles[0].velocity);
      const existing = old.bodies[Math.min(old.bodies.length, rope.bodies.length) - 1].bottom;
      for (let i = 1; i <= existing; i++) rope.particles[i].velocity.copy(old.particles[i].velocity);
      for (let j = old.bodies.length; j < rope.bodies.length; j++) {
        const body = rope.bodies[j], sign = j % 2 ? 1 : -1;
        const top = rope.particles[body.top], bottom = rope.particles[body.bottom];
        // The incoming form catches a short slack link. It arrives at full
        // size, tilted and moving down; the tension transfers its momentum.
        const preceding = rope.particles[rope.bodies[j - 1].bottom].position;
        const oldBottom = bottom.position.clone();
        // Give the new form a little more room to catch the bookmark below it.
        // The extra drop is small in space, but makes the pull read before the
        // cord's elastic response brings the chain back up.
        top.position.copy(preceding).add(new THREE.Vector3(sign * 2, -14, 0).multiplyScalar(scale));
        rope.particles[body.top - 1].position.lerpVectors(preceding, top.position, .5);
        bottom.position.copy(top.position).add(new THREE.Vector3(sign * .12, -Math.sqrt(1 - .12 ** 2), 0).multiplyScalar(pieceHeight(cards[indices[strand][j]].piece) * scale));
        const shift = bottom.position.clone().sub(oldBottom);
        for (let i = body.bottom + 1; i < rope.particles.length; i++) rope.particles[i].position.add(shift);
        top.velocity.set(sign * dimension * .012, -dimension * .85, 0);
        bottom.velocity.copy(top.velocity);
      }
    }
    ropes[strand] = rope;
    const tailVisual = tassels[strand]; tailVisual.index = indices[strand][counts[strand] - 1];
    faces[tailVisual.index].add(tailVisual.base);
    return rope;
  }
  function worldPose(object: THREE.Object3D, position: THREE.Vector3, orientation: THREE.Quaternion) {
    const parent = object.parent!; parent.updateWorldMatrix(true, false);
    object.position.copy(position); parent.worldToLocal(object.position);
    parent.getWorldQuaternion(inverse);
    object.quaternion.copy(inverse.invert().multiply(orientation));
    object.updateWorldMatrix(false, false);
  }
  function render(strand: number, dt: number, time: number, strength: number, motion: Motion) {
    const rope = ropes[strand]!;
    rope.bodies.forEach((body, joint) => {
      const index = indices[strand][joint], state = states[index], twist = twists[index];
      // Extra centerline flow acts through the particle drag, without imposing
      // a torsional moment. Mapping radial world-Z velocity to twist creates a
      // resonant once-per-orbit self-rotation even in perfectly steady air.
      sampleWind(rope.particles[body.top].position, time, dimension, strength, motion, getPhysics(), windVelocity);
      direction.subVectors(rope.particles[body.bottom].position, rope.particles[body.top].position).normalize();
      quaternion.setFromUnitVectors(down, direction).multiply(headings[strand]);
      const pitch = Math.atan2(-direction.z, -direction.y), roll = Math.atan2(direction.x, Math.hypot(direction.y, direction.z));
      if (dt > 0) {
        state.pitchV = Math.atan2(Math.sin(pitch - state.pitch), Math.cos(pitch - state.pitch)) / dt;
        state.rollV = Math.atan2(Math.sin(roll - state.roll), Math.cos(roll - state.roll)) / dt;
        // Paper twist is a torsional response to air, separate from rope bending.
        const mass = getPhysics().inertia, steps = Math.ceil(dt * 120), h = dt / steps;
        for (let i = 0; i < steps; i++) {
          twist.velocity += (windVelocity.z / dimension * .5 / mass - twist.angle * .65) * h;
          twist.velocity *= Math.exp(-getPhysics().damping * h); twist.angle += twist.velocity * h;
        }
      }
      state.pitch = pitch; state.roll = roll; state.yaw = twist.angle; state.yawV = twist.velocity;
      worldPose(pivots[index], rope.particles[body.top].position, quaternion);
      faces[index].rotation.y = twist.angle; faces[index].updateWorldMatrix(false, false);
    });
    indices[strand].forEach((index, joint) => { pivots[index].visible = joint < counts[strand]; });
    const tail = tassels[strand];
    worldPose(tail.base, rope.particles[rope.tail[0]].position, quaternion.identity());
    tail.joints.forEach((joint, j) => {
      const start = rope.particles[rope.tail[j]].position, end = rope.particles[rope.tail[j + 1]].position;
      direction.subVectors(end, start).normalize(); quaternion.setFromUnitVectors(down, direction);
      const state = tail.states[j], roll = Math.atan2(direction.x, Math.hypot(direction.y, direction.z));
      if (dt > 0) state.rollV = (roll - state.roll) / dt;
      state.roll = roll; state.pitch = Math.atan2(-direction.z, -direction.y);
      worldPose(joint, start, quaternion);
    });
    worldPose(tail.tip, rope.particles[rope.tail.at(-1)!].position, quaternion.identity());
  }
  function place(rise: number) {
    roots.forEach((root, i) => {
      const x = hangingX(width, i, roots.length);
      root.position.set(x - width / 2, height / 2 - hangingBaseY(x, width, height, rise), Math.sin(x / width * Math.PI) * 14);
    });
  }
  function step(time: number, dt: number, wind: number, motion: Motion, extraAir?: WindSampler) {
    const physics = getPhysics(), strength = wind / 100;
    const air: WindSampler = (position, at, target) => {
      sampleWind(position, at, dimension, strength, motion, physics, target);
      return extraAir ? extraAir(position, at, target) : target;
    };
    roots.forEach((root, strand) => {
      root.rotation.set(0, 0, 0); root.updateWorldMatrix(true, false);
      const rope = ropes[strand] ?? build(strand);
      // A turning attachment carries its torsional rest frame with it. Follow
      // with angular momentum instead of freezing the frame in world space or
      // locking each paper directly to the support's instantaneous rotation.
      turnHeading(strand, dt, physics);
      root.getWorldPosition(anchor);
      rope.step(dt, anchor, {
        gravity: dimension * .7 * physics.gravity, physics, time,
        wind: air, elasticSupport: elasticSupports[strand],
      });
      render(strand, dt, time, strength, motion);
    });
  }
  function setCount(strand: number, count: number) {
    const value = Math.max(1, Math.min(indices[strand].length, count));
    if (counts[strand] === value) return;
    counts[strand] = value;
    if (ropes[strand]) build(strand);
  }
  /** Growth keeps a bounded live section of one continuous bookmark. */
  function append(piece: Piece) {
    if (strands.length !== 1) throw new Error('Appending is reserved for the single growing bookmark.');
    const previous = cards.at(-1)!, scale = scales[0], joint = cards.length;
    strands[0].pieces.push({ ...piece });
    const y = previous.y + (pieceHeight(previous.piece) + 14) * scale;
    cards.push({ piece: strands[0].pieces[joint], strandIndex: 0, joint, x: previous.x, y, linkLength: y - previous.y, scale: scale * piece.size });
    const pivot = new THREE.Group(); parents[0].add(pivot); parents[0] = pivot; pivots.push(pivot);
    const face = new THREE.Group(); pivot.add(face); faces.push(face);
    states.push(restingBell()); twists.push({ angle: 0, velocity: 0 }); indices[0].push(joint); counts[0]++;
    build(0);
  }
  function resetGrowth(piece: Piece) {
    pivots[0].removeFromParent();
    cards.splice(1); faces.splice(0); pivots.splice(0); states.splice(0); twists.splice(0);
    strands[0].pieces = [{ ...piece }];
    cards[0] = { ...cards[0], piece: strands[0].pieces[0], joint: 0, scale: scales[0] * piece.size };
    const pivot = new THREE.Group(), face = new THREE.Group();
    roots[0].add(pivot); pivot.add(face); pivots.push(pivot); faces.push(face);
    parents[0] = pivot; states.push(restingBell()); twists.push({ angle: 0, velocity: 0 });
    indices[0] = [0]; counts[0] = 1; roots[0].position.set(0, 0, 0); ropes[0] = undefined;
    tassels[0].index = 0;
  }
  // Retire reeled-in papers without replacing the surviving pivots or twists.
  // The free tail moves to the new bottom, retaining its own motion.
  function trimGrowth(count: number, restore?: Piece) {
    const old = ropes[0]!;
    if (restore) {
      const face = new THREE.Group();
      faces[0].removeFromParent();
      pivots[0].add(face); faces[0] = face;
      strands[0].pieces[0] = cards[0].piece = { ...restore };
      cards[0].scale = scales[0] * restore.size;
      twists[0] = { angle: 0, velocity: 0 };
      roots[0].position.set(0, 0, 0);
    }
    pivots[count]?.removeFromParent();
    parents[0] = pivots[count - 1];
    cards.length = faces.length = pivots.length = states.length = twists.length = count;
    indices[0].length = strands[0].pieces.length = counts[0] = count;
    const rope = build(0);
    const from = old.bodies.at(-1)!.bottom, to = rope.bodies.at(-1)!.bottom;
    const shift = rope.particles[to].position.clone().sub(old.particles[from].position);
    for (let j = 1; j + from < old.particles.length; j++) {
      const src = old.particles[from + j], dest = rope.particles[to + j];
      dest.position.copy(src.position).add(shift);
      dest.velocity.copy(src.velocity);
    }
    return rope;
  }
  function retireFirst() {
    if (strands.length !== 1 || cards.length < 2) return;
    const old = ropes[0]!;
    const firstTop = old.particles[old.bodies[1].top].position;
    roots[0].getWorldScale(scaleVector);
    const nextAnchor = firstTop.clone().addScaledVector(down, -44 * scales[0] * scaleVector.x);
    roots[0].parent!.worldToLocal(nextAnchor); roots[0].position.copy(nextAnchor);
    const removed = pivots.shift()!;
    roots[0].add(pivots[0]); removed.removeFromParent();
    cards.shift(); faces.shift(); states.shift(); twists.shift(); strands[0].pieces.shift();
    cards.forEach((card, i) => { card.joint = i; });
    indices[0] = cards.map((_, i) => i); counts[0]--;
    ropes[0] = undefined; const rope = build(0);
    for (let j = 0; j < rope.bodies.length; j++) {
      const body = rope.bodies[j], from = old.bodies[j + 1];
      for (const key of ['top', 'bottom'] as const) {
        rope.particles[body[key]].position.copy(old.particles[from[key]].position);
        rope.particles[body[key]].velocity.copy(old.particles[from[key]].velocity);
      }
      if (j) for (let k = 1; k <= 2; k++) {
        rope.particles[body.top - k].position.copy(old.particles[from.top - k].position);
        rope.particles[body.top - k].velocity.copy(old.particles[from.top - k].velocity);
      }
    }
    rope.tail.forEach((index, i) => {
      rope.particles[index].position.copy(old.particles[old.tail[i]].position);
      rope.particles[index].velocity.copy(old.particles[old.tail[i]].velocity);
    });
    for (let i = 1; i <= 2; i++) {
      const next = rope.bodies.at(-1)!.bottom + i, previous = old.bodies.at(-1)!.bottom + i;
      rope.particles[next].position.copy(old.particles[previous].position);
      rope.particles[next].velocity.copy(old.particles[previous].velocity);
    }
    // The virtual upper support replaces only a section already far above the
    // camera. Visible body and tail coordinates retain their exact world pose.
    rope.particles[0].velocity.copy(old.particles[old.bodies[1].top].velocity);
  }
  function setElasticSupport(strand: number, enabled: boolean) { elasticSupports[strand] = enabled; }
  function reset() {
    ropes.fill(undefined);
    states.forEach(state => Object.assign(state, restingBell()));
    twists.forEach(twist => { twist.angle = 0; twist.velocity = 0; });
    roots.forEach(root => root.quaternion.identity());
    pivots.forEach((pivot, i) => { pivot.position.set(0, -cards[i].linkLength, 0); pivot.quaternion.identity(); faces[i].quaternion.identity(); });
    tassels.forEach(tail => {
      tail.states.forEach(state => Object.assign(state, restingBell()));
      faces[tail.index].add(tail.base); tail.base.position.set(0, -(pieceHeight(cards[tail.index].piece) + 14) * tail.scale, 0); tail.base.quaternion.identity();
      tail.joints.forEach((joint, j) => { joint.position.set(0, j ? -9 * tail.scale : 0, 0); joint.quaternion.identity(); });
      tail.tip.position.set(0, -9 * tail.scale, 0); tail.tip.quaternion.identity();
    });
  }
  function pluck(index: number, pitch: number, roll: number) {
    const card = cards[index], strand = card.strandIndex, rope = ropes[strand] ?? build(strand), body = rope.bodies[card.joint];
    if (!body) return;
    impulse.set(roll, 0, -pitch).multiplyScalar(dimension * .065);
    const referenceMass = (rope.particles[body.top].mass + rope.particles[body.bottom].mass) / 2;
    impulse.multiplyScalar(referenceMass);
    rope.impulse(body.top, impulse, getPhysics()); rope.impulse(body.bottom, impulse, getPhysics());
  }
  function pluckFromView(index: number, dx: number, dy: number, camera: THREE.Camera) {
    const card = cards[index], rope = ropes[card.strandIndex] ?? build(card.strandIndex), body = rope.bodies[card.joint];
    if (!body) return;
    impulse.set(dx, -dy, 0).applyQuaternion(camera.getWorldQuaternion(viewQuaternion));
    impulse.multiplyScalar(rope.particles[body.top].mass * 2.4);
    rope.impulse(body.top, impulse, getPhysics()); rope.impulse(body.bottom, impulse, getPhysics());
  }
  function push(strand: number, pitch: number, roll: number) {
    const rope = ropes[strand] ?? build(strand);
    rope.bodies.forEach((body, joint) => {
      impulse.set(roll, -Math.abs(pitch), -pitch).multiplyScalar(dimension * .045 / (joint + 1));
      impulse.multiplyScalar(rope.particles[body.top].mass);
      rope.impulse(body.top, impulse, getPhysics()); rope.impulse(body.bottom, impulse, getPhysics());
    });
  }
  function headPoints(strand: number) {
    const rope = ropes[strand];
    return rope ? rope.head.slice(1).map(index => rope.particles[index].position) : [];
  }
  place(rise);
  return { cards, roots, pivots, faces, states, tassels, ropes, place, step, reset, push, pluck, pluckFromView, setCount, headPoints, append, trimGrowth, retireFirst, resetGrowth, setElasticSupport };
}
