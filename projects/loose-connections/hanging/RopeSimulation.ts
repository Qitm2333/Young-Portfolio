import * as THREE from 'three';
import type { WindSampler } from './WindField';
import type { PhysicsSettings } from './physics';

type Particle = {
  position: THREE.Vector3; previous: THREE.Vector3; velocity: THREE.Vector3;
  mass: number; area: number; paper: boolean; tail: boolean; endpoint: boolean;
};
type Constraint = { a: number; b: number; length: number; kind: 'cord' | 'paper' | 'bend'; lambda: number };
export type PaperBody = { top: number; bottom: number };
export type RopeOptions = { gravity: number; physics: PhysicsSettings; wind: THREE.Vector3 | WindSampler; time?: number; acceleration?: THREE.Vector3; elasticSupport?: boolean; endAnchor?: THREE.Vector3 };

/** World-space XPBD particles. Cords carry tension; paper spans remain rigid.
 * Compliance uses alpha / h² and multipliers accumulate within each substep.
 * No angular limits, prescribed swing angles, or velocity reflections.
 */
export class RopeSimulation {
  readonly particles: Particle[] = [];
  readonly constraints: Constraint[] = [];
  readonly bodies: PaperBody[] = [];
  readonly head: number[] = [0];
  readonly tail: number[] = [];
  private anchor = new THREE.Vector3();
  private difference = new THREE.Vector3();
  private frameStart = new THREE.Vector3();
  private frameEnd = new THREE.Vector3();
  private inverseMass: number[] = [];
  private spans: Constraint[] = [];
  private bending: Constraint[] = [];
  private normals: THREE.Vector3[] = [];
  private diagonals: number[] = [];
  private upper: number[] = [];
  private rhs: number[] = [];
  private changes: number[] = [];
  private active: boolean[] = [];
  private winds: THREE.Vector3[] = [];
  private supportRest = new THREE.Vector3();

  constructor(readonly dimension: number, private referenceMass = 1) {}

  addParticle(position: THREE.Vector3, mass: number, area: number, paper = false, tail = false) {
    this.particles.push({ position: position.clone(), previous: position.clone(), velocity: new THREE.Vector3(), mass, area, paper, tail, endpoint: false });
    this.winds.push(new THREE.Vector3());
    return this.particles.length - 1;
  }

  connect(a: number, b: number, length: number, kind: Constraint['kind']) {
    const constraint = { a, b, length, kind, lambda: 0 };
    this.constraints.push(constraint);
    if (kind === 'bend') this.bending.push(constraint);
    else { this.spans.push(constraint); this.normals.push(new THREE.Vector3()); }
  }

  reset(anchor: THREE.Vector3) {
    this.anchor.copy(anchor);
    this.particles.forEach(particle => { particle.velocity.set(0, 0, 0); particle.previous.copy(particle.position); });
  }

  impulse(index: number, impulse: THREE.Vector3, physics: PhysicsSettings) {
    if (index === 0) return;
    const particle = this.particles[index], mass = particle.mass * (particle.paper ? physics.inertia : particle.endpoint ? (physics.endMass ?? 1) : 1);
    particle.velocity.addScaledVector(impulse, 1 / mass);
  }

  step(dt: number, anchor: THREE.Vector3, options: RopeOptions) {
    if (dt <= 0) return;
    const { physics, gravity, wind, acceleration } = options;
    const steps = Math.max(1, Math.ceil(dt * 480)), h = dt / steps;
    const endIndex = options.endAnchor ? this.particles.length - 1 : -1;
    if (options.endAnchor) this.frameEnd.copy(this.particles[endIndex].position);
    this.frameStart.copy(this.anchor);
    this.particles.forEach((particle, i) => {
      if (typeof wind === 'function') wind(particle.position, (options.time ?? dt) - dt / 2, this.winds[i]);
      else this.winds[i].copy(wind);
    });
    const suspendedMass = this.particles.reduce((sum, p) => sum + p.mass * (p.paper ? physics.inertia : p.endpoint ? physics.endMass : 1), 0);
    const supportMass = suspendedMass * .25;
    this.inverseMass = this.particles.map((particle, i) => i === endIndex ? 0 : i ? 1 / (particle.mass * (particle.paper ? physics.inertia : particle.endpoint ? (physics.endMass ?? 1) : 1)) : options.elasticSupport ? 1 / supportMass : 0);
    for (let substep = 1; substep <= steps; substep++) {
      const pin = this.particles[0];
      pin.previous.copy(pin.position);
      if (options.elasticSupport) {
        // A compliant upper attachment lets a newly caught mass pull the whole
        // inextensible cord down and rebound. Its spring is solved alongside
        // the same particles, rather than animating a screen-space bounce.
        this.supportRest.lerpVectors(this.frameStart, anchor, substep / steps);
        // The growing bookmark uses a compliant upper attachment. Keep its
        // catch response below the constraint solver's ringing frequency so a
        // new form pulls the chain down once, then settles into one clean
        // rebound instead of chattering.
        pin.velocity.addScaledVector(this.supportRest.sub(pin.position), 10 * suspendedMass / supportMass * h);
        pin.velocity.y -= gravity * h;
        pin.velocity.multiplyScalar(Math.exp(-3.5 * suspendedMass / supportMass * h));
        pin.position.addScaledVector(pin.velocity, h);
      } else pin.position.lerpVectors(this.frameStart, anchor, substep / steps);
      for (let i = 1; i < this.particles.length; i++) {
        const particle = this.particles[i], airVelocity = this.winds[i];
        particle.previous.copy(particle.position);
        if (i === endIndex) {
          particle.position.lerpVectors(this.frameEnd, options.endAnchor!, substep / steps);
          particle.velocity.set(0, 0, 0);
          continue;
        }
        const damping = particle.tail ? physics.tailDamping : physics.damping;
        // Integrate linear air drag analytically, including wind as a force.
        const air = particle.area * this.inverseMass[i];
        const rate = damping * .85 + air;
        const decay = Math.exp(-rate * h), response = -Math.expm1(-rate * h) / rate;
        particle.velocity.multiplyScalar(decay);
        particle.velocity.x += (airVelocity.x * air + (acceleration?.x ?? 0)) * response;
        particle.velocity.y += (-gravity + airVelocity.y * air + (acceleration?.y ?? 0)) * response;
        particle.velocity.z += (airVelocity.z * air + (acceleration?.z ?? 0)) * response;
        particle.position.addScaledVector(particle.velocity, h);
      }
      this.constraints.forEach(constraint => { constraint.lambda = 0; });
      for (let iteration = 0; iteration < 32; iteration++) {
        for (const constraint of this.bending) this.solve(constraint, h, options);
        this.solveSpans(h, physics);
        if (iteration >= 7 && this.converged(h, physics)) break;
      }
      for (let i = options.elasticSupport ? 0 : 1; i < this.particles.length; i++) {
        if (i === endIndex) continue;
        const particle = this.particles[i];
        particle.velocity.subVectors(particle.position, particle.previous).divideScalar(h);
      }
    }
    this.anchor.copy(anchor);
  }

