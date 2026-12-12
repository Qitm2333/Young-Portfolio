import type { Point } from './phrase-layout';

export const SLACK_FEED_DURATION = 5.6;
const TOP_ANCHOR = -.15, BOTTOM_ANCHOR = 1.15;
// Spatial guides bound the working span, not the shape of the folds. The
// bottom guide feeds upward; the top material endpoint never moves.
const TOP_GUIDE = .38, INLET = .80;
const INITIAL_SEGMENTS = 48;
const FEED_SURPLUS = 1.4, FEED_DURATION = 2.7;
const SOLVER_ITERATIONS = 32;
const MAX_TURN = .32;
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export type SlackFeedState = {
  width: number;
  height: number;
  points: Float64Array;
  previous: Float64Array;
  /** Stable material identities. Zero denotes a spatial guide, not material. */
  materialIds: Uint32Array;
  nextMaterialId: number;
  elapsed: number;
  feed: number;
  spacing: number;
  /** Exposed length between the inlet and the most recently inserted node. */
  inletLength: number;
  supplied: number;
};

export function createSlackFeed(width: number, height: number): SlackFeedState {
  const spacing = height * (INLET - TOP_GUIDE) / INITIAL_SEGMENTS;
  const count = INITIAL_SEGMENTS + 3;
  const points = new Float64Array(count * 2);
  const materialIds = new Uint32Array(count);
  points[0] = width * .5; points[1] = height * TOP_ANCHOR;
  for (let i = 0; i <= INITIAL_SEGMENTS; i++) {
    const u = i / INITIAL_SEGMENTS, k = (i + 1) * 2;
    // One smooth, sub-pixel imperfection chooses a buckling direction. No
    // per-node noise, elapsed-time oscillation, gravity or ambient wind.
    points[k] = width * .5 + height * .0008 * Math.sin(u * Math.PI) * Math.sin(u * Math.PI * 2);
    points[k + 1] = height * TOP_GUIDE + spacing * i;
    if (i < INITIAL_SEGMENTS) materialIds[i + 1] = i + 1;
  }
  points[count * 2 - 2] = width * .5;
  points[count * 2 - 1] = height * BOTTOM_ANCHOR;
  return {
    width, height, points, previous: points.slice(), materialIds,
    nextMaterialId: INITIAL_SEGMENTS + 1, elapsed: 0,
    feed: height * (BOTTOM_ANCHOR - TOP_ANCHOR), spacing,
    inletLength: spacing, supplied: 0,
  };
}

/** A short velocity ramp at each end of otherwise steady material delivery. */
function feedProgress(time: number) {
  const u = clamp01((time - .2) / FEED_DURATION), ease = .1;
  if (u < ease) return u * u / (2 * ease * (1 - ease));
  if (u > 1 - ease) return 1 - (1 - u) ** 2 / (2 * ease * (1 - ease));
  return (u - ease * .5) / (1 - ease);
}

/** Insert material only at the inlet. Never change existing rest lengths. */
function supplyMaterial(state: SlackFeedState, length: number) {
  state.inletLength += length;
  while (state.inletLength > state.spacing + 1e-8) {
    state.inletLength -= state.spacing;
    const old = state.points, previous = state.previous, size = old.length;
    const points = new Float64Array(size + 2), history = new Float64Array(size + 2);
    const ids = new Uint32Array(state.materialIds.length + 1);
    // Preserve all old material and velocities, then append before the two
    // spatial guides. Array indices never reorder existing material.
    points.set(old.subarray(0, size - 4));
    history.set(previous.subarray(0, size - 4));
    ids.set(state.materialIds.subarray(0, state.materialIds.length - 2));
    const k = size - 4;
    points[k] = state.width * .5;
    // Integration will advance this new free node by `length` this step.
    // Include that offset here even when several nodes enter in one step;
    // otherwise they are born inverted and immediately form tiny loops.
    points[k + 1] = state.height * INLET - state.inletLength + length;
    history[k] = points[k]; history[k + 1] = points[k + 1] + length;
    ids[k / 2] = state.nextMaterialId++;
    points.set(old.subarray(size - 4), size - 2);
    history.set(previous.subarray(size - 4), size - 2);
    state.points = points; state.previous = history; state.materialIds = ids;
  }
  state.supplied += length;
  state.feed = state.height * (BOTTOM_ANCHOR - TOP_ANCHOR) + state.supplied;
}

