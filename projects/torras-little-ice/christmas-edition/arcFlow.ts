// The same motion score drives ring displacement and the outward snow current.
// Distance accumulates across beats. Only off-page rings are recycled.
export function createArcFlow(period: number, pitch: number) {
  // Keep the visible beat deliberate. The line spends four seconds
  // expanding and two seconds holding before the next inner line takes over.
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
  const peakSpeed = pitch * 1000 / travelMs / area;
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
    const velocity = peakSpeed * speedShape(q, power);
    return { distance: pitch * (cycle + progress), velocity };
  };
  // The halo follows the same normalized speed curve as the red line,
  // with a short trailing lag. This keeps the light present while the line
  // finishes settling, then lets it fade after the expansion has nearly
  // stopped.
  const glowLagMs = 420 * scoreScale;
  const glow = (time: number) => at(time - glowLagMs).velocity / peakSpeed;
  const snow = (time: number) => {
    // The air follows just after the rings. Each flake retains its own
    // momentum in Winter, so the current can ease out without a hard stop.
    const { velocity } = at(Math.max(0, time - 85));
    return { speed: 1 + 1.15 * velocity / peakSpeed, radial: .9 * velocity };
  };
  return { at, snow, glow, cycleMs, launchMs, travelMs, peakMs, peakSpeed };
}
