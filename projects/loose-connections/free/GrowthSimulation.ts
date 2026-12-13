import { FORMATS, type Format, type Piece } from '../score';

export type GrowthSettings = { rate: number; attraction: number; softness: number; density: number };
export const DEFAULT_GROWTH: GrowthSettings = { rate: 1, attraction: 35, softness: 65, density: 85 };
export const MAX_FORMS = 320;
const TAU = Math.PI * 2;
const contours: Piece['shape'][] = ['clover', 'bean', 'arch', 'disc', 'star', 'flower'];
const proportions = { clover: [1, .96], bean: [1, .62], arch: [1, .65], disc: [1, 1], star: [1, .96], flower: [.93, 1] } as const;
// Sparse births keep the letters legible at full density. Radii are in paper units.
const accents = new Map([
  [2, { letter: 'L', radius: .114, width: .88 }],
  [7, { letter: 'O', radius: .079, width: 1 }],
  [15, { letter: 'O', radius: .119, width: 1 }],
  [26, { letter: 'S', radius: .093, width: .78 }],
  [40, { letter: 'E', radius: .103, width: .92 }],
]);
const connection = new Map([
  [2, { letter: 'C', radius: .087, width: .94 }],
  [5, { letter: 'O', radius: .066, width: 1 }],
  [9, { letter: 'N', radius: .081, width: 1 }],
  [14, { letter: 'N', radius: .071, width: 1 }],
  [19, { letter: 'E', radius: .078, width: .92 }],
  [25, { letter: 'C', radius: .067, width: .94 }],
  [31, { letter: 'T', radius: .084, width: .9 }],
  [37, { letter: 'I', radius: .069, width: .5 }],
  [44, { letter: 'O', radius: .082, width: 1 }],
  [51, { letter: 'N', radius: .072, width: 1 }],
]);
export type GrowingForm = {
  accent?: { letter: string; radius: number; width: number };
  id: number; parent: number; piece: Piece; radius: number; born: number; matureAt: number;
  x: number; y: number; vx: number; vy: number; angle: number; spin: number;
  size: number; squashX: number; squashY: number; squashVX: number; squashVY: number;
  stressX: number; stressY: number;
};

/** A confined, growing colony. Expanding bodies create local contact pressure;
 * a weak central field keeps it cohesive. Rounded walls gather the colony
 * inward after filling, then a new cycle begins from a single form. */
