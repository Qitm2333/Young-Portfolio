export const FREE_AUTO_SCROLL_SPEED = 14;
const DRAG_DECAY = 3.8;
const AUTO_RESUME_DELAY = .85;
const AUTO_RESUME_DURATION = 1.2;

// Camera travel is opposite to paper travel: right/down, then left/down.
export const FREE_INTRO_SWIPES = [
  { start: 750, duration: 220, vx: -2600, vy: -1500 },
  { start: 2250, duration: 240, vx: 2400, vy: -1400 },
] as const;

function automaticCameraAt(time: number) {
  let x = 0, y = -FREE_AUTO_SCROLL_SPEED * time / 1000;
  let vx = 0, vy = -FREE_AUTO_SCROLL_SPEED;
  for (const swipe of FREE_INTRO_SWIPES) {
    const age = Math.max(0, time - swipe.start) / 1000;
    const duration = swipe.duration / 1000;
    const p = Math.min(1, age / duration);
    const coast = Math.max(0, age - duration);
    const decay = Math.exp(-DRAG_DECAY * coast);
    // A brief accelerating swipe releases into the same damping as a hand drag.
    const travel = duration * (p ** 3 - .5 * p ** 4) + (1 - decay) / DRAG_DECAY;
    const speed = p * p * (3 - 2 * p) * decay;
    x += swipe.vx * travel; y += swipe.vy * travel;
    vx += swipe.vx * speed; vy += swipe.vy * speed;
  }
  return { x, y, vx, vy };
}

export type FreeCamera = {
  mode: 'auto' | 'held' | 'coast';
  x: number; y: number; vx: number; vy: number; at: number;
};

/** A sought recording frame has the same position as uninterrupted playback. */
export function createFreeCamera(time = 0): FreeCamera {
  return { mode: 'auto', ...automaticCameraAt(time), at: time };
}

/** Integrate release momentum exactly, so damping is independent of frame rate. */
export function freeCameraAt(camera: FreeCamera, time: number) {
  const age = Math.max(0, time - camera.at) / 1000;
  if (camera.mode === 'held') return { x: camera.x, y: camera.y, vx: 0, vy: 0 };
  if (camera.mode === 'auto') {
    const start = automaticCameraAt(camera.at), now = automaticCameraAt(Math.max(camera.at, time));
    return { ...now, x: camera.x + (now.x - start.x), y: camera.y + (now.y - start.y) };
  }
  const decay = Math.exp(-DRAG_DECAY * age);
  const travel = (1 - decay) / DRAG_DECAY;
  // Let the drag settle first, then smoothly restore the slow downward drift.
  const autoAge = Math.max(0, age - AUTO_RESUME_DELAY);
  const p = Math.min(1, autoAge / AUTO_RESUME_DURATION);
  const autoTravel = AUTO_RESUME_DURATION * (p ** 3 - .5 * p ** 4) + Math.max(0, autoAge - AUTO_RESUME_DURATION);
  const autoSpeed = FREE_AUTO_SCROLL_SPEED * p * p * (3 - 2 * p);
  return {
    x: camera.x + camera.vx * travel,
    y: camera.y + camera.vy * travel - FREE_AUTO_SCROLL_SPEED * autoTravel,
    vx: camera.vx * decay,
    vy: camera.vy * decay - autoSpeed,
  };
}

export type FreeDragSample = { x: number; y: number; time: number };

/** Recent pointer travel supplies the release velocity, including a held stop. */
export function freeReleaseVelocity(samples: FreeDragSample[]) {
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const last = samples.at(-1)!;
  const first = samples.find(sample => sample.time >= last.time - 90) ?? last;
  const elapsed = (last.time - first.time) / 1000;
  if (elapsed <= 0) return { vx: 0, vy: 0 };
  const vx = (last.x - first.x) / elapsed, vy = (last.y - first.y) / elapsed;
  const limit = Math.min(1, 2400 / Math.hypot(vx, vy));
  return { vx: vx * limit, vy: vy * limit };
}
