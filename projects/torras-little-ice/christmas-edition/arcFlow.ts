// The same motion score drives ring displacement and the outward snow current.
// Distance accumulates across beats. Only off-page rings are recycled.
export function createArcFlow(period: number, pitch: number) {
  // Keep the visible beat deliberate. The line spends three seconds
  // expanding and three seconds holding before the next inner line takes over.
  // Scale from the current night pulse so a future period change preserves the
  // same proportion.
  const scoreScale = period / 10500;
  const cycleMs = 6500 * scoreScale;
  const launchMs = 500 * scoreScale;
  const travelMs = 3000 * scoreScale;
  // Septic smoothstep peaks at 2.1875 and has flatter launch and landing edges.
  const peakSpeed = pitch * 1000 / travelMs * 2.1875;
  const at = (time: number) => {
    const cycle = Math.floor(time / cycleMs);
    const phase = time - cycle * cycleMs;
    const p = Math.max(0, Math.min(1, (phase - launchMs) / travelMs));
    // Septic smoothstep gives the launch and landing more breathing room.
    // Its first three derivatives are flat at both holds, which removes the
    // tiny kick that is visible when the expanding line starts or settles.
    const p2 = p * p;
    const p3 = p2 * p;
    const progress = p2 * p2 * (35 - 84 * p + 70 * p2 - 20 * p3);
    const velocity = pitch * 1000 / travelMs * 140 * p3 * (1 - p) * (1 - p) * (1 - p);
    return { distance: pitch * (cycle + progress), velocity };
  };
  // A separate low-frequency halo pulse keeps the light field alive while
  // the red line settles. It is periodic, so the next beat starts without a
  // visible jump at the cycle boundary.
  const glow = (time: number) => .5 - .5 * Math.cos(2 * Math.PI * (time / cycleMs));
  const snow = (time: number) => {
    // The air follows just after the rings. Each flake retains its own
    // momentum in Winter, so the current can ease out without a hard stop.
    const { velocity } = at(Math.max(0, time - 85));
    return { speed: 1 + 1.15 * velocity / peakSpeed, radial: .9 * velocity };
  };
  return { at, snow, glow, cycleMs, launchMs, travelMs };
}
