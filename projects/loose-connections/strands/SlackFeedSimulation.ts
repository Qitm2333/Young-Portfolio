import type { Point } from './phrase-layout';

export const SLACK_FEED_DURATION = 5.6;
const INLET_END = 5.2, TURN = 6, RECOVERY_START = 6.65;
// Let the packet rise first. Peak take-up follows peak lift instead of reinforcing it.
const GUIDE_END = 8.2, RISE_END = 8.35, PULL_END = 9.4, CYCLE_END = PULL_END + .65;
const INLET_START = .25;
export const slackCycleDuration = (rate: number) => CYCLE_END / Math.max(.2, Math.min(4, rate));
/** Crop around the fold packet, leaving the paper and its grain at native scale. */
export function slackFraming(width: number, height: number) {
  const zoom = 1.55;
  return `translate(${width * (1 - zoom) / 2} ${height * (1 - zoom) / 2}) scale(${zoom})`;
}
const TOP_ANCHOR = -.2, BOTTOM_ANCHOR = 1.2;
const FEED_DURATION = 4.35, SOLVER_ITERATIONS = 32;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Shared by the line and printed strand. Length units are canvas heights; mass is per unit length. */
export type SlackFeedSettings = {
  bending: number;
  density: number;
  bendDamping: number;
  airDrag: number;
  friction: number;
  surplus: number;
  pushStrength: number;
  span: number;
  clamped: boolean;
};
export const DEFAULT_SLACK_FEED: Readonly<SlackFeedSettings> = {
  bending: 6, density: .5, bendDamping: 4, airDrag: 4,
  friction: .36, surplus: 3, pushStrength: 1.6, span: .55, clamped: true,
};
export function slackFeedSettings(input: Partial<SlackFeedSettings> = {}): SlackFeedSettings {
  const number = (key: Exclude<keyof SlackFeedSettings, 'clamped'>, lo: number, hi: number) => {
    const value = input[key]; return typeof value === 'number' && Number.isFinite(value) ? clamp(value, lo, hi) : DEFAULT_SLACK_FEED[key];
  };
  return {
    bending: number('bending', .05, 12), density: number('density', .2, 5),
    bendDamping: number('bendDamping', 0, 20), airDrag: number('airDrag', 0, 5),
    friction: number('friction', 0, 1), surplus: number('surplus', .3, 4),
    pushStrength: number('pushStrength', .7, 1.6),
    span: number('span', .4, 1.3), clamped: typeof input.clamped === 'boolean' ? input.clamped : DEFAULT_SLACK_FEED.clamped,
  };
}
export type SlackFeedState = {
  width: number; height: number;
  points: Float64Array; previous: Float64Array; restTurn: Float64Array;
  /** Stable material identities. Zero is a spatial guide, not material. */
  materialIds: Uint32Array; nextMaterialId: number;
  cycling: boolean; pendingTime: number; elapsed: number; feed: number; spacing: number; inletLength: number; supplied: number;
  dip?: Map<number, { x: number; y: number; smoothX: number; smoothY: number }>;
  topLength: number; withdrawn: number; top: number; inlet: number; settings: SlackFeedSettings;
};
export function createSlackFeed(width: number, height: number, input: Partial<SlackFeedSettings> = {}): SlackFeedState {
  const settings = slackFeedSettings(input), top = .5 - settings.span / 2, inlet = .5 + settings.span / 2;
  const segments = Math.round(settings.span / .012), spacing = height * settings.span / segments, count = segments + 3;
  const points = new Float64Array(count * 2), materialIds = new Uint32Array(count);
  points[0] = width * .5; points[1] = height * TOP_ANCHOR;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments, k = (i + 1) * 2;
    // A smooth initial imperfection selects a buckling direction. No wind,
    // pre-shaped folds, floor or lateral attraction is applied.
    points[k] = width * .5 + initialOffset(u, height);
    points[k + 1] = height * top + spacing * i;
    if (i < segments) materialIds[i + 1] = i + 1;
  }
  points[count * 2 - 2] = width * .5; points[count * 2 - 1] = height * BOTTOM_ANCHOR;
  return { width, height, points, previous: points.slice(), restTurn: new Float64Array(count), materialIds, nextMaterialId: segments + 1,
    cycling: false, pendingTime: 0, elapsed: 0, feed: height * (BOTTOM_ANCHOR - TOP_ANCHOR), spacing, inletLength: spacing,
    supplied: 0, topLength: spacing, withdrawn: 0, top, inlet, settings };
}
function feedProgress(time: number) {
  const u = clamp((time - .2) / FEED_DURATION, 0, 1), ease = .14;
  if (u < ease) return u * u / (2 * ease * (1 - ease));
  if (u > 1 - ease) return 1 - (1 - u) ** 2 / (2 * ease * (1 - ease));
  return (u - ease * .5) / (1 - ease);
}
// Both counters are signed: positive travel is upward at either guide.
function supplyMaterial(state: SlackFeedState, length: number) {
  state.inletLength += length;
  while (state.inletLength < -1e-8) {
    state.inletLength += state.spacing;
    const end = state.materialIds.length - 3;
    state.points.copyWithin(2 * end, 2 * end + 2);
    state.previous.copyWithin(2 * end, 2 * end + 2);
    state.materialIds.copyWithin(end, end + 1);
    state.restTurn.copyWithin(end, end + 1);
    removeLastSlot(state);
  }
  while (state.inletLength > state.spacing + 1e-8) {
    state.inletLength -= state.spacing;
    const old = state.points, previous = state.previous, size = old.length;
    const points = new Float64Array(size + 2), history = new Float64Array(size + 2), ids = new Uint32Array(state.materialIds.length + 1);
    points.set(old.subarray(0, size - 4)); history.set(previous.subarray(0, size - 4));
    ids.set(state.materialIds.subarray(0, state.materialIds.length - 2));
    const k = size - 4;
    points[k] = state.width * .5;
    points[k + 1] = state.height * state.inlet - state.inletLength + length;
    history[k] = points[k]; history[k + 1] = points[k + 1] + length;
    ids[k / 2] = state.nextMaterialId++;
    points.set(old.subarray(size - 4), size - 2); history.set(previous.subarray(size - 4), size - 2);
    const restTurn = new Float64Array(ids.length);
    restTurn.set(state.restTurn.subarray(0, size / 2 - 2));
    state.restTurn = restTurn;
    state.points = points; state.previous = history; state.materialIds = ids;
  }
  state.supplied += length;
  state.feed = state.height * (BOTTOM_ANCHOR - TOP_ANCHOR) + state.supplied;
}
function smoothProgress(time: number, start: number, end: number) {
  const u = clamp((time - start) / (end - start), 0, 1);
  return u * u * (3 - 2 * u);
}
function riseEnd(pushStrength: number) {
  return TURN + (RISE_END - TURN) / pushStrength;
}
function transport(time: number, pushStrength: number) {
  const dip = smoothProgress(time, 4.45, TURN);
  // Scale the speed of the upward stroke, not the length of material in a loop.
  const rise = smoothProgress(time, TURN, riseEnd(pushStrength));
  return .235 * rise - .04 * dip;
}
function initialOffset(u: number, height: number) {
  return height * .0025 * Math.sin(u * Math.PI) ** 2 * Math.sin(u * Math.PI * 5);
}
function removeLastSlot(state: SlackFeedState) {
  state.points = state.points.subarray(0, -2);
  state.previous = state.previous.subarray(0, -2);
  state.materialIds = state.materialIds.subarray(0, -1);
  state.restTurn = state.restTurn.subarray(0, -1);
}
function takeUpMaterial(state: SlackFeedState, length: number) {
  state.topLength -= length;
  while (state.topLength > state.spacing + 1e-8) {
    state.topLength -= state.spacing;
    const size = state.points.length;
    const points = new Float64Array(size + 2), history = new Float64Array(size + 2);
    const ids = new Uint32Array(size / 2 + 1), turns = new Float64Array(ids.length);
    points.set(state.points.subarray(0, 4)); history.set(state.previous.subarray(0, 4));
    points.set(state.points.subarray(4), 6); history.set(state.previous.subarray(4), 6);
    points[4] = history[4] = state.width * .5;
    points[5] = state.height * state.top + state.topLength;
    history[5] = points[5] + length;
    ids[1] = state.nextMaterialId++;
    ids.set(state.materialIds.subarray(1), 2);
    turns.set(state.restTurn.subarray(2), 3);
    state.points = points; state.previous = history; state.materialIds = ids; state.restTurn = turns;
  }
  while (state.topLength <= 0) {
    state.topLength += state.spacing;
    // The next material point reaches the guide and takes over as its anchor.
    state.points.copyWithin(2, 4);
    state.previous.copyWithin(2, 4);
    state.materialIds.copyWithin(1, 2);
    state.restTurn.copyWithin(1, 2);
    removeLastSlot(state);
    state.points[2] = state.previous[2] = state.width * .5;
    state.points[3] = state.previous[3] = state.height * state.top;
  }
  state.withdrawn += length;
}

