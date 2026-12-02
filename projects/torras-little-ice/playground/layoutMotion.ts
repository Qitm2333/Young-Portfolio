/** A width change keeps its current momentum, with one small, damped rebound. */
export function stepLayoutSpring(position: number, velocity: number, target: number, seconds: number) {
  const frequency = 12, damping = .72;
  const drag = frequency * damping;
  const oscillation = frequency * Math.sqrt(1 - damping ** 2);
  const displacement = position - target;
  const decay = Math.exp(-drag * seconds);
  const cosine = Math.cos(oscillation * seconds), sine = Math.sin(oscillation * seconds);
  const nextPosition = target + decay * (displacement * cosine + (velocity + drag * displacement) * sine / oscillation);
  const nextVelocity = decay * (velocity * cosine - (drag * velocity + frequency ** 2 * displacement) * sine / oscillation);
  return Math.abs(nextPosition - target) < .015 && Math.abs(nextVelocity) < .08
    ? { position: target, velocity: 0 } : { position: nextPosition, velocity: nextVelocity };
}

export type FaceRebound = { extension: number; orbit: number; orbitVelocity: number };
const RELEASE_SECONDS = .095;

/** At maximum compression, horizontal speed is zero. The next throw builds
 * from that turn instead of replacing an inward velocity with an outward one.
 * Rotation keeps its incoming tangent while the closed contour releases.
 */
export function faceReleaseAt(elapsed: number, rebound: FaceRebound) {
  const seconds = Math.max(0, elapsed) / 1000;
  const decay = Math.exp(-seconds / RELEASE_SECONDS);
  const memory = (1 + seconds / RELEASE_SECONDS) * decay;
  const remainingOrbit = 3 - rebound.orbit;
  const orbitScale = remainingOrbit * Math.exp(-Math.max(0, rebound.orbitVelocity) * seconds / remainingOrbit);
  return {
    clock: (seconds - RELEASE_SECONDS * (1 - decay)) * 1000,
    extensionOffset: rebound.extension * memory,
    orbitScale,
    orbitOffset: 3 - orbitScale,
  };
}
