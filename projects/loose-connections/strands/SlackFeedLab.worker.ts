import { createSlackFeed, slackFeedSettings, stepSlackFeed, type SlackFeedSettings } from './SlackFeedSimulation';

export type SlackLabRequest = { width: number; height: number; settings: SlackFeedSettings; rate: number; time: number };
export type SlackLabResult = { index: number; bending: number; rate: number; points: Float32Array };
const scope = self as unknown as { onmessage: ((event: MessageEvent<SlackLabRequest>) => void) | null; postMessage: (value: SlackLabResult, transfer: Transferable[]) => void };
scope.onmessage = ({ data }) => {
  const { width, height, settings, rate, time } = data;
  const bends = [.35, 1, 2.8], rates = [.65, 1, 1.5];
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
    const material = slackFeedSettings({ ...settings, bending: settings.bending * bends[row] });
    const feedRate = Math.max(.2, Math.min(4, rate * rates[column]));
    const state = createSlackFeed(width, height, material), steps = Math.floor(time * 120);
    for (let i = 0; i < steps; i++) stepSlackFeed(state, 1 / 120, feedRate);
    const remainder = time - steps / 120;
    if (remainder > 1e-8) stepSlackFeed(state, remainder, feedRate);
    const points = new Float32Array(state.points);
    scope.postMessage({ index: row * 3 + column, bending: material.bending, rate: feedRate, points }, [points.buffer]);
  }
};
