type HitTest = (x: number, y: number) => number | undefined;
type Pluck = (index: number, dx: number, dy: number) => void;

/** A gesture may begin anywhere on the artboard. Sweep the whole pointer path
 * so a fast touch does not skip a small form between browser pointer events.
 * Starting on a form retains the existing held-form drag response.
 */
export class SurfaceSwipe {
  readonly index: number | undefined;
  moved = false;
  private x: number;
  private y: number;

  constructor(private startX: number, private startY: number, hit: HitTest) {
    this.x = startX; this.y = startY; this.index = hit(startX, startY);
  }

  move(x: number, y: number, hit: HitTest, pluck: Pluck) {
    const dx = x - this.x, dy = y - this.y;
    if (Math.hypot(x - this.startX, y - this.startY) > 4) this.moved = true;
    if (this.moved && (dx || dy)) {
      if (this.index !== undefined) pluck(this.index, dx, dy);
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
      const portions = new Map<number, number>();
      for (let i = 1; i <= steps; i++) {
        const index = hit(this.x + dx * i / steps, this.y + dy * i / steps);
        if (index !== undefined && index !== this.index) portions.set(index, (portions.get(index) ?? 0) + 1 / steps);
      }
      for (const [index, portion] of portions) pluck(index, dx * portion, dy * portion);
    }
    this.x = x; this.y = y;
  }
}
