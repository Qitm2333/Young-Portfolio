import * as THREE from 'three';
import { centerY, pieceHeight, type Piece } from '../score';
import type { createVariation } from './variations';
import type { DepthWords } from './DepthWords';
import { paperWord } from './DepthWords';

type Study = ReturnType<typeof createVariation>;
type Slot = {line:number; index:number; center:number};
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);

// Feed one link out of the last paper edge. Move both ends of each
// affected constraint together with its rest length, so the solver never
// interprets the newly released length as a sudden stretch.
function beginFeed(rig: Study['rig'], form: Piece) {
  const old = rig.ropes[0]!;
  const edge = old.bodies.at(-1)!.bottom;
  const origin = old.particles[edge];
  const direction = old.particles[old.tail[0]].position.clone().sub(origin.position).normalize();
  direction.lerp(new THREE.Vector3(0, -1, 0), .42).normalize();
  rig.append(form);
  const rope = rig.ropes[0]!;
  const end = rope.bodies.at(-1)!.bottom;
  for (let i = edge + 1; i <= end; i++) {
    rope.particles[i].position.copy(origin.position);
    rope.particles[i].velocity.copy(origin.velocity);
  }
  for (let i = end + 1; i < rope.particles.length; i++) {
    const source = old.particles[edge + i - end];
    rope.particles[i].position.copy(source.position);
    rope.particles[i].velocity.copy(source.velocity);
  }
  const spans = rope.constraints.filter(c => c.kind !== 'bend' && c.a >= edge && c.b <= end);
  const distance = [0];
  for (const span of spans) distance.push(distance.at(-1)! + span.length);
  const offset = (i: number) => distance[THREE.MathUtils.clamp(i, 0, end - edge)];
  let scale = 0, active: typeof rope | undefined;
  return (u: number) => {
    // Retiring an offscreen card can rebuild the particle array mid-feed.
    const current = rig.ropes[0]!;
    const start = current.bodies.at(-2)!.bottom;
    const restScale = current === active ? scale : 1;
    for (const c of current.constraints) {
      if (c.b <= start || c.a >= start + end - edge) continue;
      const share = offset(c.b-start) - offset(c.a-start);
      c.length += share * (u - restScale);
    }
    for (let i = start + 1; i < current.particles.length; i++) {
      const p = current.particles[i];
      p.position.addScaledVector(direction, (u-scale) * offset(i-start));
      p.previous.copy(p.position);
    }
    active = current;
    scale = u;
  };
}

/** A score for the existing elastic single-strand rig. Slots follow face identity,
 * not joint numbers, because the camera retires old links as the string grows. */