  private converged(h: number, physics: PhysicsSettings) {
    for (const c of this.spans) {
      const error = this.particles[c.a].position.distanceTo(this.particles[c.b].position) - c.length;
      const alpha = c.kind === 'paper' ? 0 : physics.elasticity / 100 * c.length / (this.dimension * .7 * this.referenceMass * h * h);
      const residual = error + alpha * c.lambda;
      if (c.kind === 'paper' ? Math.abs(residual) > 1e-5 : c.lambda < 0 ? Math.abs(residual) > 1e-5 : residual > 1e-5) return false;
    }
    return true;
  }

  /** Solve the chain's coupled distance constraints as a tridiagonal system.
   * Unlike a fixed number of local projections, this transmits tension through
   * light cord nodes attached to heavy paper without artificial extension.
   * Slack spans leave the active set; no cord can exert compression.
   */
  private solveSpans(h: number, physics: PhysicsSettings) {
    const count = this.spans.length;
    for (let i = 0; i < count; i++) {
      const c = this.spans[i], normal = this.normals[i];
      normal.subVectors(this.particles[c.b].position, this.particles[c.a].position);
      const distance = normal.length();
      if (distance > 1e-10) normal.divideScalar(distance);
      this.active[i] = c.kind === 'paper' || distance > c.length || c.lambda < 0;
      const alpha = c.kind === 'paper' ? 0 : physics.elasticity / 100 * c.length / (this.dimension * .7 * this.referenceMass * h * h);
      this.diagonals[i] = this.active[i] ? this.inverseMass[c.a] + this.inverseMass[c.b] + alpha : 1;
      this.rhs[i] = this.active[i] ? -(distance - c.length) - alpha * c.lambda : 0;
    }
    for (let i = 0; i < count - 1; i++) {
      const c = this.spans[i], next = this.spans[i + 1];
      this.upper[i] = this.active[i] && this.active[i + 1] && c.b === next.a
        ? -this.inverseMass[c.b] * this.normals[i].dot(this.normals[i + 1]) : 0;
    }
    // Symmetric Thomas solve. Each distance gradient shares just one node with
    // its neighbor; all directions are sampled before applying corrections.
    for (let i = 1; i < count; i++) {
      const ratio = this.upper[i - 1] / this.diagonals[i - 1];
      this.diagonals[i] -= ratio * this.upper[i - 1];
      this.rhs[i] -= ratio * this.rhs[i - 1];
    }
    for (let i = count - 1; i >= 0; i--) this.changes[i] =
      (this.rhs[i] - (i + 1 < count ? this.upper[i] * this.changes[i + 1] : 0)) / this.diagonals[i];
    for (let i = 0; i < count; i++) {
      const c = this.spans[i];
      const next = c.kind === 'cord' ? Math.min(0, c.lambda + this.changes[i]) : c.lambda + this.changes[i];
      const change = next - c.lambda; c.lambda = next;
      this.particles[c.a].position.addScaledVector(this.normals[i], -this.inverseMass[c.a] * change);
      this.particles[c.b].position.addScaledVector(this.normals[i], this.inverseMass[c.b] * change);
    }
  }

  private solve(constraint: Constraint, h: number, { physics }: RopeOptions) {
    if (physics.stiffness === 0) return;
    const { a, b, length } = constraint;
    const first = this.particles[a].position, second = this.particles[b].position;
    this.difference.subVectors(second, first);
    const distance = this.difference.length();
    if (distance < 1e-10) return;
    const compliance = length / (this.dimension * .7 * this.referenceMass * .002 * physics.stiffness ** 2);
    const alpha = compliance / (h * h), wa = this.inverseMass[a], wb = this.inverseMass[b];
    const increment = (-(distance - length) - alpha * constraint.lambda) / (wa + wb + alpha);
    constraint.lambda += increment;
    first.addScaledVector(this.difference, -wa * increment / distance);
    second.addScaledVector(this.difference, wb * increment / distance);
  }
}
