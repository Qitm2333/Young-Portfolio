const modeCount = 18;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Broaden the outer turn without holding a pose. The same clock drives both
 * the bracket contour and its string, then smoothly regains normal speed. */
export function stringRecoilClock(elapsed: number) {
  const time = Math.max(0, elapsed);
  const release = 210, initialRate = .35;
  const delay = (1 - initialRate) * release * -Math.expm1(-time / release);
  return time - delay;
}

export function stringSpan(rest: number, target: number, strain: number) {
  return rest + (Math.max(rest, target) - rest) * clamp(strain, 0, 1.15);
}

export function stringProfile(position: number, sample: number) {
  const at = clamp(position, .035, .965);
  return sample <= at ? sample / at : (1 - sample) / (1 - at);
}

function coefficients(position: number) {
  const at = clamp(position, .035, .965);
  const values = Array.from({ length: modeCount }, (_, index) => {
    const mode = index + 1;
    return 2 * Math.sin(mode * Math.PI * at) / ((mode * Math.PI) ** 2 * at * (1 - at));
  });
  const peak = values.reduce((sum, value, index) => sum + value * Math.sin((index + 1) * Math.PI * at), 0);
  return values.map(value => value / Math.max(.01, peak));
}

export class StringMotion {
  private displacement = new Float64Array(modeCount);
  private velocity = new Float64Array(modeCount);

  sample(position: number) {
    if (position <= 0 || position >= 1) return 0;
    let value = 0;
    for (let index = 0; index < modeCount; index++) {
      value += this.displacement[index] * Math.sin((index + 1) * Math.PI * position);
    }
    return value;
  }

  /** A finite contact patch keeps a block from exciting needle-like high modes. */
  private contactModes(position: number, radius: number) {
    const at = clamp(position, .015, .985);
    return Array.from({ length: modeCount }, (_, index) => {
      const mode = index + 1;
      return Math.sin(mode * Math.PI * at) * Math.exp(-.5 * (mode * Math.PI * radius) ** 2);
    });
  }

  contact(position: number, radius: number) {
    const modes = this.contactModes(position, radius);
    let displacement = 0, velocity = 0, inverseMass = 0;
    for (let index = 0; index < modeCount; index++) {
      displacement += modes[index] * this.displacement[index];
      velocity += modes[index] * this.velocity[index];
      inverseMass += modes[index] ** 2 * 6;
    }
    return { displacement, velocity, inverseMass };
  }

  contactImpulse(position: number, radius: number, impulse: number) {
    const modes = this.contactModes(position, radius);
    for (let index = 0; index < modeCount; index++) this.velocity[index] += modes[index] * impulse * 6;
  }

  contactCorrection(position: number, radius: number, correction: number) {
    const modes = this.contactModes(position, radius);
    for (let index = 0; index < modeCount; index++) this.displacement[index] += modes[index] * correction * 6;
  }

  damp(seconds: number, rate: number) {
    const decay = Math.exp(-seconds * rate);
    for (let index = 0; index < modeCount; index++) this.velocity[index] *= decay;
  }

  release(position: number, pull: number, fingerVelocity = 0) {
    const profile = coefficients(position);
    for (let index = 0; index < modeCount; index++) {
      this.displacement[index] += profile[index] * pull;
      this.velocity[index] += profile[index] * clamp(fingerVelocity * .22, -320, 320);
    }
  }

  pluck(position: number, impulse = -190) {
    const profile = coefficients(position);
    for (let index = 0; index < modeCount; index++) this.velocity[index] += profile[index] * impulse;
  }

  advance(seconds: number, span: number, stiffness = 1) {
    const tension = Math.sqrt(320 / clamp(span, 36, 900));
    const fundamental = clamp(25 * tension, 17, 48) * stiffness;
    const dt = clamp(seconds, 0, .05);
    for (let index = 0; index < modeCount; index++) {
      const mode = index + 1;
      const omega = fundamental * mode;
      const damping = .047 + mode * .016;
      const damped = omega * Math.sqrt(1 - damping * damping);
      const decay = Math.exp(-damping * omega * dt);
      const angle = damped * dt;
      const cosine = Math.cos(angle), sine = Math.sin(angle);
      const x = this.displacement[index], v = this.velocity[index];
      const tangent = (v + damping * omega * x) / damped;
      const shape = x * cosine + tangent * sine;
      this.displacement[index] = decay * shape;
      this.velocity[index] = decay * (-damping * omega * shape - x * damped * sine + tangent * damped * cosine);
    }
  }

  get active() {
    for (let index = 0; index < modeCount; index++) {
      if (Math.abs(this.displacement[index]) > .025 || Math.abs(this.velocity[index]) > 1.5) return true;
    }
    return false;
  }

  clear() {
    this.displacement.fill(0);
    this.velocity.fill(0);
  }
}

export type StringFrame = {
  width: number;
  height: number;
  phase: 'rest' | 'aligning' | 'opening' | 'open' | 'closing';
  span: number;
  maxSpan?: number;
  strain: number;
  reduced: boolean;
};
