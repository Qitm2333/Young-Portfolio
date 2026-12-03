import { stepLayoutSpring } from './layoutMotion';
import { StringMotion, stringProfile } from './stringMotion';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const gravity = 1150;
const fixedStep = 1 / 240;
const palette = ['#d6e3ce', '#efc9b6', '#cfdae6', '#e6d9ec', '#eadfba'];
const clearCompression = (span: number) => Math.min(144, span * .42);

export type StringBlock = {
  id: number; x: number; y: number; vx: number; vy: number;
  width: number; height: number; angle: number; spin: number;
  mass: number; inertia: number; color: string; ejected: boolean;
};
type Geometry = { width: number; height: number; span: number; maxSpan?: number };
type Held = { at: number; pull: number };
type ClearStage = 'loading' | 'launching' | 'returning';
export type StringRelease = { offset: number; elapsed: number };

/** Extra arc length becomes slack while both ends remain attached to the brackets. */
export function slackSag(span: number, length: number) {
  if (span >= length || length <= 0) return 0;
  let lo = 0, hi = length / 2;
  for (let pass = 0; pass < 15; pass++) {
    const middle = (lo + hi) / 2;
    let arc = 0, last = 0;
    for (let point = 1; point <= 32; point++) {
      const y = middle * Math.sin(Math.PI * point / 32);
      arc += Math.hypot(span / 32, y - last);
      last = y;
    }
    if (arc < length) lo = middle; else hi = middle;
  }
  return (lo + hi) / 2;
}

function corners(block: StringBlock) {
  const c = Math.cos(block.angle), s = Math.sin(block.angle);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({
    x: block.x + c * x * block.width / 2 - s * y * block.height / 2,
    y: block.y + s * x * block.width / 2 + c * y * block.height / 2,
  }));
}

function collideBlocks(a: StringBlock, b: StringBlock) {
  if (Math.hypot(a.x - b.x, a.y - b.y) > Math.hypot(a.width, a.height) + Math.hypot(b.width, b.height)) return;
  const ca = corners(a), cb = corners(b);
  let overlap = Infinity, nx = 0, ny = 0;
  for (const angle of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    const x = Math.cos(angle), y = Math.sin(angle);
    const pa = ca.map(p => p.x * x + p.y * y), pb = cb.map(p => p.x * x + p.y * y);
    const depth = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (depth <= 0) return;
    if (depth < overlap) { overlap = depth; nx = x; ny = y; }
  }
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  const ia = 1 / a.mass, ib = 1 / b.mass;
  const correction = Math.max(0, overlap - .25) * .65 / (ia + ib);
  a.x -= correction * nx * ia; a.y -= correction * ny * ia;
  b.x += correction * nx * ib; b.y += correction * ny * ib;
  const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relative >= 0) return;
  const impulse = -(1.15 * relative) / (ia + ib);
  a.vx -= impulse * nx * ia; a.vy -= impulse * ny * ia;
  b.vx += impulse * nx * ib; b.vy += impulse * ny * ib;
  const tangent = clamp(((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) / (ia + ib), -impulse * .28, impulse * .28);
  a.vx += tangent * -ny * ia; a.vy += tangent * nx * ia;
  b.vx -= tangent * -ny * ib; b.vy -= tangent * nx * ib;
  a.spin *= .985; b.spin *= .985;
}

/** All quantities are in CSS pixels and seconds; boxes exchange impulses with
 * the same vibrating string that is drawn and dragged, including during launch. */
export class StringWorld {
  readonly motion = new StringMotion();
  readonly blocks: StringBlock[] = [];
  geometry: Geometry = { width: 640, height: 400, span: 20 };
  held: Held | null = null;
  private serial = 0;
  private accumulator = 0;
  private sag = 0;
  private sagVelocity = 0;
  private clearStage: ClearStage | null = null;
  private clearClock = 0;
  private restSpan = 0;
  private pull = 0;
  private pullVelocity = 0;
  private release: StringRelease | null = null;

  get clearing() { return this.clearStage !== null; }
  get active() { return this.blocks.length > 0 || this.motion.active || this.clearing || Math.abs(this.sag) > .02; }
  get spanOffset() { return this.pull; }
  get stage() { return this.clearStage ?? 'idle'; }
  get hasCargo() { return this.blocks.some(block => !block.ejected); }

  setGeometry(next: Geometry) {
    if (next.width !== this.geometry.width || next.height !== this.geometry.height) {
      const old = this.geometry;
      for (const block of this.blocks) {
        block.x = next.width / 2 + (block.x - old.width / 2) * next.width / old.width;
        block.y += (next.height - old.height) / 2;
      }
      if (this.clearing) this.restSpan *= next.width / old.width;
    }
    this.geometry = next;
  }

