export const DEFAULT_OPENING_SPEED = .65;

// Exact damped spring step. Keep velocity when a tap reverses the target.
export function advanceSpan(span: number, velocity: number, open: boolean, dt: number, target = Number(open)) {
  const offset = span - target;
  const decay = open ? 15 : 27;
  const frequency = open ? 12 : 0;
  const damping = Math.exp(-decay * dt);
  const cosine = Math.cos(frequency * dt);
  // Critical damping on the way in keeps the pins from crossing.
  const sine = frequency ? Math.sin(frequency * dt) / frequency : dt;
  const slope = velocity + decay * offset;
  const displacement = damping * (offset * cosine + slope * sine);
  const speed = damping * (slope * cosine - offset * frequency * frequency * sine) - decay * displacement;
  if (Math.abs(displacement) < .0005 && Math.abs(speed) < .025) return { span: target, velocity: 0 };
  return { span: target + displacement, velocity: speed };
}
