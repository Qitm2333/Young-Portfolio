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
  const pullAt = (t: number) => THREE.MathUtils.smoothstep(t, .04, .45);
  let feed: ReturnType<typeof beginFeed> | undefined;
  // Spread the change of framing over the first run. Waiting for cameraY
  // to move would pile this correction on top of the tracking motion.
  const follow = () => THREE.MathUtils.smoothstep(growth.count - 1 - remaining / interval, 1, 10);
  let size = 1;
  let remaining = 0;
  let retract: ReturnType<typeof rewind> | undefined;
  let restCorrection = 0, returned = false;
  const factors: number[] = [1];
  let pinCorrection = 0, pan = 0;
  function clear() {
    slots.forEach(slot => slot.print.dispose());
    slots.clear();
    feed = undefined; size = 1;
    pan = 0;
  }
  function reset() {
    clear();
    line = index = beat = remaining = pinCorrection = restCorrection = 0;
    shape = 1; charms = runs[0]; returned = false; retract = undefined;
    factors.length = 1; factors[0] = 1;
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
  // Reel towards the arch in material coordinates. Each link keeps bending
  // under wind and gravity, including on the frame its neighbour disappears.
  function rewind() {
    let rope = rig.ropes[0]!;
    const correction = pinCorrection;
    let camera = growth.cameraY + THREE.MathUtils.lerp(0, height * (.056 - .18337),
      follow());
    if (growth.retired) {
      // Rebase the offscreen support and the camera together. Restore the
      // arch above the first visible link without displacing that link.
      const origin = rig.roots[0].position.clone();
      const first = rope.bodies[0], bottom = rope.particles[first.bottom].position;
      const delta = rope.particles[first.top].position.clone().sub(bottom);
      delta.setLength(pieceHeight(forms[0]) * study.scaleOf(0)).add(bottom).sub(rope.particles[first.top].position);
      for (let i = 0; i < rope.particles.length; i++) {
        const p = rope.particles[i];
        p.position.sub(origin);
        if (i <= first.top) p.position.add(delta);
      }
      camera -= origin.y; pan -= origin.x;
      rope = rig.trimGrowth(rope.bodies.length, forms[0]);
    }
    const drift = pan, cameraSpeed = growth.cameraV;
    const tailStart = rope.bodies.at(-1)!.bottom + 1;
    // Capture the actual paid-out lengths, including a partly grown final form.
    const spans = [0];
    for (const c of rope.constraints) if (c.kind !== 'bend') spans[c.b] = c.length;
    const initial = rope.bodies.map((body, i) => {
      let length = 0;
      if (i) for (let j = rope.bodies[i - 1].bottom + 1; j <= body.bottom; j++) length += spans[j];
      return length;
    });
    const total = initial.reduce((sum, l) => sum + l, 0);
    const duration = .28 + .64 * -Math.expm1(-total / (height * .59));
    const overlap = Math.min(total, height * .22);
    const first = rope.bodies[0].bottom;
    const top = rope.particles[first], tip = rope.particles[rope.bodies.at(-1)!.bottom];
    const lean = (top.position.x - tip.position.x) / Math.max(total, height * .1);
    const side = Math.tanh(lean * 6 + tip.velocity.x / height * 3);
    const sideways = (side * 1.05 + (side >= 0 ? .48 : -.48)) / Math.hypot(1, total / (height * .62));
    const shift = new THREE.Vector3(), segment = new THREE.Vector3();
    const span = spans.slice();
    const scales = initial.map(() => 1);
    let elapsed = 0, recovered = 0;
    factors.splice(0, factors.length, ...scales);
    return (dt: number) => {
      elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      const travel = t * (total + overlap);
      let cursor = 0, count = initial.length, removed = 0;
      for (let i = initial.length - 1; i > 0; i--) {
        const length = initial[i];
        const u = THREE.MathUtils.smootherstep(travel - cursor, 0, length + overlap);
        factors[i] = (i === initial.length - 1 ? size : 1) * (1 - u);
        scales[i] = 1 - u;
        if (factors[i] < .01) count = i;
        cursor += length;
        removed += length * u;
      }
      // Shorten along each live tangent, not along the vertical axis. Move
      // downstream particles by the same delta so no artificial strain builds.
      const { particles, bodies } = rope;
      shift.set(0, 0, 0);
      for (let i = 1; i < bodies.length; i++) {
        const start = bodies[i - 1].bottom, end = bodies[i].bottom;
        const ratio = i < count ? scales[i] * spans[end] / span[end] : 0;
        for (let j = start + 1; j <= end; j++) {
          const p = particles[j];
          segment.subVectors(p.position, particles[j - 1].position).add(shift);
          shift.addScaledVector(segment, ratio - 1);
          p.position.add(shift);
          span[j] = spans[j] * scales[i];
        }
      }
      for (let i = bodies.at(-1)!.bottom + 1; i < particles.length; i++) particles[i].position.add(shift);
      if (count < bodies.length) rope = rig.trimGrowth(count);
      if (count > 1) {
        const last = rope.bodies.at(-1)!.bottom;
        span[last + 1] = spans[tailStart];
        for (const c of rope.constraints) {
          if (c.b <= first || c.a >= last) continue;
          c.length = span[c.b] + (c.kind === 'bend' ? span[c.b - 1] : 0);
        }
      }
      // The last stretch of cord carries the support and papers upward together.
      // Let the free tip lag a little, rather than snap against a taut link.
      const impulse = (removed - recovered) * Math.exp(-(total - (removed + recovered) * .5) / (height * .22));
      recovered = removed;
      // A fast reel brings neighbouring links up to speed. Damp relative
      // motion only, tapering off as the last link stops feeding.
      const coupling = -Math.expm1(-dt * 9 * Math.sin(Math.PI * t));
      const carry = rope.particles[first].velocity;
      for (let i = first + 1; i < rope.particles.length; i++) {
        rope.particles[i].velocity.lerp(carry, coupling);
      }
      for (let i = 0; i < rope.particles.length; i++) {
        const p = rope.particles[i];
        p.velocity.y += impulse * (p.tail ? 1.38 : 1.55);
        p.velocity.x += impulse * sideways * (p.tail ? .45 : .55 + .45 * Math.min(1, i / first));
      }
      const progress = recovered / total;
      pan = drift * (1 - progress);
      growth.cameraY = camera * (1 - progress) + cameraSpeed * elapsed * (1 - t) ** 3;
      pinCorrection = THREE.MathUtils.lerp(correction, restCorrection, progress);
      if (t < 1) return false;
      returned = true;
      Object.assign(growth, { age: 0, count: 1, retired: 0, cameraY: 0, cameraV: 0 });
      return true;
    };
  }
  function step(dt:number, open:boolean, settings:DepthWords, rate:number) {
    if (!open && growth.count > 1 && !retract) retract = rewind();
    if (retract) {
      if (retract(dt)) {
        clear();
        line = index = beat = remaining = 0; shape = 1; charms = runs[0];
        retract = undefined;
      }
      return;
    }
    if (growth.count === 1) {
      const displacement = rig.ropes[0]!.particles[0].position.y - study.mounts[0].position.y;
      pinCorrection += (displacement - pinCorrection) * (returned ? -Math.expm1(-dt * 1.2) : 1);
      restCorrection = pinCorrection;
    }
    const advance = dt * rate / 3;
    if (open) {
      remaining -= advance;
      if (remaining <= 0) {
        feed?.(1);
        append(settings);
      }
    }
    if (feed) {
      // Start paying out on the click itself, then settle into the regular beat.
      const t = 1 - remaining / interval;
      // Each new paper, including a word, pulls once. Let the constraints
      // carry the impulse back up the strand without resetting its velocity.
      const weight = pullAt(t) - pullAt(t - advance / interval);
      if (weight > 0) {
        const { bodies, particles } = rig.ropes[0]!;
        const link = bodies.at(-1)!, above = bodies.at(-2)!;
        const speed = height * .72 * weight;
        particles[link.top].velocity.y -= speed;
        particles[link.bottom].velocity.y -= speed;
        // Transfer a smaller tug to the attachment while the link is still short.
        particles[above.top].velocity.y -= speed * .36;
        particles[above.bottom].velocity.y -= speed * .36;
      }
      // Give the tip time to carry the new weight and settle before the next beat.
      const progress = THREE.MathUtils.smoothstep(t, 0, .64);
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
    if (retract) return initial + pinCorrection;
    return THREE.MathUtils.lerp(initial, height * .056, follow()) + pinCorrection;
  }
  function factor(i:number) { return retract ? factors[i] : i === rig.faces.length - 1 ? size : 1; }
  return { reset, step, draw, cameraOffset, factor, get retracting() { return !!retract; }, get pan() { return pan; }, get correction() { return pinCorrection; }, dispose() {clear();sheet.dispose();} };
}
