import { pathLengths, type Point } from './phrase-layout';
import { createSlackFeed, DEFAULT_SLACK_FEED, slackCycleDuration, slackFeedPoints, stepSlackFeed, type SlackFeedState } from './SlackFeedSimulation';

// One repeat is the stored slack plus the net travel through both guides
// (23.5% lift less a 4% dip). Check against the solver at the loop boundary.
export const spoolPeriod = (height: number) => height * DEFAULT_SLACK_FEED.surplus * (1 + .235 - .04);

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
  function distanceAt(material: number) {
    const d = material + offset;
    const u = Math.min(1, Math.max(0, (d - start) / (end - start - correction)));
    return d + correction * u;
  }
  return { points, lengths, length, distanceAt };
}

/** Keep playback and timeline scrubbing on the same fixed solver steps. */
export function spoolPlayer(width: number, height: number, rate: number) {
  const duration = slackCycleDuration(rate), fixed = 1 / 120;
  let state = createSlackFeed(width, height), steps = 0;
  return (time: number) => {
    const target = Math.floor(Math.min(time, duration) / fixed + 1e-8);
    if (target < steps) { state = createSlackFeed(width, height); steps = 0; }
    while (steps < target) { stepSlackFeed(state, fixed, rate, true); steps++; }
    return spoolFrame(state);
  };
}