  spawn(x: number, y: number, random = Math.random) {
    if (this.clearing || this.blocks.length >= 10) return false;
    const { width, height, span } = this.geometry;
    const w = 24 + random() * 15, h = 21 + random() * 11;
    const mass = w * h / 800;
    this.blocks.push({
      id: ++this.serial,
      x: clamp(x, (width - span) / 2 + w, (width + span) / 2 - w),
      y: clamp(y, height / 2 - 132, height / 2 - 62),
      vx: (random() - .5) * 24, vy: 0,
      width: w, height: h, angle: (random() - .5) * .32, spin: (random() - .5) * 1.5,
      mass, inertia: mass * (w * w + h * h) / 12,
      color: palette[(this.serial - 1) % palette.length], ejected: false,
    });
    return true;
  }

  displacement(at: number) {
    const scale = clamp(this.geometry.span / 105, .22, 1);
    return this.sag * Math.sin(Math.PI * at) + scale * (this.motion.sample(at) + (this.held ? stringProfile(this.held.at, at) * this.held.pull : 0));
  }

  beginClear() {
    if (this.clearing) return true;
    if (!this.hasCargo) return false;
    this.held = null;
    this.restSpan = this.geometry.span;
    this.clearStage = 'loading';
    this.clearClock = 0;
    this.pull = 0; this.pullVelocity = 0; this.release = null;
    return true;
  }

  takeClearRelease() {
    const result = this.release;
    this.release = null;
    return result;
  }

  finishClear() {
    this.clearStage = null;
    this.pull = 0; this.pullVelocity = 0; this.release = null;
  }

  private stepClear(dt: number) {
    if (!this.clearStage) return;
    if (this.clearStage === 'returning') {
      if (this.release) this.release.elapsed += dt * 1000;
      return;
    }
    this.clearClock += dt;
    // Drive the bracket ends, not just the rope: a visible squeeze stores slack,
    // then a shorter, faster outward stroke takes it up and launches the load.
    const compression = clearCompression(this.restSpan);
    // Leave room for the spring's own overshoot on narrow canvases, rather than
    // hitting the player's edge clamp and freezing at full stretch.
    const outwardRoom = (this.geometry.maxSpan ?? Infinity) - this.restSpan;
    const extension = Math.min(84, this.restSpan * .22, Math.max(0, (outwardRoom - compression * .055) / 1.055));
    const target = this.clearStage === 'loading' ? -compression : extension;
    const response = this.clearStage === 'launching' ? 1.65 : 1;
    const next = stepLayoutSpring(this.pull, this.pullVelocity / response, target, dt * response);
    if (this.clearStage === 'launching' && this.pullVelocity > 0 && next.velocity <= 0 && next.position > 0) {
      // Split this fixed step at the exact outer turn. The player closes from
      // this stretched pose; there is no intermediate return to the open width.
      let low = 0, high = dt;
      for (let pass = 0; pass < 18; pass++) {
        const middle = (low + high) / 2;
        if (stepLayoutSpring(this.pull, this.pullVelocity / response, target, middle * response).velocity > 0) low = middle;
        else high = middle;
      }
      const turn = (low + high) / 2;
      this.pull = stepLayoutSpring(this.pull, this.pullVelocity / response, target, turn * response).position;
      this.pullVelocity = 0;
      this.clearStage = 'returning'; this.clearClock = 0;
      this.release = { offset: this.pull, elapsed: (dt - turn) * 1000 };
      return;
    }
    this.pull = next.position; this.pullVelocity = next.velocity * response;
    if (this.clearStage === 'loading' && this.clearClock >= .38) {
      this.clearStage = 'launching'; this.clearClock = 0;
    }
  }

  /** Advance the bracket drive before painting, so the rope and its ends share a frame. */
  advanceDrive(seconds: number) {
    const count = Math.max(1, Math.ceil(Math.min(seconds, .04) / fixedStep));
    for (let step = 0; step < count; step++) this.stepClear(Math.min(seconds, .04) / count);
    return this.pull;
  }

