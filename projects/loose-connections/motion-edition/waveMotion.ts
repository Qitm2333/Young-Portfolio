import { smoothPath } from '../score';
import { atDistance, pathLengths, type Point } from '../strands/phrase-layout';

export const modes = [
  { id: 'traveling', number: '02A', en: 'Fixed', zh: '行波 · 定点', seconds: 4 },
  { id: 'flow', number: '02B', en: 'Flow', zh: '行波 · 流动', seconds: 8 },
  { id: 'knot', number: '03', en: 'Knot', zh: '绳结', seconds: 16 },
] as const;
export type Mode = typeof modes[number]['id'];
export const initialMode = () => {
  const id = new URLSearchParams(location.search).get('wave');
  return modes.find(mode => mode.id === id) ?? modes[0];
};
const tau = 2 * Math.PI;
const anchor = (u: number): Point => ({ x: 72 + 856*u, y: 106 });

const clearance = .018;
const flowPeriods = 2;

// Extra distance is measured in circuits. The ornaments follow the wave's
// speed with a short lag, so both travel the same total distance per pull.
export const stillFlow = { waveSpeed: 0, markSpeed: 0, lead: 0, age: Infinity, lift: 0, stretch: 0, startLift: 0, startStretch: 0 };

export function exciteFlow(motion: typeof stillFlow, waveSpeed: number) {
  return { ...motion, waveSpeed, age: 0, startLift: motion.lift, startStretch: motion.stretch };
}

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x*x*(3-2*x);
}

export function advanceFlow(motion: typeof stillFlow, dt: number, opening: boolean, decayMs: number) {
  // Hold the attack while the strand is still too short to show a full crest.
  // Integrate both sides of the hold boundary, even when a frame straddles it.
  const hold = Math.min(dt, Math.max(0, (opening ? .16 : .04) - motion.age));
  const decay = decayMs / 3000, lag = .055;
  const initial = motion.waveSpeed + (motion.markSpeed - motion.waveSpeed) * Math.exp(-hold / lag);
  const wave = Math.exp(-(dt-hold) / decay), follow = Math.exp(-(dt-hold) / lag);
  const waveSpeed = motion.waveSpeed * wave;
  const markSpeed = initial * follow + motion.waveSpeed * decay / (decay - lag) * (wave - follow);
  const waveStep = hold * motion.waveSpeed + decay * (motion.waveSpeed - waveSpeed);
  const markStep = waveStep + lag * (motion.markSpeed - markSpeed);

  // Start from the visible shape when a tap interrupts the previous gesture.
  const age = motion.age + dt;
  const reach = ease(age / (opening ? .14 : .11));
  const rise = ease(age / (opening ? .28 : .052));
  // Stretch only the recovery, keeping the two peaks timed to the opening spring.
  const recovery = opening ? decayMs / 650 : 1;
  const stretch = (motion.startStretch * (1-reach) + (opening ? .357 : -.22) * reach)
    * (1 - ease((age - .14) / (.46 * recovery)));
  const lift = (motion.startLift * (1-rise) + (opening ? .5 : .32) * rise)
    * (1 - ease((age - .28) / (.42 * recovery)));
  return { ...motion, age, stretch, lift, waveSpeed, markSpeed, markStep, lead: lag * markSpeed };
}

// Exact damped spring step. Keep velocity when a tap reverses the target.
export function advanceSpan(span: number, velocity: number, open: boolean, dt: number) {
  const target = Number(open);
  const offset = span - target;
  const decay = open ? 15 : 27;
  const frequency = open ? 12 : 0;
  const damping = Math.exp(-decay * dt);
  const cosine = Math.cos(frequency * dt);
  // Critical damping on the way in keeps the pins from crossing.
  const sine = frequency ? Math.sin(frequency * dt) / frequency : dt;
  const slope = velocity + decay * offset;
  const displacement = damping * (offset * cosine + slope * sine);
  const speed = damping * (slope * cosine - offset * frequency * frequency * sine) - decay * displacement;
  if (Math.abs(displacement) < .0005 && Math.abs(speed) < .025) return { span: target, velocity: 0 };
  return { span: target + displacement, velocity: speed };
}

function wavePoint(u: number, phase: number, amplitude: number, wavelength: number) {
  const p = anchor(u);
  if (u === 0 || u === 1) return p;
  const displacement = Math.sin(tau*(u/wavelength-phase)) * Math.sin(Math.PI*u) ** .65;
  return {x:p.x, y:p.y + amplitude*displacement};
}

// Reconstruct the launch tangent from both the moving wave and the bead's
// advance. Sampling at reveal (not the current frame) keeps scrubbing deterministic.
export function launchTilt(position: number, amplitude: number, wavelength: number) {
  const at = (u: number) => wavePoint(u, (u-position)*flowPeriods, amplitude, wavelength);
  const a = at(clearance - .008), b = at(clearance + .008);
  const angle = Math.atan2(b.y-a.y, b.x-a.x);
  return Math.max(-1, Math.min(1, angle / (Math.PI/3)));
}

// Only the ornaments circulate. Keep a little space around each pin and
// reach zero scale with zero slope before wrapping to the other end.
export function flowMark(position: number, progress: number, size: number) {
  const u = (position + progress) % 1;
  // Let larger silhouettes take more of the strand to unfold, without
  // changing the travel speed or the spacing of their centres.
  const span = .12 + .10 * Math.min(1, size / 1.32);
  const t = Math.min(1, Math.max(0, (Math.min(u, 1-u) - clearance) / span));
  // Spin starts at reveal, then coasts past full size with zero final velocity and acceleration.
  const spin = Math.min(1, Math.max(0, (u - clearance) / .35));
  return { u, size: t*t*(3-2*t), remainingTurn: (1 - spin) ** 2.5 };
}