export class GrowthSimulation {
  readonly bodies: GrowingForm[] = [];
  readonly width: number; readonly height: number; readonly unit: number;
  readonly bounds: { inset: number; width: number; height: number; radius: number; area: number };
  time = 0;
  cycle = 0;
  phase: 'growing' | 'settling' | 'contracting' = 'growing';
  containerScale = 1;
  private phaseTime = 0;
  private boundaryRate = 0;
  private clock = 0;
  private nextBirth = 1.05;
  private randomState: number;
  private initialSeed: number;
  private accumulator = 0;
  private contactArea = 0;
  constructor(format: Format, seed = 0, private readonly lettering = false, private readonly brisk = false) {
    const frame = FORMATS[format];
    this.width = frame.width; this.height = frame.height; this.unit = Math.min(this.width, this.height);
    const inset = this.unit * .085, width = this.width - inset * 2, height = this.height - inset * 2, radius = this.unit * .14;
    this.bounds = { inset, width, height, radius, area: width * height - (4 - Math.PI) * radius * radius };
    this.initialSeed = this.randomState = (seed + 1) * 17389;
    this.spawn(-1);
  }
  private random() {
    this.randomState = (Math.imul(this.randomState, 1664525) + 1013904223) >>> 0;
    return this.randomState / 4294967296;
  }
  reset() {
    this.bodies.length = 0; this.time = this.clock = this.accumulator = this.contactArea = 0;
    this.cycle = this.phaseTime = this.boundaryRate = 0; this.phase = 'growing'; this.containerScale = 1;
    this.nextBirth = 1.05; this.randomState = this.initialSeed; this.spawn(-1);
  }
  private spawn(parentId: number) {
    const id = this.bodies.length;
    const accent = this.lettering ? (this.brisk ? connection : accents).get(id) : undefined;
    const parent = this.bodies[parentId];
    const shape = !parent ? 'clover' : this.random() < .54 ? parent.piece.shape : contours[Math.floor(this.random() * contours.length)];
    const color = !parent ? 0 : (parent.piece.color + 1 + Math.floor(this.random() * 4)) % 5;
    const radius = this.unit * (accent?.radius ?? (.0384 + this.random() * .0368) * (id === 0 ? 1.08 : 1));
    let direction = this.random() * TAU;
    // Pick an opening around the parent. A split starts inside its silhouette,
    // then its rapidly growing contact radius pushes both neighbors apart.
    if (parent) {
      let best = -Infinity;
      const startDirection = direction;
      for (let i = 0; i < 10; i++) {
        const a = startDirection + i * TAU / 10, x = parent.x + Math.cos(a) * radius * 1.3, y = parent.y + Math.sin(a) * radius * 1.3;
        let room = Math.min(x, this.width - x, y, this.height - y);
        for (const other of this.bodies) if (other !== parent) room = Math.min(room, Math.hypot(x - other.x, y - other.y) - other.radius * other.size);
        if (room > best) { best = room; direction = a; }
      }
    }
    const nx = Math.cos(direction), ny = Math.sin(direction);
    const body: GrowingForm = {
      id, accent, parent: parentId, piece: { shape, color, size: 1, flip: this.random() > .5 }, radius, born: this.time, matureAt: this.time + .28,
      x: parent ? parent.x + nx * parent.radius * .6 : this.width / 2,
      y: parent ? parent.y + ny * parent.radius * .6 : this.height / 2,
      vx: parent ? parent.vx + nx * this.unit * .055 : 0, vy: parent ? parent.vy + ny * this.unit * .055 : 0,
      angle: accent ? (this.random() - .5) * .38 : parent ? parent.angle + (this.random() - .5) * .9 : -.16, spin: (this.random() - .5) * .5,
      size: 0, squashX: 0, squashY: 0, squashVX: 0, squashVY: 0, stressX: 0, stressY: 0,
    };
    if (parent) {
      parent.vx -= nx * this.unit * .07; parent.vy -= ny * this.unit * .07;
    }
    this.bodies.push(body);
    const [rx, ry] = accent ? [accent.width, 1] : proportions[shape]; this.contactArea += Math.PI * radius * radius * rx * ry;
  }
  private support(body: GrowingForm, nx: number, ny: number) {
    const [rx, ry] = body.accent ? [body.accent.width, 1] : proportions[body.piece.shape], c = Math.cos(body.angle), s = Math.sin(body.angle);
    const x = nx * c + ny * s, y = -nx * s + ny * c;
    return body.radius * body.size * Math.sqrt((rx * (1 + body.squashX) * x) ** 2 + (ry * (1 + body.squashY) * y) ** 2);
  }
  private boundaryContact(body: GrowingForm) {
    const width = this.bounds.width * this.containerScale, height = this.bounds.height * this.containerScale, radius = this.bounds.radius * this.containerScale;
    const x = body.x - this.width / 2, y = body.y - this.height / 2;
    const qx = Math.abs(x) - width / 2 + radius, qy = Math.abs(y) - height / 2 + radius;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), distance = Math.hypot(ox, oy);
    const clearance = radius - distance - Math.min(Math.max(qx, qy), 0);
    const nx = distance > 1e-8 ? ox / distance * Math.sign(x) : qx > qy ? Math.sign(x) : 0;
    const ny = distance > 1e-8 ? oy / distance * Math.sign(y) : qy >= qx ? Math.sign(y) : 0;
    const overlap = this.support(body, nx, ny) - clearance;
    const wallSpeed = this.boundaryRate / Math.max(1e-8, this.containerScale) * (x * nx + y * ny + clearance);
    return { nx, ny, overlap, wallSpeed };
  }
  step(dt: number, settings: GrowthSettings) {
    if (dt <= 0) return;
    this.accumulator += Math.min(dt, .1);
    const h = 1 / 120;
    while (this.accumulator + 1e-10 >= h) { this.advance(h, settings); this.accumulator -= h; }
  }
  private advance(h: number, settings: GrowthSettings) {
    // The edition speeds up reproduction, not gravity, contact or the paper spring.
    const cadence = this.brisk ? 1 + Math.max(0, settings.rate-1)*.32 : 1;
    this.time += h; this.clock += h * settings.rate * cadence;
    if (this.phase === 'contracting') {
      this.phaseTime += h;
      const duration = this.brisk ? .49 : .86;
      const u = Math.min(1, this.phaseTime / duration);
      // Moving walls accelerate inward. Geometry keeps its natural size until
      // the space is physically smaller than a form; this is not a scene zoom.
      this.containerScale = 1 - u * u * u;
      this.boundaryRate = -3 * u * u / duration;
      if (u >= 1) {
        this.bodies.length = 0; this.contactArea = 0; this.clock = this.phaseTime = 0;
        this.nextBirth = 1.05; this.phase = 'growing'; this.containerScale = 1; this.boundaryRate = 0; this.cycle++;
        this.spawn(-1);
        return;
      }
    }
    // Allow for the open counters and thin strokes when packing type.
    const capacity = this.bounds.area * (.7 + settings.density * (this.lettering ? .004 : .012));
    if (this.phase === 'growing' && (this.contactArea >= capacity || this.bodies.length >= MAX_FORMS)) {
      this.phase = 'settling'; this.phaseTime = 0;
    }
    if (this.phase === 'settling') {
      this.phaseTime += h;
      if (this.phaseTime >= (this.brisk ? .72 : 2)) { this.phase = 'contracting'; this.phaseTime = 0; }
    }
    if (this.phase === 'growing' && this.clock >= this.nextBirth) {
      // Reproduction stays in the inner colony; contact pressure carries the
      // older forms outward. A short recovery prevents a parent splitting twice.
      const candidates = this.bodies.filter(b => this.time > b.matureAt + (this.brisk ? .08 : .45));
      const next = this.bodies.length;
      const side = !this.lettering ? 0 : this.brisk
        ? (connection.has(next) ? (next % 2 ? 1 : -1) : 0)
        : accents.has(next) ? (next === 7 || next === 26 ? 1 : -1) : 0;
      let parent = candidates[0], best = -Infinity;
      for (const body of candidates) {
        const x = (body.x - this.width / 2) / this.width, y = (body.y - this.height / 2) / this.height;
        const score = this.random() * .65 - (x * x + y * y) * 2.5 + side * x * 1.25;
        if (score > best) { best = score; parent = body; }
      }
      if (parent) { this.spawn(parent.id); parent.matureAt = this.time + (this.brisk ? .32 : .6); }
      // If the first pair is still opening, retry instead of losing an entire beat.
      if (parent || !this.brisk) this.nextBirth = this.clock + Math.max(.19, .86 / Math.sqrt(1 + this.bodies.length * .14));
    }
    const softness = settings.softness / 100, spring = 1150 - softness * 470;
    const attraction = settings.attraction / 100 * 1.9;
    for (const body of this.bodies) {
      const age = this.time - body.born;
      // The first form also grows from zero. Its slightly longer entrance
      // establishes the same expansion-and-recovery rhythm as later splits.
      const t = age / (body.id === 0 ? .14 : .105);
      body.size = Math.max(0, 1 - Math.exp(-t * 1.25) * (Math.cos(t * 1.9) + .2 * Math.sin(t * 1.9)));
      if (this.phase === 'contracting') {
        const room = Math.min(this.bounds.width, this.bounds.height) * this.containerScale / 2;
        body.size *= Math.min(1, room / (body.radius * 1.5));
      }
      body.stressX = body.stressY = 0;
      body.vx += (this.width / 2 - body.x) * attraction * h;
      body.vy += (this.height / 2 - body.y) * attraction * h;
      if (body.accent) body.spin -= body.angle * 6 * h;
      body.vx *= Math.exp(-3.5 * h); body.vy *= Math.exp(-3.5 * h); body.spin *= Math.exp(-4 * h);
    }
    const compress = (body: GrowingForm, nx: number, ny: number, overlap: number) => {
      const c = Math.cos(body.angle), s = Math.sin(body.angle), x = nx * c + ny * s, y = -nx * s + ny * c;
      const strain = Math.min(.22, overlap / body.radius * .55) * softness;
      body.stressX += (y * y - x * x) * strain; body.stressY += (x * x - y * y) * strain;
    };
    const press = (body: GrowingForm, nx: number, ny: number, overlap: number, speed: number) => {
      const force = Math.max(0, overlap * spring - speed * 15);
      body.vx += nx * force * h; body.vy += ny * force * h;
      compress(body, nx, ny, overlap);
    };
    for (let i = 0; i < this.bodies.length; i++) {
      const a = this.bodies[i];
      for (let j = i + 1; j < this.bodies.length; j++) {
        const b = this.bodies[j], dx = b.x - a.x, dy = b.y - a.y;
        if (Math.abs(dx) > (a.radius + b.radius) * 1.15 || Math.abs(dy) > (a.radius + b.radius) * 1.15) continue;
        const distance = Math.hypot(dx, dy), nx = distance > 1e-6 ? dx / distance : 1, ny = distance > 1e-6 ? dy / distance : 0;
        const overlap = this.support(a, nx, ny) + this.support(b, nx, ny) - distance;
        if (overlap <= 0) continue;
        const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        press(a, -nx, -ny, overlap * .5, speed * .5); press(b, nx, ny, overlap * .5, speed * .5);
        // Friction transfers some of the separating motion into a little roll.
        const slip = ((b.vy - a.vy) * nx - (b.vx - a.vx) * ny) / Math.max(1, a.radius + b.radius);
        a.spin += slip * h * .55; b.spin += slip * h * .55;
      }
    }
    for (const body of this.bodies) {
      body.x += body.vx * h; body.y += body.vy * h; body.angle += body.spin * h;
      const contact = this.boundaryContact(body);
      if (contact.overlap > 0) compress(body, contact.nx, contact.ny, contact.overlap);
      const birth = body.id ? Math.sin(Math.min(1, (this.time - body.born) / .24) * Math.PI) * .16 * softness : 0;
      const targetX = Math.max(-.2, Math.min(.2, body.stressX + birth)), targetY = Math.max(-.2, Math.min(.2, body.stressY - birth));
      body.squashVX += ((targetX - body.squashX) * 190 - body.squashVX * 19) * h;
      body.squashVY += ((targetY - body.squashY) * 190 - body.squashVY * 19) * h;
      body.squashX += body.squashVX * h; body.squashY += body.squashVY * h;
      // Use the same non-bouncing wall constraint before and during closure.
      // Remove outward velocity relative to the moving wall, without adding
      // an extra spring impulse on top of positional correction.
      for (let i = 0; i < 3; i++) {
        const { nx, ny, overlap, wallSpeed } = this.boundaryContact(body);
        if (overlap <= 1e-5) break;
        body.x -= nx * overlap; body.y -= ny * overlap;
        const outward = body.vx * nx + body.vy * ny - wallSpeed;
        if (outward > 0) { body.vx -= nx * outward; body.vy -= ny * outward; }
      }
    }
  }
  stir(x: number, y: number, dx: number, dy: number) {
    if (this.phase === 'contracting') return;
    const reach = this.unit * .2;
    for (const body of this.bodies) {
      const weight = Math.exp(-((x - body.x) ** 2 + (y - body.y) ** 2) / (reach * reach));
      body.vx += dx * weight * 3; body.vy += dy * weight * 3; body.spin += (dx - dy) * weight * .002;
    }
  }
}
