// The line-by-line hand-off in If / Else, measured from the change of day.
export const weekdayDelays = { day: 0, energy: 80, plans: 160, pace: 240, take: 320, action: 360 };
export function weekdayProgress(time: number, field: keyof typeof weekdayDelays) {
  return Math.max(0, Math.min(1, (time - weekdayDelays[field]) / 520));
}
