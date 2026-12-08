/** Small-angle, coupled pendulums for a local pluck of a suspended cord.
 * Angles are absolute: neighbouring links can counter-rotate instead of moving as a rod.
 * This is a secondary response; the ambient wind and moving support keep their own motion.
 */
export class CordInteraction {
  readonly pitch: number[];
  readonly roll: number[];
  readonly pitchV: number[];
  readonly rollV: number[];
  private readonly tailMass: number[];
  private readonly meanLength: number;
  private readonly torque: number[];
  private readonly acceleration: number[];

  constructor(private readonly lengths: number[], private readonly masses: number[], private readonly gravity: number) {
    const n = lengths.length;
    this.pitch = Array(n).fill(0); this.roll = Array(n).fill(0);
    this.pitchV = Array(n).fill(0); this.rollV = Array(n).fill(0);
    this.torque = Array(n).fill(0); this.acceleration = Array(n).fill(0);
    this.tailMass = masses.map((_, i) => masses.slice(i).reduce((a, b) => a + b, 0));
    this.meanLength = lengths.reduce((a, b) => a + b, 0) / n;
  }

  pluck(node: number, pitch: number, roll: number) {
    for (const [velocity, impulse] of [[this.pitchV, pitch], [this.rollV, roll]] as const) {
      // M_ij = L_i L_j sum(m_k, k >= max(i,j)). Its inverse is tridiagonal.
      // A point impulse initially bends the adjacent links, leaving the rest at rest.
      velocity[node] += impulse * this.meanLength / this.lengths[node];
      if (node + 1 < velocity.length) velocity[node + 1] -= impulse * this.meanLength / this.lengths[node + 1];
      for (let i = 0; i < velocity.length; i++) velocity[i] = Math.max(-6, Math.min(6, velocity[i]));
    }
  }

  step(dt: number) {
    if (dt <= 0) return;
    const steps = Math.ceil(dt * 240), h = dt / steps, n = this.lengths.length;
    for (let step = 0; step < steps; step++) for (const [angle, velocity] of [[this.pitch, this.pitchV], [this.roll, this.rollV]]) {
      for (let i = 0; i < n; i++) this.torque[i] = this.gravity * this.lengths[i] * this.tailMass[i] * (Math.sin(angle[i]) + .025 * velocity[i]);
      for (let i = 0; i < n; i++) {
        const length = this.lengths[i], previous = i ? 1 / this.masses[i - 1] : 0, next = 1 / this.masses[i];
        this.acceleration[i] = -(previous + next) * this.torque[i] / (length * length) - .7 * velocity[i];
        if (i) this.acceleration[i] += previous * this.torque[i - 1] / (length * this.lengths[i - 1]);
        if (i + 1 < n) this.acceleration[i] += next * this.torque[i + 1] / (length * this.lengths[i + 1]);
      }
      for (let i = 0; i < n; i++) {
        velocity[i] += this.acceleration[i] * h;
        angle[i] += velocity[i] * h;
        if (Math.abs(angle[i]) > .85) { angle[i] = Math.sign(angle[i]) * .85; velocity[i] *= -.15; }
      }
    }
  }

  reset() { for (const values of [this.pitch, this.roll, this.pitchV, this.rollV]) values.fill(0); }
}