function substep(state: SlackFeedState, h: number, rate: number) {
  const before = state.elapsed;
  state.elapsed += h * rate;
  const delivered = state.height * FEED_SURPLUS * (feedProgress(state.elapsed) - feedProgress(before));
  supplyMaterial(state, delivered);
  const { points: p, previous: old, spacing, width, height } = state;
  const count = p.length / 2, driven = count - 3, freeEnd = count - 4;
  const damping = Math.exp(-5 * h), diameter = height * .008;
  const inverseMass = (i: number) => i >= 3 && i <= freeEnd ? 1 : 0;

  for (let i = 3; i <= freeEnd; i++) {
    const k = i * 2, x = p[k], y = p[k + 1];
    p[k] += (x - old[k]) * damping; p[k + 1] += (y - old[k + 1]) * damping;
    old[k] = x; old[k + 1] = y;
  }
  const pinGuides = () => {
    p[0] = width * .5; p[1] = height * TOP_ANCHOR;
    p[2] = width * .5; p[3] = height * TOP_GUIDE;
    p[4] = width * .5; p[5] = height * TOP_GUIDE + spacing;
    p[driven * 2] = width * .5; p[driven * 2 + 1] = height * INLET - state.inletLength;
    p[(count - 2) * 2] = width * .5; p[(count - 2) * 2 + 1] = height * INLET;
    p[(count - 1) * 2] = width * .5; p[(count - 1) * 2 + 1] = height * BOTTOM_ANCHOR;
  };
  pinGuides();

  const resolveContact = (vertex: number, segment: number) => {
    const k = vertex * 2, a = segment * 2, b = a + 2;
    const ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], squared = ex * ex + ey * ey;
    if (squared < 1e-10) return;
    const t = clamp01(((p[k] - p[a]) * ex + (p[k + 1] - p[a + 1]) * ey) / squared);
    const dx = p[k] - p[a] - t * ex, dy = p[k + 1] - p[a + 1] - t * ey;
    const d2 = dx * dx + dy * dy;
    if (d2 >= diameter * diameter || d2 < 1e-10) return;
    const wa = inverseMass(vertex), wb = inverseMass(segment), wc = inverseMass(segment + 1), u = 1 - t;
    const denominator = wa + wb * u * u + wc * t * t;
    if (!denominator) return;
    const distance = Math.sqrt(d2), push = (diameter - distance) * .8 / (distance * denominator);
    p[k] += wa * dx * push; p[k + 1] += wa * dy * push;
    p[a] -= wb * u * dx * push; p[a + 1] -= wb * u * dy * push;
    p[b] -= wc * t * dx * push; p[b + 1] -= wc * t * dy * push;
  };

  for (let iteration = 0; iteration < SOLVER_ITERATIONS; iteration++) {
    // Alternate sweep direction so constraint propagation does not favor one end.
    for (let e = 0; e < driven - 1; e++) {
      const i = iteration % 2 === 0 ? driven - 1 - e : 1 + e, j = i + 1;
      const a = i * 2, b = j * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
      const distance = Math.hypot(dx, dy) || 1e-9;
      const wa = inverseMass(i), wb = inverseMass(j), sum = wa + wb;
      if (!sum) continue;
      const error = (distance - spacing) / (distance * sum);
      p[a] += dx * error * wa; p[a + 1] += dy * error * wa;
      p[b] -= dx * error * wb; p[b + 1] -= dy * error * wb;
    }

    // A material-scale turn limit removes tiny alternating wrinkles without
    // continually applying straightening forces to broad, settled folds.
    for (let i = 2; i <= driven; i++) {
      const a = (i - 1) * 2, b = i * 2, c = (i + 1) * 2;
      const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], bx = p[c] - p[b], by = p[c + 1] - p[b + 1];
      const la = ax * ax + ay * ay, lb = bx * bx + by * by;
      if (la < 1e-8 || lb < 1e-8) continue;
      const angle = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
      const excess = angle - Math.max(-MAX_TURN, Math.min(MAX_TURN, angle));
      if (Math.abs(excess) < 1e-6) continue;
      const gax = -ay / la, gay = ax / la, gcx = -by / lb, gcy = bx / lb;
      const gbx = -gax - gcx, gby = -gay - gcy;
      const wa = inverseMass(i - 1), wb = inverseMass(i), wc = inverseMass(i + 1);
      const denominator = wa * (gax * gax + gay * gay) + wb * (gbx * gbx + gby * gby) + wc * (gcx * gcx + gcy * gcy);
      if (!denominator) continue;
      const lambda = -excess * .65 / denominator;
      p[a] += wa * lambda * gax; p[a + 1] += wa * lambda * gay;
      p[b] += wb * lambda * gbx; p[b + 1] += wb * lambda * gby;
      p[c] += wc * lambda * gcx; p[c + 1] += wc * lambda * gcy;
    }

    if (iteration % 4 === 3) {
      // Segment capsules instead of point samples; collision width never grows
      // with delivered length. Nearby material neighbors are not self-contact.
      for (let i = 2; i < driven; i++) for (let j = i + 4; j < driven; j++) {
        const a = i * 2, b = j * 2;
        if (Math.max(p[a], p[a + 2]) + diameter < Math.min(p[b], p[b + 2]) ||
            Math.max(p[b], p[b + 2]) + diameter < Math.min(p[a], p[a + 2]) ||
            Math.max(p[a + 1], p[a + 3]) + diameter < Math.min(p[b + 1], p[b + 3]) ||
            Math.max(p[b + 1], p[b + 3]) + diameter < Math.min(p[a + 1], p[a + 3])) continue;
        resolveContact(i, j); resolveContact(i + 1, j);
        resolveContact(j, i); resolveContact(j + 1, i);
      }
    }
    pinGuides();
  }

  // Contact loses relative sliding velocity, not position. There is no global
  // freeze or positional animation masking the actual material simulation.
  for (let i = 3; i <= freeEnd; i++) for (let j = i + 4; j <= freeEnd; j++) {
    const a = i * 2, b = j * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1];
    const distance = Math.hypot(dx, dy);
    if (distance > diameter * 1.8 || distance < 1e-8) continue;
    const vx = (p[a] - old[a]) - (p[b] - old[b]), vy = (p[a + 1] - old[a + 1]) - (p[b + 1] - old[b + 1]);
    old[a] += vx * .35; old[a + 1] += vy * .35;
    old[b] -= vx * .35; old[b + 1] -= vy * .35;
  }
  // The last material node is driven until it exits the inlet. On the next
  // insertion it is released with this velocity, not reset to rest.
  old[driven * 2] = p[driven * 2]; old[driven * 2 + 1] = p[driven * 2 + 1] + delivered;
}

/** One-way upward material delivery between fixed spatial endpoints. */
export function stepSlackFeed(state: SlackFeedState, dt: number, feedRate = 1) {
  const duration = Math.max(0, Math.min(dt, 1 / 30));
  if (!duration) return;
  const steps = Math.ceil(duration * 120), h = duration / steps;
  const rate = Math.max(.2, Math.min(2, feedRate));
  for (let step = 0; step < steps; step++) substep(state, h, rate);
}

export function slackFeedPoints(state: SlackFeedState): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < state.points.length; i += 2) points.push({ x: state.points[i], y: state.points[i + 1] });
  return points;
}
