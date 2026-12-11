import { pathLengths, type Point } from './phrase-layout';

export const SPOOL_DURATION = 10.8;
export const SPOOL_FEED_END = 4.8;
export const SPOOL_PULL_START = 5.5;
export const SPOOL_PULL_END = 9.3;
const TAU = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp(x); return t * t * t * (10 + t * (-15 + 6 * t)); };
const rampIntegral = (t: number, r: number) => t <= 0 ? 0 : t < r ? t / 2 - r * Math.sin(Math.PI * t / r) / (2 * Math.PI) : t - r / 2;

export function spoolTiming(time: number, width: number, height: number) {
  const t = ((time % SPOOL_DURATION) + SPOOL_DURATION) % SPOOL_DURATION;
  const unit = Math.min(width, height), total = unit * 5.2;
  const u = Math.min(t, SPOOL_FEED_END), ramp = .65;
  // Integrating feed velocity keeps acceleration continuous without spending
  // half the entrance easing towards the actual transport speed.
  const progress = (rampIntegral(u, ramp) - rampIntegral(u - SPOOL_FEED_END + ramp, ramp)) / (SPOOL_FEED_END - ramp);
  const feed = height * .12 + (total - height * .12) * progress;
  const pull = ease((t - SPOOL_PULL_START) / (SPOOL_PULL_END - SPOOL_PULL_START));
  return { time: t, feed, total, pull,
    phase: t < SPOOL_FEED_END ? 'feed' : t < SPOOL_PULL_START ? 'hold' : t < SPOOL_PULL_END ? 'pull' : 'clear' };
}

/** An inextensible planar strand driven by a travelling bend field. Integrating
 * unit tangents gives material coordinates directly: no projected coil, no path
 * resampling, and no pose interpolation. Excess injected length increases bend
 * amplitude; a tension front removes that slack from the leading end first.
 * This is an art-directed rod model, not a general-purpose dynamics solver. */
export function spoolFrame(time: number, width: number, height: number) {
  const timing = spoolTiming(time, width, height);
  const { feed, pull, time: t } = timing, unit = Math.min(width, height);
  const count = 640, ds = feed / count;
  const lead = unit * .48, slack = Math.max(0, feed - lead);
  const span = Math.min(feed, lead + height * .48 * Math.tanh(slack / (height * .48)));
  const tailY = height * 1.06 - height * 1.4 * pull ** 3;
  // Short end sections stay straight. The material receives a continuously
  // transported curvature wave, with slow, unequal modulation rather than noise.
  const bends = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const s = (i + .5) * ds, m = feed - s;
    const neck = ease(s / (unit * .22)) * ease(m / (unit * .25));
    const phase = TAU * s / (unit * 1.15) - t * .75 + .38 * Math.sin(s / unit * 1.3 - t * .31);
    const unequal = .92 + .08 * Math.sin(s / unit * 2.1 - t * .48 + .6);
    bends[i] = neck * unequal * (Math.sin(phase) + .12 * Math.sin(phase * 2 + .65));
  }
  const integrate = (amplitude: number, release: boolean, output = false, bias = 0) => {
    const points: Point[] = output ? [{ x: 0, y: 0 }] : [];
    let x = 0, y = 0;
    for (let i = 0; i < count; i++) {
      const m = 1 - (i + .5) / count;
      const gate = release ? 1 - ease((pull * 1.6 - m) / .6) : 1;
      const angle = -Math.PI / 2 + (amplitude * bends[i] + bias) * gate;
      x += ds * Math.cos(angle); y += ds * Math.sin(angle);
      if (output) points.push({ x, y });
    }
    return { x, y, points };
  };
  // Solve slack against endpoint separation with a scalar bracket. A two-variable
  // heading/amplitude Newton solve can change branches as folds pass the nozzle.
  let lo = 0, hi = 2.9;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2, p = integrate(mid, false);
    if (Math.hypot(p.x, p.y) > span) lo = mid; else hi = mid;
  }
  const amplitude = (lo + hi) / 2;
  const rest = integrate(amplitude, false);
  const bias = -Math.PI / 2 - Math.atan2(rest.y, rest.x);
  const beta = Math.atan2(Math.sin(bias), Math.cos(bias));
  const raw = integrate(amplitude, true, true, beta).points;
  const points = raw.map(p => ({ x: width * .5 + p.x, y: tailY + p.y })).reverse();
  const lengths = pathLengths(points);
  return { ...timing, points, lengths, bendAmplitude: amplitude, rise: tailY - points[0].y };
}
