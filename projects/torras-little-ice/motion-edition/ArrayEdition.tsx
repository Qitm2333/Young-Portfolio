import { useMemo, useRef } from 'react';
import { createMotionSampler, DEFAULT_SETTINGS } from '../hex-flow/motion';
import { useArtClock } from '../inline-notes/useArtClock';
import { CUBE_IDLE_SPEED, CUBE_OPEN_SPIN_DURATION, createCubeCoast, openingSpin, returnAngularSpeed } from '../playground/cubeSpin';
import { columnCubeOutline } from './columnCube';

const SCALE = .38;
const COLUMN_PITCH = 136;
const ROW_PITCH = 88;
const STAGGER = 88;
const LEAD_IN = 240;
const HOLD = 520;
const REST = 340;
const GLYPHS = [':)', '+', '♡', '~', 'ᴗ_ᴗ', '∞', '✧', ':D', '♪', '++', '˙꒳˙', '...'];
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;
const spread = (45 / SCALE - innerOffset) / innerSlope;
const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread,
  openingDuration: 680, closingDuration: 600 });
const rest = sampler.frame('open', 0);
const open = sampler.frame('open', sampler.openDuration);
const closingAt = CUBE_OPEN_SPIN_DURATION + sampler.openDuration + HOLD;
const gestureDuration = closingAt + sampler.closingContact;
const exitSpeed = 2 * Math.PI * 4000 / 680;
const initialSpin = openingSpin(0, CUBE_IDLE_SPEED, exitSpeed, Math.PI / 2);
const coast = createCubeCoast(returnAngularSpeed(sampler.closingSpeed * SCALE, SCALE), .85);
const repeatSpins = new Map<number, ReturnType<typeof openingSpin>>();
const spinAfter = (interval: number) => {
  let spin = repeatSpins.get(interval);
  if (!spin) {
    const elapsed = (interval - gestureDuration) / 1000;
    spin = openingSpin(coast.angleAt(elapsed), coast.speedAt(elapsed), exitSpeed, Math.PI / 2);
    repeatSpins.set(interval, spin);
  }
  return spin;
};

type LaneNodes = { group: SVGGElement; path: SVGPathElement; cube: SVGPathElement; clip: SVGRectElement };