// One continuous strand. Each pose adds slack in the middle, with a clear
// run out to both pins. Sample in material order, including through crossings.
function pose(handles: number[][]) {
  const points = [anchor(0), ...handles.map(([x,y]) => ({x,y})), anchor(1)];
  const samples: Point[] = [];
  for (let i=0; i<points.length-1; i++) {
    const a = points[Math.max(i-1,0)], b = points[i], c = points[i+1], d = points[Math.min(i+2,points.length-1)];
    for (let j=0; j<24; j++) {
      const t = j / 24;
      const coord = (k: keyof Point) => b[k] + .5*t*((c[k]-a[k]) + t*((2*a[k]-5*b[k]+4*c[k]-d[k]) + t*(3*(b[k]-c[k])+d[k]-a[k])));
      samples.push({x:coord('x'),y:coord('y')});
    }
  }
  samples.push(anchor(1));
  const lengths = pathLengths(samples);
  return Array.from({length: 161}, (_,i) => atDistance(samples,lengths,lengths.at(-1)!*i/160));
}

// Match corresponding folds, not whole-curve fractions: the first loop
// remains open while the second one winds in from the right.
const poses = [
  pose([[160,138],[244,181],[314,182],[387,157],[472,112],[552,64],[626,29],[699,11],[764,18],[843,54]]),
  pose([[214,157],[384,153],[481,37],[407,-76],[276,-49],[265,64],[401,140],[559,189],[666,178],[780,115]]),
  pose([[203,148],[388,132],[481,2],[387,-85],[241,-28],[326,90],[616,149],[724,248],[827,186],[749,61],[585,69],[552,196],[691,270],[826,196]]),
  pose([[196,159],[394,156],[641,-12],[514,-113],[325,-51],[349,130],[587,238],[734,191],[735,26],[521,60],[393,250],[538,288],[749,114],[821,71]]),
];

function knot(progress: number, slack: number) {
  const phase = 3 * slack * (.5 - .5 * Math.cos(tau * progress));
  const index = Math.min(2, Math.floor(phase));
  const f = phase - index;
  // Give the incoming right-hand loop its own portion of the string.
  function sample(pose: number, u: number) {
    const split = [.52,.68,.44,.44][pose];
    const t = (u < .5 ? u*2*split : split+(u-.5)*2*(1-split)) * 160;
    const k = Math.min(159,Math.floor(t));
    const a = poses[pose][k], b = poses[pose][k+1];
    return { x: a.x + (b.x-a.x)*(t-k), y: a.y + (b.y-a.y)*(t-k) };
  }
  return poses[index].map((_,i) => {
    const u = i/160;
    const a = sample(index,u), b = sample(index+1,u);
    const prev = sample(Math.max(index-1,0),u), next = sample(Math.min(index+2,3),u);
    const mix = (k: keyof Point) => a[k] + f*(1-f)*((1-f)*(b[k]-prev[k]) - f*(next[k]-a[k]))*.35 + f*f*(3-2*f)*(b[k]-a[k]);
    return {x:mix('x'),y:mix('y')};
  });
}

// Clip a short stretch out of the lower strand at each crossing. The paper
// shows through the gap, including its grain, without a white masking stroke.
function interlace(points: Point[], lengths: number[]) {
  const gaps: number[] = [];
  for (let i=1; i<points.length; i++) {
    const a = points[i-1], b = points[i], dx = b.x-a.x, dy = b.y-a.y;
    for (let j=i+4; j<points.length; j++) {
      const c = points[j-1], d = points[j];
      if (Math.max(c.x,d.x)<Math.min(a.x,b.x) || Math.min(c.x,d.x)>Math.max(a.x,b.x)) continue;
      const ex=d.x-c.x, ey=d.y-c.y, det=dx*ey-dy*ex;
      if (Math.abs(det)<1e-6) continue;
      const t=((c.x-a.x)*ey-(c.y-a.y)*ex)/det;
      const v=((c.x-a.x)*dy-(c.y-a.y)*dx)/det;
      if (t<0 || t>=1 || v<0 || v>=1) continue;
      gaps.push(lengths[i-1] + t*(lengths[i]-lengths[i-1]));
    }
  }
  const dash: number[] = [];
  let start = 0;
  for (const at of gaps) {
    if (at < start+8) continue;
    dash.push(at-start-8,16);
    start = at+8;
  }
  return dash.length ? [...dash,lengths.at(-1)!,0].join(' ') : 'none';
}

export function waveFrame(mode: Mode, progress: number, amplitude: number, wavelength: number, slack: number, span = 1, stretch = 0) {
  if (mode === 'knot') {
    const points = knot(progress, slack);
    const lengths = pathLengths(points);
    return { d: smoothPath(points), dash: interlace(points, lengths), point: (u: number) => atDistance(points, lengths, u*lengths.at(-1)!) };
  }
  // Two wave periods per circuit keep the speed identical in both variants.
  // Change wavelength around the midpoint so stretching doesn't shift the entire wave.
  const length = wavelength * (1 + stretch);
  const phase = mode === 'flow' ? progress * flowPeriods + .5 * (1/length - 1/wavelength) : progress;
  const point = (u: number) => {
    const p = wavePoint(u, phase, amplitude * span * span, length);
    return { x: 500 + (p.x - 500) * span, y: p.y };
  };
  return { dash: 'none', d: smoothPath(Array.from({length:101}, (_,i) => point(i/100))), point };
}
