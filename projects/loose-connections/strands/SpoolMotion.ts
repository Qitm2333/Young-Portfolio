import { atDistance, pathLengths, type Point } from './phrase-layout';
import { DEFAULT_SLACK_FEED, dipWeight, slackFeedPoints, type SlackFeedState } from './SlackFeedSimulation';

// One repeat is the stored slack plus the net travel through both guides
// (23.5% lift less a 4% dip). Check against the solver at the loop boundary.
export const spoolPeriod = (height: number, surplus = DEFAULT_SLACK_FEED.surplus) => height * surplus * (1 + .235 - .04);

/** Sample the same quadratic midpoints as the line study. The cord, lettering
 * and glyph centres all use this one arc-length table. */
export function spoolFrame(state: SlackFeedState) {
  const raw = slackFeedPoints(state);
  const points: Point[] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const a = raw[i - 1], b = raw[i], c = raw[i + 1];
    points.push({ x: (a.x + 6 * b.x + c.x) / 8, y: (a.y + 6 * b.y + c.y) / 8 });
    points.push({ x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 });
  }
  points.push(raw.at(-1)!);
  const lengths = pathLengths(points);
  // Zero on the print is the top edge of the unzoomed paper at rest.
  // The moving guide also takes up part of the straight lead.
  const lift = (.5 - state.settings.span / 2 - state.top) * state.height;
  const offset = -points[0].y - state.withdrawn - lift;
  const length = lengths.at(-1)!;
  // Register the other end against the inlet. Allow the tiny opening wave to
  // reveal the print by visible length, without cramming in hidden slack.
  const end = length - (raw.at(-1)!.y - state.inlet * state.height);
  const start = state.top * state.height - raw[0].y;
  const mismatch = length - state.feed;
  const correction = Math.max(-.025 * (end - start), mismatch);
  // During take-up, strain near the travelling guide must not slide the print
  // along the settled inlet strand. Limit local compression to under 4%.
  const span = end - start - correction;
  const register = Math.min(span, Math.max(-correction / .039, state.height * .32));
  const handoff = Math.min(1, lift / (state.height * .2));
  const ramp = span + (register - span) * handoff * handoff * (3 - 2 * handoff);
  function distanceAt(material: number) {
    const d = material + offset;
    const u = Math.min(1, Math.max(0, (d - start) / ramp));
    return d + correction * u;
  }
  // A tiny mark should not pick up a single link's rotation at the inlet.
  const minRadius = state.cycling ? state.spacing * dipWeight(state.elapsed) : 0;
  function angleAt(distance: number, size: number) {
    const radius = Math.max(size * .32, minRadius);
    const before = atDistance(points, lengths, distance - radius), after = atDistance(points, lengths, distance + radius);
    return Math.atan2(after.y - before.y, after.x - before.x);
  }
  return { points, lengths, length, feed: state.feed, top: state.top, distanceAt, angleAt };
}