/** One original M-2 gesture per diagonal, shared by every symbol on that beat. */
export function ArrayEdition({ width, height, paused, reduced, seek }: {
  width: number; height: number; paused: boolean; reduced: boolean; seek: number;
}) {
  const host = useRef<HTMLElement>(null);
  const nodes = useRef(new Map<number, LaneNodes>());
  const lanes = useMemo(() => {
    const columns = Math.ceil(width / COLUMN_PITCH) + 2;
    const rows = Math.ceil(height / ROW_PITCH) + 2;
    const groups = Array.from({ length: columns + rows - 1 }, () => [] as {
      id: number; x: number; y: number; glyph: string; ink: boolean;
    }[]);
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      groups[row + column].push({ id: row * columns + column,
        x: width / 2 + (column - (columns - 1) / 2) * COLUMN_PITCH + (row % 2 ? .25 : -.25) * COLUMN_PITCH,
        y: height / 2 + (row - (rows - 1) / 2) * ROW_PITCH,
        glyph: GLYPHS[(row * 5 + column * 7) % GLYPHS.length],
        ink: (row + column * 3) % 7 === 0,
      });
    }
    return groups;
  }, [width, height]);
  const period = LEAD_IN + (lanes.length - 1) * STAGGER + gestureDuration + REST;
  const paint = (time: number) => {
    const cycle = Math.floor(time / period);
    const local = time % period;
    const reverse = cycle % 2 === 1;
    if (host.current) {
      host.current.dataset.time = String(time);
      host.current.dataset.period = String(period);
      host.current.dataset.direction = reverse ? 'up' : 'down';
    }
    for (let lane = 0; lane < lanes.length; lane++) {
      const node = nodes.current.get(lane);
      if (!node) continue;
      const delay = LEAD_IN + (reverse ? lanes.length - 1 - lane : lane) * STAGGER;
      const previousDelay = LEAD_IN + (reverse ? lane : lanes.length - 1 - lane) * STAGGER;
      const interval = period + delay - previousDelay;
      const age = local - delay;
      const spinning = !reduced && (age < CUBE_OPEN_SPIN_DURATION || age >= gestureDuration);
      const closing = !spinning && !reduced && age >= closingAt;
      const openingAge = age - CUBE_OPEN_SPIN_DURATION;
      const pose = spinning ? rest : reduced ? open
        : closing ? sampler.frame('close', age - closingAt)
        : openingAge >= sampler.openDuration ? open : sampler.frame('open', openingAge);
      let angle = 0;
      if (spinning) {
        if (age < 0 && cycle > 0) angle = coast.angleAt((age + interval - gestureDuration) / 1000);
        else if (age >= 0 && age < CUBE_OPEN_SPIN_DURATION) angle = (cycle ? spinAfter(interval) : initialSpin).angleAt(age / CUBE_OPEN_SPIN_DURATION);
        else if (age >= gestureDuration) angle = coast.angleAt((age - gestureDuration) / 1000);
        node.cube.setAttribute('d', columnCubeOutline(angle));
      } else node.path.setAttribute('d', pose.path);
      node.group.dataset.form = spinning ? 'cube' : 'brackets';
      const room = Math.max(0, pose.innerEdge * 2 * SCALE - 10);
      // The fixed-size glyph is physically clipped by the moving inner edges.
      // It cannot fade through the lines or change size at the end of a wave.
      node.clip.setAttribute('x', String(-room / 2));
      node.clip.setAttribute('width', String(room));
      node.group.setAttribute('opacity', String(.34 + .66 * smooth(pose.extension / spread)));
      node.group.dataset.phase = spinning ? age < 0 ? 'rest' : age < CUBE_OPEN_SPIN_DURATION ? 'spin' : 'coast'
        : closing ? 'closing' : openingAge < sampler.openDuration ? 'opening' : 'hold';
      node.group.dataset.angle = angle.toFixed(5);
    }
  };
  useArtClock({ active: true, paused, reduced, seek, initialTime: seek, paint, stats: host });

  return <section ref={host} className="edition-array" aria-label="A staggered field of rotating cubes unfolds into brackets in diagonal waves."
    data-cells={lanes.reduce((count, lane) => count + lane.length, 0)}>
    <svg className="array-field" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>{lanes.map((_, lane) => <g key={lane}>
        <path id={`array-contour-${lane}`} d={rest.path} />
        <path id={`array-cube-${lane}`} d={columnCubeOutline(0)} />
        <clipPath id={`array-clip-${lane}`} clipPathUnits="userSpaceOnUse"><rect x="0" y="-22" width="0" height="44" /></clipPath>
      </g>)}</defs>
      {lanes.map((cells, lane) => <g key={lane} opacity=".34" ref={group => {
        if (group) nodes.current.set(lane, { group,
          path: group.ownerSVGElement!.querySelector(`#array-contour-${lane}`)!,
          cube: group.ownerSVGElement!.querySelector(`#array-cube-${lane}`)!,
          clip: group.ownerSVGElement!.querySelector(`#array-clip-${lane} rect`)!,
        });
        else nodes.current.delete(lane);
      }}>{cells.map(cell => <g key={cell.id} transform={`translate(${cell.x} ${cell.y})`}
        className={cell.ink ? 'array-cell array-cell-ink' : 'array-cell'}>
        <g transform={`scale(${SCALE})`} fill="none" stroke="currentColor" strokeWidth={1.65 / SCALE}
          strokeLinecap="round" strokeLinejoin="round">
          <use className="array-cube" href={`#array-cube-${lane}`} />
          <g className="array-brackets"><use href={`#array-contour-${lane}`} /><use href={`#array-contour-${lane}`} transform="rotate(180)" /></g>
        </g>
        <g clipPath={`url(#array-clip-${lane})`}><text textAnchor="middle" dominantBaseline="central">{cell.glyph}</text></g>
      </g>)}</g>)}
    </svg>
  </section>;
}
