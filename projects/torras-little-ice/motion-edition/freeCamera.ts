export const FREE_AUTO_SCROLL_SPEED = 14;
const DRAG_DECAY = 3.8;
const AUTO_RESUME_DELAY = .85;
const AUTO_RESUME_DURATION = 1.2;

export type FreeCamera = {
  mode: 'auto' | 'held' | 'coast';
  x: number; y: number; vx: number; vy: number; at: number;
};

/** A sought recording frame has the same position as uninterrupted playback. */
export function createFreeCamera(time = 0): FreeCamera {
  return { mode: 'auto', x: 0, y: -FREE_AUTO_SCROLL_SPEED * time / 1000, vx: 0, vy: -FREE_AUTO_SCROLL_SPEED, at: time };
}

/** Integrate release momentum exactly, so damping is independent of frame rate. */
export function freeCameraAt(camera: FreeCamera, time: number) {
  const age = Math.max(0, time - camera.at) / 1000;
  if (camera.mode === 'held') return { x: camera.x, y: camera.y, vx: 0, vy: 0 };
  if (camera.mode === 'auto') return { x: camera.x, y: camera.y - FREE_AUTO_SCROLL_SPEED * age, vx: 0, vy: -FREE_AUTO_SCROLL_SPEED };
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
