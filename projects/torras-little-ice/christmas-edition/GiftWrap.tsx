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
    // A quarter turn exchanges the two bands. Foreshorten the far ear and
    // lift the near one so the knot reads at thumbnail size throughout the turn.
    const sway = Math.sin(4 * angle);
    const ear = (sign: number) => {
      const width = sign * (32 + sign * sway * 4);
      const lift = 30 + sign * sway * 7;
      return 'M0 0C' + width * .35 + ' ' + -lift + ' ' + width * 1.1 + ' ' + -lift * 1.25 + ' ' + width + ' ' + -lift * .57
        + 'Q' + width * .91 + ' -4 0 0Z';
    };
    bow.setAttribute('d', ear(-1) + ear(1));
    bow.setAttribute('transform', 'translate(' + y.x * (half + radius) + ' ' + y.y * (half + radius) + ') scale(' + knot + ')');
  };
}
