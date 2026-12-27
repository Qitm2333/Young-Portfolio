import { bounded } from './animation';
import { drawPart, isShape, type Shape, type Node, type XY } from './idleShape';

export const eyes = ['eye-left', 'eye-right'] as const;
export type Eye = typeof eyes[number];
export const blinkDefaults = { widen: 2.1, squeeze: 4.2, drop: 3.85, bow: 1.4 };
export const ruleRanges = { widen: [-3, 6], squeeze: [0, 9.5], drop: [-5, 9], bow: [-5, 6] };
export type Rule = keyof typeof blinkDefaults;
type Target = { amount: number; offsets: Node[] };
export type BlinkDesign = {
  rules: typeof blinkDefaults;
  targets: Record<Eye, Target[]>;
  // Existing projects may already have local shape offsets. Take their current
  // proportions as the starting point rather than reinterpreting earlier edits.
  reference: Record<Eye, XY>;
};

function dimensions(id: Eye, shape?: Shape): XY {
  const nodes = shape?.[id];
  return nodes ? [Math.max(1,20.8+nodes[2].at[0]-nodes[0].at[0]), Math.max(1,20.8+nodes[3].at[1]-nodes[1].at[1])] : [20.8,20.8];
}
export function newBlink(shape?: Shape): BlinkDesign {
  return { rules: { ...blinkDefaults }, targets: { 'eye-left': [], 'eye-right': [] },
    reference: { 'eye-left': dimensions('eye-left', shape), 'eye-right': dimensions('eye-right', shape) } };
}
export function validBlink(input: unknown): input is BlinkDesign {
  const d = input as BlinkDesign;
  if (!d?.rules || !d.targets || !d.reference) return false;
  return (Object.keys(ruleRanges) as Rule[]).every(k => Number.isFinite(d.rules[k]) &&
    d.rules[k] >= ruleRanges[k][0] && d.rules[k] <= ruleRanges[k][1]) && eyes.every(id => {
      const ref = d.reference[id], keys = d.targets[id];
      return Array.isArray(ref) && ref.length === 2 && ref.every(n => Number.isFinite(n) && n >= 1 && n <= 1100) &&
        Array.isArray(keys) && keys.length <= 100 && keys.every((key, i) => key && Number.isInteger(key.amount) &&
          key.amount > (i ? keys[i-1].amount : 0) && key.amount <= 100 && isShape({ [id]: key.offsets }));
    });
}

// Shape keys are offsets from the generated contour, measured in eye spans.
// Keys are local to one eye, not frames on the performance timeline.
function mapNodes(nodes: Node[], project: (p: XY) => XY): Node[] {
  return nodes.map(n => ({ at: project(n.at), incoming: n.incoming && project(n.incoming), outgoing: n.outgoing && project(n.outgoing) }));
}
export function writeTarget(d: BlinkDesign, id: Eye, amount: number, shape?: Shape, offsets?: Node[]): BlinkDesign {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 100) return d;
  const keys = d.targets[id].filter(k => k.amount !== amount);
  if (offsets) {
    const [w,h] = dimensions(id, shape);
    keys.push({ amount, offsets: mapNodes(offsets, ([x,y]) => [x/w,y/h]) });
    keys.sort((a,b) => a.amount-b.amount);
  }
  return { ...d, targets: { ...d.targets, [id]: keys } };
}
export function correction(d: BlinkDesign | undefined, id: Eye, amount: number, shape?: Shape): Node[] | undefined {
  if (!d || amount <= 0 || !d.targets[id].length) return;
  const keys = d.targets[id];
  const [w,h] = dimensions(id, shape);
  const a = [...keys].reverse().find(k => k.amount <= amount), b = keys.find(k => k.amount > amount);
  if (a?.amount === amount) return mapNodes(a.offsets, ([x,y]) => [x*w,y*h]);
  if (!b && amount >= 100) return;
  // Missing end targets mean zero correction, not a held pose. Blend only the
  // residual so that no easing is applied twice to the generated motion.
  const start = a?.amount ?? 0, t = (amount-start)/((b?.amount ?? 100)-start);
  const u = t*t*(3-2*t);
  return Array.from({length: 4}, (_, i) => {
    function blend(field: keyof Node): XY {
      const p = a?.offsets[i][field] ?? [0,0], q = b?.offsets[i][field] ?? [0,0];
      return [(p[0]+u*(q[0]-p[0]))*w, (p[1]+u*(q[1]-p[1]))*h];
    }
    return { at: blend('at'), incoming: blend('incoming'), outgoing: blend('outgoing') };
  });
}

// In the local eye axis the lid is a bowed capsule. Preserve the previous
// contour exactly at the default settings, including the negative anticipation.
function eyelid(blink: number, rules: typeof blinkDefaults): Node[] {
  const closed = Math.max(0, blink), stretch = Math.max(0, -blink);
  const h = 10.4 * (1 + stretch) - rules.squeeze * closed;
  const w = 10.4 + rules.widen * closed, k = .552285;
  const shift = (rules.bow-1.4)*closed;
  const edge = -1.05 * closed - .75*shift, center = .35 * closed + .25*shift;
  const top = center - h, bottom = center + h;
  const upper = Math.min(1.05*w, k * w + 3.6 * closed), lower = k * w + .45 * closed;
  const side = Math.min(h, k * h + .6 * closed);
  return [
    { at: [-w, edge], incoming: [-w, edge+side], outgoing: [-w, edge-side] },
    { at: [0, top], incoming: [-upper, top], outgoing: [upper, top] },
    { at: [w, edge], incoming: [w, edge-side], outgoing: [w, edge+side] },
    { at: [0, bottom], incoming: [lower, bottom], outgoing: [-lower, bottom] },
  ];
}
const open = eyelid(0, blinkDefaults);
export function drawEye(id: Eye, amount: number, tilt: number, head: string, shape?: Shape, design?: BlinkDesign, center?: XY, angle = 8.9, stretch = 0) {
  const lid = amount/100, rules = design?.rules ?? blinkDefaults;
  const nodes = eyelid(lid, rules);
  if (stretch) {
    const elongate = stretch*Math.max(0,-lid)/.15;
    for (const n of nodes) for (const p of [n.at,n.incoming!,n.outgoing!]) {
      p[0]*=1-.21*elongate; p[1]*=1+.22*elongate;
    }
  }
  let sx = 1, sy = 1;
  if (design) {
    const [w,h] = dimensions(id, shape);
    sx = bounded(w/design.reference[id][0], .05, 8);
    sy = bounded(h/design.reference[id][1], .05, 8);
  }
  if (sx !== 1 || sy !== 1) {
    nodes.forEach((n, i) => {
      for (const field of ['at','incoming','outgoing'] as const) {
        const [x,y] = open[i][field]!, p = n[field]!;
        n[field] = [x+(p[0]-x)*sx, y+(p[1]-y)*sy];
      }
    });
  }
  const drop = (rules.drop * Math.max(0,lid) + 25 * Math.min(0,lid))*sy - tilt*.08;
  const gaze = `translate(${-tilt * .41 - .45 * Math.max(0,lid)*sx} ${drop})`;
  const transform = `${head} ${gaze} translate(${center ? center.join(' ') : id === 'eye-right' ? '158.5 113.8' : '112 106.5'}) rotate(${angle})`;
  const generated = drawPart(id, nodes, transform, shape);
  const delta = correction(design,id,amount,shape);
  return delta ? drawPart(id, generated.nodes, transform, { [id]: delta }) : generated;
}
