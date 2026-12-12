import type { Point } from './phrase-layout';

export const SLACK_FEED_DURATION = 5.6;
// Higher material resolution keeps added length from becoming a few oversized
// links that read as closed loops instead of a continuously fed strand.
const NODE_COUNT = 240;
const FEED_SURPLUS = 2.8;
const FEED_RAMP_DURATION = 3.15;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export type SlackFeedState = {
  width: number;
  height: number;
  points: Float64Array;
  previous: Float64Array;
  elapsed: number;
  feed: number;
};

/** Start with a taut strand between two anchors. The feed length is then
 * introduced at the nozzle; the jet acts only on the first few links, so a
 * buckle has to travel through the rope instead of being drawn everywhere. */
export function createSlackFeed(width: number, height: number): SlackFeedState {
  const points = new Float64Array(NODE_COUNT * 2);
  const previous = new Float64Array(NODE_COUNT * 2);
  const top = height * .11, bottom = height * .89;
  for (let i = 0; i < NODE_COUNT; i++) {
    const u = i / (NODE_COUNT - 1), k = i * 2;
    // Sub-pixel asymmetry is enough to let a physical buckle choose its side.
    const seed = Math.sin(i * 1.73 + .4) * Math.sin(i * .29 + 1.1);
    points[k] = width * .5 + Math.sin(u * Math.PI) * seed * width * .0004;
    points[k + 1] = top + (bottom - top) * u;
    previous[k] = points[k]; previous[k + 1] = points[k + 1];
  }
  points[0] = previous[0] = width * .5; points[1] = previous[1] = top;
  const end = (NODE_COUNT - 1) * 2;
  points[end] = previous[end] = width * .5; points[end + 1] = previous[end + 1] = bottom;
  return { width, height, points, previous, elapsed: 0, feed: height * .78 };
}

/**
 * A deliberately small 2-D rope experiment, not a literal recreation of the
 * reference. Added material increases arc length between fixed anchors. A
 * localized downward jet introduces it at the top; gravity, inertia, bending
 * and self-contact determine where the slack folds and settles.
 */