  private collideString(block: StringBlock, dt: number) {
    if (block.ejected) return;
    const { width, height, span } = this.geometry;
    const left = (width - span) / 2;
    const at = (block.x - left) / span;
    if (at < .04 || at > .96) return;
    const radius = Math.max(.045, block.width / span * .48);
    const contact = this.motion.contact(at, radius);
    const held = this.held ? stringProfile(this.held.at, at) * this.held.pull : 0;
    const surface = height / 2 + this.sag * Math.sin(Math.PI * at) + contact.displacement + held;
    const extent = Math.abs(Math.cos(block.angle)) * block.height / 2 + Math.abs(Math.sin(block.angle)) * block.width / 2;
    const penetration = block.y + extent - surface;
    if (penetration >= -.8) {
      const low = clamp(at - radius, 0, 1), high = clamp(at + radius, 0, 1);
      const slope = (this.displacement(high) - this.displacement(low)) / ((high - low) * span);
      const norm = Math.hypot(slope, 1), nx = slope / norm, ny = -1 / norm;
      // The distributed support patch moves toward the lower corner of a tilted
      // rectangle. Its restoring torque avoids four competing point contacts.
      const tilt = Math.sin(2 * (block.angle - Math.atan(slope))) / 2;
      const lever = -tilt * block.width * .4;
      const surfaceVelocity = contact.velocity + this.sagVelocity * Math.sin(Math.PI * at);
      const relative = block.vx * nx + (block.vy - surfaceVelocity) * ny + block.spin * lever;
      const inverse = 1 / block.mass + lever * lever / block.inertia + contact.inverseMass * ny * ny;
      const bounce = relative < -160 ? .045 : 0;
      const impulse = Math.max(0, -(1 + bounce) * relative / inverse);
      block.vx += impulse * nx / block.mass;
      block.vy += impulse * ny / block.mass;
      block.spin += impulse * lever / block.inertia;
      this.motion.contactImpulse(at, radius, -impulse * ny);
      const correction = Math.max(0, penetration - .12) * .8 / inverse;
      block.x += correction * nx / block.mass; block.y += correction * ny / block.mass;
      block.angle += correction * lever / block.inertia;
      this.motion.contactCorrection(at, radius, -correction * ny);
      const tangentSpeed = block.vx / norm + block.vy * slope / norm;
      const friction = clamp(tangentSpeed * block.mass * .2, -impulse * .32, impulse * .32);
      block.vx -= friction / norm / block.mass;
      block.vy -= friction * slope / norm / block.mass;
      block.spin *= .96;
      if (!this.clearing && !this.held) block.vy *= Math.exp(-1.8 * dt);
    }
    if (this.clearStage && this.clearStage !== 'loading' && block.vy < -100 && block.y + block.height / 2 < height / 2 - 12) {
      block.ejected = true;
    }
  }

  advance(seconds: number, contactEnabled = true, retracting = false) {
    this.accumulator += Math.min(.04, Math.max(0, seconds));
    const { span, width, height } = this.geometry;
    // Closing reels the string in. It must not create slack again as the
    // brackets cross their old open width after the outward throw.
    const stretching = this.clearStage === 'loading' || this.clearStage === 'launching';
    const targetSag = stretching ? slackSag(span, this.restSpan) : 0;
    while (this.accumulator >= fixedStep) {
      this.accumulator -= fixedStep;
      // Critically damped slack follows the changing arc length without a cusp
      // when the straight span becomes longer than the original material.
      const rate = 28, delta = this.sag - targetSag;
      const impulse = this.sagVelocity + rate * delta, decay = Math.exp(-rate * fixedStep);
      this.sag = targetSag + (delta + impulse * fixedStep) * decay;
      this.sagVelocity = (this.sagVelocity - rate * impulse * fixedStep) * decay;
      const recoil = this.clearStage === 'returning' ? clamp(1 - span / (this.restSpan + this.pull), 0, 1) : 0;
      const strain = this.clearStage === 'launching' ? clamp(1 + this.pull / clearCompression(this.restSpan), 0, 1)
        : this.clearStage === 'returning' ? 1 - recoil : 0;
      this.motion.advance(fixedStep, span, 1 + strain * 2.5);
      // Carry launch tension across the outer turn, then absorb transverse
      // energy as the string reels in, rather than switching stiffness at once.
      if (retracting) this.motion.damp(fixedStep, this.clearing ? 16 * clamp(recoil / .4, 0, 1) : 16);
      if (this.hasCargo && !this.clearing && !this.held) this.motion.damp(fixedStep, 3);
      for (const block of this.blocks) {
        block.vy += gravity * fixedStep;
        block.vx *= Math.exp(-.12 * fixedStep);
        block.spin *= Math.exp(-.5 * fixedStep);
        block.x += block.vx * fixedStep; block.y += block.vy * fixedStep;
        block.angle += block.spin * fixedStep;
      }
      for (let iteration = 0; iteration < 3; iteration++) {
        for (let a = 0; a < this.blocks.length; a++) {
          for (let b = a + 1; b < this.blocks.length; b++) collideBlocks(this.blocks[a], this.blocks[b]);
          if (contactEnabled) this.collideString(this.blocks[a], fixedStep);
        }
      }
      for (let index = this.blocks.length - 1; index >= 0; index--) {
        const block = this.blocks[index];
        const margin = Math.hypot(block.width, block.height) / 2 + 4;
        if (block.y > height + margin || block.y < -margin || block.x < -margin || block.x > width + margin) this.blocks.splice(index, 1);
      }
    }
  }
}
