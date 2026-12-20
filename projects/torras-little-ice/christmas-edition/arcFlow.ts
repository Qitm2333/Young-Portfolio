// The same motion score drives ring displacement and the outward snow current.
// Distance accumulates across beats. Only off-page rings are recycled.
export function createArcFlow(period: number, pitch: number) {
  // Keep the visible beat deliberate. The line spends four seconds
  // expanding and two seconds drifting before the next inner line takes over.
  // Scale from the current night pulse so a future period change preserves the
  // same proportion.
  const scoreScale = period / 10500;
  const cycleMs = 6500 * scoreScale;
  const launchMs = 500 * scoreScale;
  const travelMs = 4000 * scoreScale;
  // A narrow, asymmetric crest follows the hand-drawn speed reference.
  // Both sides meet at the same speed with zero acceleration at the crest.
  const peakAt = .55;
  const risePower = 8, fallPower = 6;
  const area = peakAt * 2 / (risePower + 2) + (1 - peakAt) * 2 / (fallPower + 2);
  // Reserve a fifth of each ribbon interval for steady outward travel.
  // The remaining distance supplies the pulse, preserving one interval per beat.
  const driftShare = .2;
  const minSpeed = pitch * driftShare * 1000 / cycleMs;
  const pulsePitch = pitch * (1 - driftShare);
  const pulsePeakSpeed = pulsePitch * 1000 / travelMs / area;
  const peakSpeed = minSpeed + pulsePeakSpeed;
  const peakMs = launchMs + travelMs * peakAt;
  const speedShape = (q: number, power: number) => q ** power * (power + 1 - power * q);
  const integral = (q: number, power: number) => q ** (power + 1) * (1 - power * q / (power + 2));
  const at = (time: number) => {
    const cycle = Math.floor(time / cycleMs);
    const phase = time - cycle * cycleMs;
    const p = Math.max(0, Math.min(1, (phase - launchMs) / travelMs));
    const rising = p <= peakAt;
    const q = rising ? p / peakAt : (1 - p) / (1 - peakAt);
    const power = rising ? risePower : fallPower;
    // Integrate the velocity exactly so distance and speed remain consistent.
    const progress = rising ? peakAt * integral(q, power) / area
      : 1 - (1 - peakAt) * integral(q, power) / area;
    const pulse = speedShape(q, power);
    const pulseDistance = pulsePitch * (cycle + progress);
    const velocity = minSpeed + pulsePeakSpeed * pulse;
    const distance = minSpeed * time / 1000 + pulseDistance;
    // Integrate the shared rotation boost using accumulated radial travel.
    // Each lane keeps its own base speed during the drift and peaks at 2.5x.
    const orbitMs = time + 1.5 * 1000 * pulseDistance / pulsePeakSpeed;
    return { distance, velocity, pulse, orbitMs };
  };
  // Keep the original rise. After the crest, ease the light's clock from
  // rest to normal speed over 720ms, leaving the fade 360ms behind.
  const glowLagMs = 420 * scoreScale;
  const releaseLagMs = 360 * scoreScale;
  const glow = (time: number) => {
    const t = time - glowLagMs;
    const phase = t - Math.floor(t / cycleMs) * cycleMs;
    const elapsed = phase - peakMs;
    if (elapsed <= 0) return at(phase).pulse;
    const release = elapsed < 2 * releaseLagMs
      ? elapsed * elapsed / (4 * releaseLagMs)
      : elapsed - releaseLagMs;
    return at(peakMs + release).pulse;
  };
  const snow = (time: number) => {
    // The air follows just after the rings. Each flake retains its own
    // momentum in Winter, so the current can ease out without a hard stop.
    const { velocity, pulse } = at(Math.max(0, time - 85));
    return { speed: 1 + 1.15 * pulse, radial: .9 * velocity };
  };
  return { at, snow, glow, cycleMs, launchMs, travelMs, peakMs, peakSpeed, minSpeed };
}
