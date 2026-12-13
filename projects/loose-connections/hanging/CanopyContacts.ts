import type { createHangingRig } from '../hanging-space';
import { pieceHeight } from '../score';

/** Soft contact in the print plane. Paper can overlap a little at the shared pin. */
export function canopyContacts(rig: ReturnType<typeof createHangingRig>) {
  const shapes = rig.cards.map(card => ({
    strand: card.strandIndex, joint: card.joint,
    rx: (card.piece.shape === 'arch' ? 41 : 35) * card.scale,
    ry: .46 * pieceHeight(card.piece) * card.scale / card.piece.size,
    x: 0, y: 0, vx: 0, vy: 0, mass: 0, dx: 0, dy: 0,
  }));
  function ends(shape: typeof shapes[number]) {
    const rope = rig.ropes[shape.strand]!;
    const body = rope.bodies[shape.joint];
    return [rope.particles[body.top], rope.particles[body.bottom]];
  }
  return (dt: number, drag: number, contact = 1) => {
    for (const s of shapes) {
      const [p,q] = ends(s);
      s.x = (p.position.x + q.position.x) / 2;
      s.y = (p.position.y + q.position.y) / 2;
      s.vx = (p.velocity.x + q.velocity.x) / 2;
      s.vy = (p.velocity.y + q.velocity.y) / 2;
      s.mass = p.mass + q.mass;
      s.dx = s.dy = 0;
    }
    for (let i = 0; i < shapes.length; i++) {
      const a = shapes[i];
      for (let j = i+1; j < shapes.length; j++) {
        const b = shapes[j];
        if (a.strand === b.strand) continue;
        const x = (b.x-a.x)/(a.rx+b.rx), y = (b.y-a.y)/(a.ry+b.ry);
        const d = Math.hypot(x,y);
        if (d >= 1) continue;
        // Prefer lateral yielding so the papers don't climb up the string.
        // Coincident centres split in strand order, even at zero wind.
        const nx = d < .001 ? 1 : x/d, ny = d < .001 ? 0 : .38*y/d;
        const closing = Math.max(0,(a.vx-b.vx)*nx + (a.vy-b.vy)*ny);
        const speed = Math.min(3400, (1-d)*3300 + closing*13) * dt * contact;
        const da = speed*b.mass/(a.mass+b.mass), db = speed-da;
        a.dx -= da*nx; a.dy -= da*ny;
        b.dx += db*nx; b.dy += db*ny;
      }
    }
    for (const s of shapes) {
      if (!s.dx && !s.dy) continue;
      for (const p of ends(s)) { p.velocity.x += s.dx; p.velocity.y += s.dy; }
    }
    // Dampen fast pulls after contact impulses, leaving the slow wind response intact.
    if (!drag) return;
    for (const rope of rig.ropes) {
      if (!rope) continue;
      for (let i = 1; i < rope.particles.length; i++) {
        const v = rope.particles[i].velocity;
        const excess = v.length() / rope.dimension - 1/12;
        if (excess > 0) v.multiplyScalar(1 / (1 + 5 * drag * excess * dt));
        // Resist upward whipping on reversals without slowing the return under gravity.
        const lift = v.y / rope.dimension - .07;
        if (lift > 0) v.y /= 1 + 28 * drag * lift * dt;
      }
    }
  };
}