type Contact = { vertex: number; segment: number; t: number; nx: number; ny: number; impulse: number };
function substep(state: SlackFeedState, h: number, rate: number, pull: boolean) {
  const before = state.elapsed; state.elapsed += h * rate;
  const settings = state.settings;
  const slackLength = state.height * settings.surplus;
  // Shared transport reverses both guides without changing the stored length.
  // Only the extra draw at the top consumes the folds, after the turn.
  const position = pull ? transport(state.elapsed, settings.pushStrength) : 0;
  const travel = pull ? slackLength * (position - transport(before, settings.pushStrength)) : 0;
  const growth = pull ? smoothProgress(state.elapsed, INLET_START, INLET_END) - smoothProgress(before, INLET_START, INLET_END)
    : feedProgress(state.elapsed) - feedProgress(before);
  const delivered = slackLength * growth + travel;
  supplyMaterial(state, delivered);
  if (pull) {
    // Follow the rising packet beyond the crop, leaving a short straight lead.
    const home = .5 - settings.span / 2;
    const stroke = Math.min(home - TOP_ANCHOR - .025, slackLength / state.height * .13);
    const lift = stroke * smoothProgress(state.elapsed, TURN, GUIDE_END);
    state.top = home - lift;
    const recovery = smoothProgress(state.elapsed, RECOVERY_START, PULL_END);
    // The moving guide converts lead into active strand; don't withdraw it twice.
    const draw = slackLength * (position + recovery);
    takeUpMaterial(state, draw - lift * state.height - state.withdrawn);
    state.feed -= draw;
  }
  const { points: p, previous: old, spacing, width, height } = state;
  const count = p.length / 2, driven = count - 3, freeEnd = count - 4, firstFree = settings.clamped ? 3 : 2;
  const ds = spacing / height, mass = settings.density * ds;
  const inverseMass = (i: number) => i >= firstFree && i <= freeEnd ? 1 / mass : 0;
  // Broadside motion through air loses momentum faster than sliding along the strand.
  const tangentRetention = Math.exp(-settings.airDrag * h);
  const normalRetention = Math.exp(-settings.airDrag * (pull ? 3 : 4) * h);
  // Resolve contact before an approaching fold crosses between adjacent samples.
  // The effective material width is independent of the ink stroke in the artwork.
  const diameter = spacing * .75;
  for (let i = firstFree; i <= freeEnd; i++) {
    const k = i * 2, x = p[k], y = p[k + 1];
    const tx = p[k + 2] - p[k - 2], ty = p[k + 3] - p[k - 1];
    // Model entrainment by damping slip relative to the shared guide velocity.
    // Positive travel goes up, opposite to canvas Y. The draw is not entrained.
    const vx = x - old[k], vy = y - old[k + 1] + travel;
    const along = (vx * tx + vy * ty) / Math.max(1e-9, tx * tx + ty * ty);
    p[k] += vx * normalRetention + along * tx * (tangentRetention - normalRetention);
    p[k + 1] += vy * normalRetention + along * ty * (tangentRetention - normalRetention) - travel;
    old[k] = x; old[k + 1] = y;
  }
  // As the feed reverses, align the incoming link before it becomes the
  // driven one. Otherwise each retired link snaps its neighbour to the axis.
  const handoff = pull ? smoothProgress(state.elapsed, INLET_END - .5, INLET_END)
    * (1 - smoothProgress(state.elapsed, TURN, RECOVERY_START)) : 0;
  const alignment = .16 * handoff * (1 - clamp(state.inletLength / spacing, 0, 1));
  const pinGuides = () => {
    p[0] = width * .5; p[1] = height * TOP_ANCHOR;
    p[2] = width * .5; p[3] = height * state.top;
    if (settings.clamped) { p[4] = width * .5; p[5] = height * state.top + state.topLength; }
    p[driven * 2] = width * .5; p[driven * 2 + 1] = height * state.inlet - state.inletLength;
    p[(count - 2) * 2] = width * .5; p[(count - 2) * 2 + 1] = height * state.inlet;
    p[(count - 1) * 2] = width * .5; p[(count - 1) * 2 + 1] = height * BOTTOM_ANCHOR;
  };
  pinGuides();
  const bendMultipliers = new Float64Array(count), contacts = new Map<number, Contact>();
  // Planar elastic centerline: E = B/2 sum(kappa^2 * ds), kappa =
  // 2*tan(turn/2)/ds. This is active at every curvature, with no turn dead zone.
  // Convert normalized spatial gradients to the pixel coordinates used by SVG.
  const bendingRigidity = settings.bending * .0001;
  const bendAlpha = ds / (bendingRigidity * h * h * height * height);
  const resolveContact = (vertex: number, segment: number) => {
    const k = vertex * 2, a = segment * 2, b = a + 2;
    const ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], squared = ex * ex + ey * ey;
    if (squared < 1e-10) return;
    const t = clamp(((p[k] - p[a]) * ex + (p[k + 1] - p[a + 1]) * ey) / squared, 0, 1);
    const dx = p[k] - p[a] - t * ex, dy = p[k + 1] - p[a + 1] - t * ey, distance = Math.hypot(dx, dy);
    if (distance >= diameter || distance < 1e-8) return;
    const wa = inverseMass(vertex), wb = inverseMass(segment), wc = inverseMass(segment + 1), u = 1 - t;
    const denominator = wa + wb * u * u + wc * t * t;
    if (!denominator) return;
    const impulse = (diameter - distance) * .8 / denominator, nx = dx / distance, ny = dy / distance;
    p[k] += wa * nx * impulse; p[k + 1] += wa * ny * impulse;
    p[a] -= wb * u * nx * impulse; p[a + 1] -= wb * u * ny * impulse;
    p[b] -= wc * t * nx * impulse; p[b + 1] -= wc * t * ny * impulse;
    const key = vertex * count + segment, prior = contacts.get(key);
    contacts.set(key, { vertex, segment, t, nx, ny, impulse: impulse + (prior?.impulse ?? 0) });
  };
  for (let iteration = 0; iteration < SOLVER_ITERATIONS; iteration++) {
    for (let e = 0; e < driven - 1; e++) {
      const i = iteration % 2 === 0 ? driven - 1 - e : 1 + e, j = i + 1, a = i * 2, b = j * 2;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], distance = Math.hypot(dx, dy) || 1e-9;
      const wa = inverseMass(i), wb = inverseMass(j), sum = wa + wb;
      if (!sum) continue;
      const restLength = i === 1 ? state.topLength : spacing;
      const error = (distance - restLength) / (distance * sum);
      p[a] += dx * error * wa; p[a + 1] += dy * error * wa;
      p[b] -= dx * error * wb; p[b + 1] -= dy * error * wb;
    }
    for (let i = 2; i < driven; i++) {
      const a = (i - 1) * 2, b = i * 2, c = (i + 1) * 2;
      const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], bx = p[c] - p[b], by = p[c + 1] - p[b + 1];
      const la = ax * ax + ay * ay, lb = bx * bx + by * by;
      if (la < 1e-8 || lb < 1e-8) continue;
      const angle = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
      const curvature = 2 * Math.tan(clamp(angle / 2, -1.5, 1.5)), gradient = 1 + curvature * curvature / 4;
      const gax = -ay / la * gradient, gay = ax / la * gradient, gcx = -by / lb * gradient, gcy = bx / lb * gradient;
      const gbx = -gax - gcx, gby = -gay - gcy;
      const wa = inverseMass(i - 1), wb = inverseMass(i), wc = inverseMass(i + 1);
      const denominator = wa * (gax * gax + gay * gay) + wb * (gbx * gbx + gby * gby) + wc * (gcx * gcx + gcy * gcy);
      if (!denominator) continue;
      const lambda = (state.restTurn[i] - curvature - bendAlpha * bendMultipliers[i]) / (denominator + bendAlpha);
      bendMultipliers[i] += lambda;
      p[a] += wa * lambda * gax; p[a + 1] += wa * lambda * gay;
      p[b] += wb * lambda * gbx; p[b + 1] += wb * lambda * gby;
      p[c] += wc * lambda * gcx; p[c + 1] += wc * lambda * gcy;
    }
    if (iteration % 4 === 3) {
      // Spatial broad phase keeps contact local as the material count grows.
      const cell = spacing * 2, buckets = new Map<string, number[]>();
      for (let j = 1; j < driven; j++) {
        const a = j * 2, b = a + 2;
        const minX = Math.floor((Math.min(p[a], p[b]) - diameter) / cell), maxX = Math.floor((Math.max(p[a], p[b]) + diameter) / cell);
        const minY = Math.floor((Math.min(p[a + 1], p[b + 1]) - diameter) / cell), maxY = Math.floor((Math.max(p[a + 1], p[b + 1]) + diameter) / cell);
        for (let x = minX; x <= maxX; x++) for (let y = minY; y <= maxY; y++) {
          const key = `${x},${y}`, bucket = buckets.get(key); if (bucket) bucket.push(j); else buckets.set(key, [j]);
        }
      }
      for (let i = firstFree; i <= freeEnd; i++) {
        const bucket = buckets.get(`${Math.floor(p[i * 2] / cell)},${Math.floor(p[i * 2 + 1] / cell)}`);
        if (bucket) for (const j of bucket) if (Math.abs(i - j) > 2 && Math.abs(i - j - 1) > 2) resolveContact(i, j);
      }
    }
    if (alignment > 0) {
      const k = freeEnd * 2;
      p[k] += (width * .5 - p[k]) * alignment;
      p[k + 1] += (height * state.inlet - state.inletLength - spacing - p[k + 1]) * alignment;
    }
    pinGuides();
  }
  // A tight bend sets into the strip over time. Gentle curvature stays elastic.
  const yieldTurn = ds * 2, creep = 1 - Math.exp(-(pull ? 1.1 : 2.2) * h);
  for (let i = 2; i < driven; i++) {
    const k = i * 2, ax = p[k] - p[k - 2], ay = p[k + 1] - p[k - 1];
    const bx = p[k + 2] - p[k], by = p[k + 3] - p[k + 1];
    const turn = 2 * Math.tan(clamp(.5 * Math.atan2(ax * by - ay * bx, ax * bx + ay * by), -1.5, 1.5));
    const elastic = turn - state.restTurn[i];
    state.restTurn[i] += creep * (elastic - clamp(elastic, -yieldTurn, yieldTurn));
  }
  // Coulomb friction changes only tangential relative motion, bounded by the
  // accumulated normal contact impulse. Separated strands lose no velocity.
  for (const contact of contacts.values()) {
    const { vertex, segment, t, nx, ny, impulse } = contact, u = 1 - t;
    const k = vertex * 2, a = segment * 2, b = a + 2, tx = -ny, ty = nx;
    const wa = inverseMass(vertex), wb = inverseMass(segment), wc = inverseMass(segment + 1), denominator = wa + wb * u * u + wc * t * t;
    const vx = (p[k] - old[k]) - u * (p[a] - old[a]) - t * (p[b] - old[b]);
    const vy = (p[k + 1] - old[k + 1]) - u * (p[a + 1] - old[a + 1]) - t * (p[b + 1] - old[b + 1]);
    const friction = clamp(-(vx * tx + vy * ty) / denominator, -settings.friction * impulse, settings.friction * impulse);
    old[k] -= wa * friction * tx; old[k + 1] -= wa * friction * ty;
    old[a] += wb * u * friction * tx; old[a + 1] += wb * u * friction * ty;
    old[b] += wc * t * friction * tx; old[b + 1] += wc * t * friction * ty;
  }
  // Internal dissipation acts on angular velocity, independently of air drag.
  const angularDamping = 1 - Math.exp(-settings.bendDamping * h);
  if (angularDamping) for (let i = 2; i < driven; i++) {
    const a = (i - 1) * 2, b = i * 2, c = (i + 1) * 2;
    const ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], bx = p[c] - p[b], by = p[c + 1] - p[b + 1];
    const la = ax * ax + ay * ay, lb = bx * bx + by * by; if (la < 1e-8 || lb < 1e-8) continue;
    const gx = [-ay / la, ay / la + by / lb, -by / lb], gy = [ax / la, -ax / la - bx / lb, bx / lb];
    const indices = [i - 1, i, i + 1], weights = indices.map(inverseMass);
    let velocity = 0, denominator = 0;
    for (let j = 0; j < 3; j++) { const k = indices[j] * 2; velocity += gx[j] * (p[k] - old[k]) + gy[j] * (p[k + 1] - old[k + 1]); denominator += weights[j] * (gx[j] ** 2 + gy[j] ** 2); }
    if (!denominator) continue;
    const impulse = -velocity * angularDamping / denominator;
    for (let j = 0; j < 3; j++) { const k = indices[j] * 2; old[k] -= weights[j] * impulse * gx[j]; old[k + 1] -= weights[j] * impulse * gy[j]; }
  }
  // Filter in the moving guide's frame, keyed by material rather than array
  // index. Keep this display history out of the constraint and velocity solves.
  if (pull && state.elapsed >= INLET_END - 1 && state.elapsed < RECOVERY_START) {
    const history = state.dip ??= new Map();
    const gain = 1 - Math.exp(-46 * h);
    for (let i = 2; i <= driven; i++) {
      const id = state.materialIds[i], x = p[2 * i], y = p[2 * i + 1] + slackLength * position;
      const point = history.get(id);
      if (!point) { history.set(id, { x, y, smoothX: x, smoothY: y }); continue; }
      point.x += gain * (x - point.x);
      point.y += gain * (y - point.y);
      point.smoothX += gain * (point.x - point.smoothX);
      point.smoothY += gain * (point.y - point.smoothY);
    }
  } else state.dip = undefined;
  old[driven * 2] = p[driven * 2]; old[driven * 2 + 1] = p[driven * 2 + 1] + delivered;
}
export function stepSlackFeed(state: SlackFeedState, dt: number, feedRate = 1, pull = false) {
  const duration = clamp(dt, 0, 1 / 30); if (!duration) return;
  state.cycling = pull;
  const rate = clamp(feedRate, .2, 4);
  // Faster playback must not skip contacts by pulling several links through
  // a guide at once. Advance the calibrated cycle in whole solver ticks.
  if (pull && rate > 1.9) {
    state.pendingTime += duration * rate;
    const tick = 1.9 / 120;
    while (state.pendingTime >= tick - 1e-10) {
      substep(state, 1 / 120, 1.9, true);
      state.pendingTime -= tick;
    }
    return;
  }
  const steps = Math.ceil(duration * 120), h = duration / steps;
  for (let step = 0; step < steps; step++) substep(state, h, rate, pull);
}
// Round the hand-off across a short material length on both sides of a guide.
// Sample in arc length so the tiny newly exposed link cannot become a hinge.
function softenGuide(points: Point[], spacing: number, atInlet: boolean) {
  if (atInlet) points.reverse();
  const lead = points[0], guide = points[1];
  const reach = spacing * 4.5;
  const leadLength = Math.hypot(lead.x - guide.x, lead.y - guide.y);
  const distances = [-leadLength, 0];
  let last = 1;
  while (last + 1 < points.length - 1 && distances[last] < 2 * reach) {
    const a = points[last], b = points[++last];
    distances.push(distances[last - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const sample = (s: number) => {
    let i = 1;
    while (i < last && distances[i] < s) i++;
    const t = clamp((s - distances[i - 1]) / Math.max(1e-9, distances[i] - distances[i - 1]), 0, 1);
    const a = points[i - 1], b = points[i];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };
  const radius = Math.min(reach, leadLength / 2, distances[last] / 2);
  let end = 1;
  while (end < last && distances[end] < radius) end++;
  const transition: Point[] = [];
  for (let i = -6; i <= 6; i++) {
    const s = radius * i / 6;
    const window = radius * (1 - (i / 6) ** 2);
    let x = 0, y = 0, sum = 0;
    for (let j = -4; j <= 4; j++) {
      const weight = 5 - Math.abs(j), pt = sample(s + window * j / 4);
      x += pt.x * weight; y += pt.y * weight; sum += weight;
    }
    transition.push({ x: x / sum, y: y / sum });
  }
  points.splice(1, end - 1, ...transition);
  if (atInlet) points.reverse();
}
export function dipWeight(time: number) {
  return smoothProgress(time, INLET_END - 1, INLET_END - .5) * (1 - smoothProgress(time, TURN, RECOVERY_START));
}
export function slackFeedPoints(state: SlackFeedState): Point[] {
  const points: Point[] = [];
  const time = state.elapsed;
  // Only ease the silhouette near the straight pose. Leave material history and
  // the fully folded strand untouched, including the dip and reversal.
  const opening = time === 0 || (state.cycling && time < 2.3);
  // On a fast push the packet clears early. Bleed off the lateral wave then,
  // before the final links tighten and send a sharp kick down the strand.
  const tailStart = Math.min(PULL_END - .35, Math.max(riseEnd(state.settings.pushStrength), RECOVERY_START + 1));
  const closing = state.cycling && time > tailStart;
  const finish = smoothProgress(time, PULL_END, CYCLE_END);
  const center = state.width * .5;
  const span = state.height * state.settings.span;
  const dip = dipWeight(time);
  const travel = state.dip ? state.height * state.settings.surplus * transport(time, state.settings.pushStrength) : 0;
  const advance = Math.min(1, state.supplied / span);
  // Let a small disturbance travel before the feed opens it into a fold.
  const seed = smoothProgress(time, 0, .62);
  const growth = smoothProgress(time, .55, 1.65);
  const amplitude = span * (.007 * seed + .078 * growth);
  for (let i = 0; i < state.points.length; i += 2) {
    const x = state.points[i], y = state.points[i + 1];
    const tracked = state.dip?.get(state.materialIds[i / 2]);
    if (tracked && i >= 4 && i <= state.points.length - 6) {
      // Fade by continuous distance so retiring a link cannot switch the weight in one tick.
      const fromInlet = state.inletLength + (state.points.length / 2 - 3 - i / 2) * state.spacing;
      const blend = dip * smoothProgress(fromInlet, 0, 3 * state.spacing);
      points.push({ x: x + (tracked.smoothX - x) * blend, y: y + (tracked.smoothY - travel - y) * blend });
      continue;
    }
    if (!opening && !closing) { points.push({ x, y }); continue; }
    if (closing) {
      const down = clamp((y / state.height - state.top) / (state.inlet - state.top), 0, 1);
      const start = tailStart + .24 * down;
      const u = clamp((time - start) / (CYCLE_END - start), 0, 1);
      // Start with zero slope and end with zero velocity and acceleration.
      const residual = (1 - u) ** 3 * (1 + 3 * u);
      // Count from the inlet: folds being taken up above the crop still need
      // their full arc length, even if they double back into the same Y range.
      const fromInlet = state.inletLength + (state.points.length / 2 - 3 - i / 2) * state.spacing;
      const aboveCrop = smoothProgress(fromInlet / state.height, state.inlet - .17, state.inlet - .12);
      const release = (1 - aboveCrop * (1 - finish)) * (1 - residual);
      points.push({ x: x + (center - x) * release, y });
      continue;
    }
    // Follow material order: the simulated strand can already double back
    // vertically before the first small bend is ready to open.
    if (i <= 2 || i >= state.points.length - 4) { points.push({ x, y }); continue; }
    const fromTop = state.topLength + (i / 2 - 2) * state.spacing;
    const u = 1 - fromTop / (span + state.supplied);
    const phase = u - .38 * advance;
    const front = smoothProgress(time, .55 * u, .55 * u + .42);
    const bend = amplitude * front * Math.sin(Math.PI * u) ** 2 * Math.sin(Math.PI * (5 * phase + .2));
    const blend = smoothProgress(time, .83 + .25 * u, 2.3);
    const straightY = state.inlet * state.height - u * span;
    points.push({ x: center + bend + (x - center - bend) * blend, y: straightY + (y - straightY) * blend });
  }
  if (state.settings.clamped) softenGuide(points, state.spacing, false);
  softenGuide(points, state.spacing, true);
  return points;
}

/** Advance by simulation ticks, independent of the number of displayed frames. */
export function slackPlayer(width: number, height: number, settings: SlackFeedSettings, rate: number) {
  const start = () => createSlackFeed(width, height, settings);
  let state = start(), step = 0;
  return (seconds: number) => {
    const target = Math.floor(Math.min(seconds, slackCycleDuration(rate)) * 120 + 1e-8);
    if (target < step) { state = start(); step = 0; }
    while (step < target) { stepSlackFeed(state, 1 / 120, rate, true); step++; }
    return state;
  };
}