export function stepSlackFeed(state: SlackFeedState, dt: number, feedRate = 1) {
  const h = Math.max(0, Math.min(dt, 1 / 30));
  if (!h) return;
  const rate = Math.max(.2, Math.min(2, feedRate));
  const priorElapsed = state.elapsed;
  state.elapsed += h * rate;

  // Keep feeding through most of the visible build. Finishing the length ramp
  // in ~2 seconds made the remaining half of the clip read as a frozen pose.
  const rampAt = (time: number) => clamp01((time - .2) / FEED_RAMP_DURATION);
  const progress = rampAt(state.elapsed);
  const previousProgress = rampAt(priorElapsed);
  const span = state.height * .78;
  state.feed = span * (1 + FEED_SURPLUS * progress);
  const baseRest = span / (NODE_COUNT - 1);
  const surplus = span * FEED_SURPLUS * progress;
  // Keep the upper lead mostly taut and concentrate new arc length near the
  // receiving end. As feed accumulates, that active zone expands upward.
  const foldFront = .86 - .55 * progress;
  const restWeights = new Float64Array(NODE_COUNT - 1);
  let weightTotal = 0;
  for (let i = 0; i < NODE_COUNT - 1; i++) {
    const u = (i + .5) / (NODE_COUNT - 1);
    const ramp = clamp01((u - foldFront) / .1);
    const weight = ramp * ramp * (3 - 2 * ramp);
    restWeights[i] = weight;
    weightTotal += weight;
  }
  const restLengths = new Float64Array(NODE_COUNT - 1);
  for (let i = 0; i < restLengths.length; i++) {
    restLengths[i] = baseRest + surplus * restWeights[i] / Math.max(1e-8, weightTotal);
  }
  const feedVelocity = span * FEED_SURPLUS * (progress - previousProgress) / h;
  const { points: p, previous: old, width, height } = state;
  const dt2 = h * h, damping = Math.exp(-1.7 * h), last = NODE_COUNT - 1;
  // An invisible receiving plane gives the accumulated slack somewhere to
  // settle. It is only a collision condition: nothing is drawn in the artwork.
  const floorY = height * .905;

  for (let i = 1; i < last; i++) {
    const k = i * 2, x = p[k], y = p[k + 1];
    const vx = (x - old[k]) * damping, vy = (y - old[k + 1]) * damping;

    // The moving feed front is where new slack enters the active strand.
    // Applying thrust at the top anchor (as before) moved the taut lead but
    // did not actually drive the folds where surplus length was introduced.
    const u = i / last;
    const nozzle = Math.exp(-Math.abs(u - (foldFront + .025)) / .035);
    const lateralDrift = .42 * Math.sin(state.elapsed * .83 + i * .13)
      + .18 * Math.sin(state.elapsed * .37 - i * .31);
    const thrust = feedVelocity * .38 * nozzle;
    // The first folds collect at the receiving end, then the compressed zone
    // grows upward as more material arrives. This is the spatial consequence
    // of feeding into a fixed span, not a pre-drawn stack of identical loops.
    const foldRamp = clamp01((u - foldFront) / .1);
    const foldZone = foldRamp * foldRamp * (3 - 2 * foldRamp);
    const foldNoise = Math.sin(state.elapsed * .65 + i * .21)
      + .32 * Math.sin(state.elapsed * .31 - i * .37);
    // A restrained, slowly varying disturbance breaks perfect symmetry at
    // the buckle front without sweeping the entire strand sideways.
    // Keep low-level motion alive after feed-rate eases out; otherwise the
    // formed coil quickly reads as a held drawing rather than loose material.
    const receivingImpulse = width * .42 * progress * foldZone * foldNoise;
    const gravity = height * .72;
    p[k] = x + vx + (thrust * lateralDrift + receivingImpulse) * dt2;
    p[k + 1] = y + vy + (gravity + thrust) * dt2;
    old[k] = x; old[k + 1] = y;
  }

  // A soft field boundary prevents the test from losing the line off-screen;
  // there is no hard-wall bounce.
  const margin = width * .07;
  for (let i = 1; i < last; i++) {
    const k = i * 2;
    if (p[k] < margin) p[k] += (margin - p[k]) * .035;
    if (p[k] > width - margin) p[k] -= (p[k] - (width - margin)) * .035;
  }

  // Position-based rope constraints. The two-link constraint is intentionally
  // soft: the old value made the whole strand read as a rigid spline.
  for (let iteration = 0; iteration < 20; iteration++) {
    for (let i = 0; i < last; i++) {
      const a = i * 2, b = a + 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
      const d = Math.hypot(dx, dy) || 1e-9, error = (d - restLengths[i]) / d;
      if (i === 0) { p[b] -= dx * error; p[b + 1] -= dy * error; }
      else if (i === last - 1) { p[a] += dx * error; p[a + 1] += dy * error; }
      else { p[a] += dx * error * .5; p[a + 1] += dy * error * .5; p[b] -= dx * error * .5; p[b + 1] -= dy * error * .5; }
    }

    // Weak curvature preference; it rounds a fold without forcing an almost
    // straight tangent through the entire chain.
    for (let i = 1; i < last; i++) {
      const a = (i - 1) * 2, b = (i + 1) * 2;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1e-9;
      const target = (restLengths[i - 1] + restLengths[i]) * .985;
      const error = (d - target) / d * .012;
      p[a] += dx * error; p[a + 1] += dy * error;
      p[b] -= dx * error; p[b + 1] -= dy * error;
    }

    // Self-contact keeps neighboring folds from passing through each other.
    // Ignore nearby links on the same local arc; only non-local material pairs
    // repel, yielding soft, visibly separated overlaps rather than a hard wall.
    // Strand thickness is independent of local rest length. Scaling this with
    // the fed links inflated collisions into large round knots.
    const contactBase = Math.max(3.2, baseRest * .58);
    for (let i = 0; i < last; i++) {
      const a = i * 2;
      for (let j = i + 3; j < NODE_COUNT; j++) {
        const b = j * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
        const d2 = dx * dx + dy * dy;
        // Nodes become farther apart where material has been fed in. Their
        // contact radius must scale with those links or a long, slack span can
        // tunnel through another turn between its sparse point samples.
        const contact = Math.max(contactBase, (restLengths[i] + restLengths[Math.min(j, last - 1)]) * .36);
        const contact2 = contact * contact;
        if (d2 >= contact2 || d2 < 1e-8) continue;
        const d = Math.sqrt(d2), push = (contact - d) / d * .2;
        const wi = i === 0 || i === last ? 0 : .5;
        const wj = j === 0 || j === last ? 0 : .5;
        const sum = wi + wj || 1;
        p[a] -= dx * push * wi / sum; p[a + 1] -= dy * push * wi / sum;
        p[b] += dx * push * wj / sum; p[b + 1] += dy * push * wj / sum;
      }
    }

    // Inelastic contact with the lower receiving plane. This turns downward
    // feed into an upward-growing pile rather than a full-height wandering S.
    for (let i = 1; i < last; i++) {
      const k = i * 2;
      if (p[k + 1] > floorY) {
        p[k + 1] = floorY;
        old[k + 1] = Math.min(old[k + 1], floorY);
        old[k] = p[k] - (p[k] - old[k]) * .32;
      }
    }

    p[0] = width * .5; p[1] = height * .11;
    const end = last * 2; p[end] = width * .5; p[end + 1] = height * .89;
  }

  // A rope pile needs tangential friction as well as non-penetration. Without
  // it, every new fold slides across the previous one and the heap collapses
  // into a single flat scribble. Apply a small Coulomb-like velocity loss only
  // to actual non-local contacts, after positional solving is complete.
  for (let i = 1; i < last - 1; i++) {
    const a = i * 2;
    for (let j = i + 3; j < last; j++) {
      const b = j * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
      const d2 = dx * dx + dy * dy;
      const frictionRadius = Math.max(3.2, baseRest * .58,
        (restLengths[Math.min(i, last - 1)] + restLengths[Math.min(j, last - 1)]) * .36);
      if (d2 >= frictionRadius * frictionRadius || d2 < 1e-8) continue;
      const d = Math.sqrt(d2), tx = -dy / d, ty = dx / d;
      const viX = p[a] - old[a], viY = p[a + 1] - old[a + 1];
      const vjX = p[b] - old[b], vjY = p[b + 1] - old[b + 1];
      const relativeTangent = (viX - vjX) * tx + (viY - vjY) * ty;
      const impulse = relativeTangent * .22;
      old[a] += tx * impulse * .5; old[a + 1] += ty * impulse * .5;
      old[b] -= tx * impulse * .5; old[b + 1] -= ty * impulse * .5;
    }
  }
}

export function slackFeedPoints(state: SlackFeedState): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < state.points.length; i += 2) result.push({ x: state.points[i], y: state.points[i + 1] });
  return result;
}
