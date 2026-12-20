import { columnCubeAxes } from '../motion-edition/columnCube';

type Axis = ReturnType<typeof columnCubeAxes>['x'];
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => t * t * (3 - 2 * t);

// Each half-ribbon travels from the knot around a rounded cross-section.
// Stop where the rotating surface normal turns away from the viewer.
function band(top: Axis, side: Axis, sign: number, half: number, radius: number) {
  const limit = Math.PI / 2 + Math.atan2(sign * side.z, top.z);
  const point = (u: number, v: number) =>
    (sign * side.x * u + top.x * v).toFixed(2) + ' ' + (sign * side.y * u + top.y * v).toFixed(2);
  const edge = half + radius;
  let d = 'M' + point(0, edge) + 'L' + point(half, edge);
  function corner(center: number, from: number, to: number) {
    const count = Math.ceil((to - from) * 4);
    for (let i = 1; i <= count; i++) {
      const a = from + (to - from) * i / count;
      d += 'L' + point(half + radius * Math.sin(a), center + radius * Math.cos(a));
    }
  }
  corner(half, 0, Math.min(limit, Math.PI / 2));
  if (limit > Math.PI / 2) {
    d += 'L' + point(edge, -half);
    corner(-half, Math.PI / 2, limit);
  }
  return d;
}

// Anchor both loop tips to the same lid diagonal. The ribbon has some
// depth, so even edge-on its outline stays rounded rather than folding flat.
function bowPath(x: Axis, up: Axis, z: Axis) {
  const acrossX = (x.x - z.x) * Math.SQRT1_2;
  const acrossY = (x.y - z.y) * Math.SQRT1_2;
  const depthX = (x.x + z.x) * Math.SQRT1_2;
  const breadth = Math.hypot(12.5 * acrossX, 10 * depthX);
  const ear = (sign: number) => {
    const dx = sign * 29 * acrossX + 25 * up.x;
    const dy = sign * 29 * acrossY + 25 * up.y;
    // Taper the near loop smoothly as its tip projects back onto the knot.
    const spread = breadth / Math.hypot(dx, dy, 16);
    const point = (along: number, out: number) =>
      (dx * along - dy * out * spread).toFixed(2) + ' ' + (dy * along + dx * out * spread).toFixed(2);
    return `M0 0C${point(.35, 1)} ${point(1, 1.3)} ${point(1, 0)}S${point(.35, -1)} 0 0Z`;
  };
  return ear(-1) + ear(1);
}

export function GiftWrap() {
  return <g className="cube-wrap" visibility="hidden" aria-hidden="true">
    <g className="wrap-bands" strokeDasharray="1 1">
      {[0, 1, 2, 3].map(i => <path key={i} pathLength="1" />)}
    </g>
    <path className="wrap-bow" />
  </g>;
}

export function prepareWrap(root: SVGGElement) {
  const bands = root.querySelector<SVGGElement>('.wrap-bands')!;
  const paths = bands.querySelectorAll('path');
  const bow = root.querySelector('.wrap-bow')!;
  return (angle: number, remaining: number, sinceContact: number) => {
    const tied = ease(clamp(Math.min(remaining / 240, sinceContact / 390)));
    const knot = ease(clamp((tied - .62) / .38));
    const { x, y, z, half, radius } = columnCubeAxes(angle);
    // The two loose ends pull back towards each silhouette before the text appears.
    bands.setAttribute('stroke-dashoffset', String(Math.min(0, tied / .84 - 1)));
    bands.setAttribute('opacity', String(clamp(tied * 5)));
    paths.forEach((path, i) => path.setAttribute('d', band(y, i < 2 ? x : z, i % 2 ? 1 : -1, half, radius)));
    bow.setAttribute('d', bowPath(x, y, z));
    bow.setAttribute('transform', 'translate(' + y.x * (half + radius) + ' ' + y.y * (half + radius) + ') scale(' + knot + ')');
  };
}