export function becoming(study: Study, forms: Piece[], ink: string, height: number) {
  const {rig, growth} = study;
  const sheet = new THREE.PlaneGeometry(1,1);
  const slots = new Map<THREE.Group, Slot & {print: ReturnType<typeof paperWord>}>();
  // A run of small charms acts as punctuation between words.
  const runs = [2, 1, 3, 1, 2, 3, 1, 3, 2, 1, 2, 1];
  let line = 0, index = 0, shape = 1, beat = 0, charms = runs[0];
  const interval = .27;
  let feed: ReturnType<typeof beginFeed> | undefined;
  let size = 1;
  let remaining = 0;
  let retract: ReturnType<typeof rewind> | undefined;
  const factors: number[] = [1];
  let pinCorrection = 0, pan = 0;
  function clear() {
    slots.forEach(slot => slot.print.dispose());
    slots.clear();
    feed = undefined; size = 1;
    pan = 0;
  }
  function append(settings: DepthWords) {
    const text = words(settings.words[line]);
    const isWord = charms === 0 && index < text.length;
    const form: Piece = isWord ? {shape:'disc', size:.92, color:0} : {...forms[shape++ % forms.length]};
    if (!isWord && charms > 1) form.size *= charms === 3 ? .55 : .78;
    feed = beginFeed(rig, form);
    growth.count++;
    if (isWord) {
      const face = rig.faces.at(-1)!;
      const card = rig.cards.at(-1)!;
      const print = paperWord(sheet, face, ink);
      slots.set(face, {line, index:index++, center: -centerY(card.piece) * card.scale, print});
    } else {
      charms--;
    }
    remaining += interval;
    if (isWord || !text.length) charms = runs[++beat % runs.length];
    if (index >= text.length) {
      line = (line + 1) % settings.words.length;
      index = 0;
    }
  }
  // Reel the visible spans into the original charm. Keep the free tail at
  // full length, and move the camera back by the amount of cord recovered.
  function rewind() {
    const rope = rig.ropes[0]!;
    const {particles, bodies} = rope;
    const first = bodies[0], last = bodies.at(-1)!;
    const start = particles.map(p => p.position.clone());
    const camera = growth.cameraY, drift = pan, correction = pinCorrection;
    const mount = study.mounts[0].position;
    if (growth.retired) {
      // The first live card is above the frame. Restore the original arch
      // there before it becomes visible, leaving the rest of the string intact.
      const face = new THREE.Group();
      rig.faces[0].removeFromParent();
      rig.pivots[0].add(face);
      rig.faces[0] = face;
      rig.cards[0].piece = forms[0];
      rig.cards[0].scale = study.scaleOf(0) * forms[0].size;
    }
    const lengths = bodies.map((body, i) => i ? start[bodies[i-1].bottom].distanceTo(start[body.bottom]) : 0);
    const total = lengths.reduce((a,b) => a+b, 0);
    const duration = .23 + .59 * (1 - Math.exp(-total / (height * .57)));
    const initialSize = size;
    const delta = new THREE.Vector3(), offset = new THREE.Vector3();
    const rest = new THREE.Vector3(0, -1, 0);
    const tailStart = start[last.bottom];
    const initialView = camera + THREE.MathUtils.lerp(height * .18337, height * .056,
      THREE.MathUtils.smoothstep(-camera, 0, height * .34)) + correction;
    const headLength = 44 * study.scaleOf(0);
    const archLength = pieceHeight(forms[0]) * study.scaleOf(0);
    const endY = mount.y - headLength - archLength - height * .18337;
    let elapsed = 0;
    return (dt: number) => {
      elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      const progress = THREE.MathUtils.smootherstep(t, 0, 1);
      const window = Math.min(total, height * .19);
      let cursor = 0, removed = 0;
      for (let i = bodies.length - 1; i > 0; i--) {
        const u = THREE.MathUtils.smoothstep(t * (total + window) - cursor, 0, lengths[i] + window);
        factors[i] = (1-u) * (i === bodies.length-1 ? initialSize : 1);
        removed += u * lengths[i];
        cursor += lengths[i];
      }
      const recovered = removed / Math.max(.001, total);
      pan = drift * (1-progress);
      const pin = particles[0].position.lerpVectors(start[0], mount, recovered);
      for (let i=1; i<=first.bottom; i++) {
        const length = i <= first.top ? headLength * i / first.top : headLength + archLength;
        delta.subVectors(start[i], start[0]).lerp(offset.copy(rest).multiplyScalar(length), progress);
        particles[i].position.copy(pin).add(delta);
      }
      for (let i=1; i<bodies.length; i++) {
        const from = bodies[i-1].bottom;
        const factor = factors[i] / (i === bodies.length-1 ? initialSize : 1);
        for (let j=from+1; j<=bodies[i].bottom; j++) {
          delta.subVectors(start[j], start[from]);
          particles[j].position.copy(particles[from].position).addScaledVector(delta, factor);
        }
      }
      // Keep the tip moving smoothly even when the normal follow threshold
      // is crossed in reverse. The recovering spans determine the camera.
      const tailY = THREE.MathUtils.lerp(tailStart.y - initialView, endY, recovered);
      growth.cameraY = particles[last.bottom].position.y - tailY - height * .18337;
      // Keep the top anchor in the same frame of reference as the returning pin.
      pinCorrection = correction * (1-recovered);
      for (let i=last.bottom+1; i<particles.length; i++) {
        delta.subVectors(start[i], tailStart);
        delta.lerp(offset.copy(rest).multiplyScalar(delta.length()), THREE.MathUtils.smoothstep(t,.12,1));
        particles[i].position.copy(particles[last.bottom].position).add(delta);
      }
      return t >= 1;
    };
  }
  function step(dt:number, open:boolean, settings:DepthWords, rate:number) {
    if (!open && growth.count > 1 && !retract) retract = rewind();
    if (retract) {
      if (retract(dt)) {
        clear(); study.reset();
        line = index = beat = remaining = 0; shape = 1; charms = runs[0];
        retract = undefined;
      }
      return;
    }
    if (open) {
      remaining -= dt * rate/3;
      if (remaining <= 0) {
        feed?.(1);
        append(settings);
      }
    }
    if (feed) {
      // Start paying out on the click itself, then settle into the regular beat.
      const t = 1 - remaining / interval;
      const progress = growth.count === 2 ? 1 - (1-t)**2 : THREE.MathUtils.smoothstep(t, 0, 1);
      size = .012 + .988 * progress;
      feed(size);
      if (size >= 1) feed = undefined;
    }
    if (growth.count > 1) pinCorrection *= Math.exp(-dt * 2 * THREE.MathUtils.smoothstep(-growth.cameraY, 0, height * .13));
    // Follow broad drift, leaving local swings free around the optical axis.
    const rope = rig.ropes[0];
    if (rope && growth.count > 1) {
      const x = rope.particles[rope.bodies.at(-1)!.bottom].position.x;
      const target = x - height * .12 * Math.tanh(x / (height * .12));
      pan += (target - pan) * -Math.expm1(-dt * 5);
    }
  }
  function draw(settings:DepthWords, artwork:Map<THREE.Group,THREE.Mesh[]>) {
    // The previous face may have finished growing between rendered frames.
    for (let i = retract ? 0 : Math.max(0, rig.faces.length - 2); i < rig.faces.length; i++) {
      const scale = rig.cards[i].scale * factor(i);
      for (const mesh of artwork.get(rig.faces[i]) ?? []) mesh.scale.set(scale, -scale, scale);
    }
    for (const [face, slot] of slots) {
      if (!rig.faces.includes(face)) { slot.print.dispose(); slots.delete(face); continue; }
      const word = words(settings.words[slot.line])[slot.index] ?? '';
      for (const mesh of artwork.get(face) ?? []) mesh.visible = !word;
      const scale = factor(rig.faces.indexOf(face));
      slot.print.label.position.y = slot.center * scale;
      slot.print.update(word, settings.size * scale);
    }
  }
  // Start on the series' common pin, then leave space for the tail above the lower dot.
  function cameraOffset(initial: number) {
    if (retract) return initial;
    const follow = THREE.MathUtils.smoothstep(-growth.cameraY, 0, height * .34);
    if (growth.count === 1 && rig.ropes[0]) {
      pinCorrection = rig.ropes[0].particles[0].position.y - study.mounts[0].position.y;
    }
    return THREE.MathUtils.lerp(initial, height * .056, follow) + pinCorrection;
  }
  function factor(i:number) { return retract ? factors[i] : i === rig.faces.length - 1 ? size : 1; }
  return { step, draw, cameraOffset, factor, get retracting() { return !!retract; }, get pan() { return pan; }, get correction() { return pinCorrection; }, dispose() {clear();sheet.dispose();} };
}
