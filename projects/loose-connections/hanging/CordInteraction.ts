/** Coupled pendulums for a moving support or a local pluck of a suspended cord.
 * Angles are absolute: neighbouring links can counter-rotate instead of moving as a rod.
 * Support acceleration enters the coupled mass system, so a pull travels through
 * the links instead of prescribing the same bend to the whole strand.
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
      // Limit only the incoming gesture smoothly, preserving existing momentum.
      const pull = 6 * Math.tanh(impulse / 6);
      velocity[node] += pull * this.meanLength / this.lengths[node];
      if (node + 1 < velocity.length) velocity[node + 1] -= pull * this.meanLength / this.lengths[node + 1];
    }
  }

  step(dt: number, restoringScale = 1, dampingScale = 1, support = { pitch: 0, roll: 0 }) {
    if (dt <= 0) return;
    const steps = Math.ceil(dt * 240), h = dt / steps, n = this.lengths.length;
    const axes = [
      [this.pitch, this.pitchV, 6 * Math.tanh(Math.tan(support.pitch) / 6)],
      [this.roll, this.rollV, 6 * Math.tanh(Math.tan(support.roll) / 6)],
    ] as const;
    for (let step = 0; step < steps; step++) for (const [angle, velocity, force] of axes) {
      for (let i = 0; i < n; i++) this.torque[i] = this.gravity * restoringScale * this.lengths[i] * this.tailMass[i] * (Math.sin(angle[i]) - force * Math.cos(angle[i]) + .025 * dampingScale * velocity[i]);
      for (let i = 0; i < n; i++) {
        const length = this.lengths[i], previous = i ? 1 / this.masses[i - 1] : 0, next = 1 / this.masses[i];
        // Air drag increases continuously with speed, without an angle stop or
        // an instantaneous velocity reversal when a large swing passes upright.
        const speed = Math.abs(velocity[i]), fast = Math.max(0, speed - 4);
        this.acceleration[i] = -(previous + next) * this.torque[i] / (length * length)
          - dampingScale * (.7 + .04 * speed + .15 * fast * fast) * velocity[i];
        if (i) this.acceleration[i] += previous * this.torque[i - 1] / (length * this.lengths[i - 1]);
        if (i + 1 < n) this.acceleration[i] += next * this.torque[i + 1] / (length * this.lengths[i + 1]);
      }
      for (let i = 0; i < n; i++) {
        velocity[i] += this.acceleration[i] * h;
        angle[i] += velocity[i] * h;
      }
    }
  }

  reset() { for (const values of [this.pitch, this.roll, this.pitchV, this.rollV]) values.fill(0); }
}
