import * as THREE from 'three';
import { advanceSpan } from '../spanMotion';
import { canopyContacts } from './CanopyContacts';
import type { createVariation } from './variations';

export type Aperture = {topInset:number; apex?:{readonly current:SVGCircleElement|null}; open:boolean; speed:number; drag:number; toggle:()=>void; action:string};

export const gatheredPin = 1;

/** Move the suspension points in the tilted ring's local plane. Paper stays full size. */
export function distanceAperture(study: ReturnType<typeof createVariation>, supports: THREE.Mesh[], pins: THREE.Mesh[], open: boolean) {
  const below = study.id === 'below';
  const rest = study.mounts.map(m => m.position.clone());
  const sizes = pins.map(pin => pin.scale.x);
  const contact = canopyContacts(study.rig);
  let span = Number(open), velocity = 0, load = 0, spinKick = 0;
  let tilt = span, tiltVelocity = 0;
  function place() {
    for (const support of supports) {
      support.visible = span > .002;
      support.scale.set(span, below ? 1 : span, span);
    }
    study.mounts.forEach((mount, i) => {
      mount.position.copy(rest[i]).multiplyScalar(span);
      if (below) mount.position.y = rest[i].y;
      pins[i].scale.setScalar(sizes[i]*(i === gatheredPin ? 1 : THREE.MathUtils.smoothstep(span,0,.1)));
      pins[i].visible = i === gatheredPin || span > 0;
    });
  }
  function reset() {
    place();
    study.rig.reset();
    study.rig.step(0,0,0,'breeze');
  }
  function step(dt: number, settings: Aperture) {
    if (below) {
      const view = advanceSpan(tilt, tiltVelocity, settings.open, dt * settings.speed * (settings.open ? .48 : .42));
      tilt = view.span;
      tiltVelocity = view.velocity;
    }
    const rate = settings.speed * (below ? .72 : 1);
    const next = advanceSpan(span,velocity,settings.open,dt*rate);
    // Radial acceleration in ring radii/s². Smooth the braking impulse on quick reversals.
    const acceleration = Math.abs(next.velocity-velocity)*rate/dt;
    const targetLoad = Math.min(1, acceleration / 55);
    // Keep drag through the trailing swing, after the mounts have stopped.
    const response = targetLoad > load ? 18 : 3.6;
    load += (targetLoad - load) * -Math.expm1(-dt * response);
    velocity = next.velocity;
    span = Math.max(0,next.span);
    // Catch the fastest outward pull, then coast. Reversals never add impulses.
    const outward = settings.open ? THREE.MathUtils.clamp(velocity * rate / 5, 0, 1) : 0;
    spinKick = Math.max(outward, spinKick * Math.exp(-dt * (settings.open ? 2.8 : 12)));
    place();
    const gathered = 1-THREE.MathUtils.smoothstep(span,.08,.8);
    const pull = Math.min(1,Math.abs(velocity)*rate/3+load);
    const drag = settings.drag*(.42*gathered+.36*pull+1.1*load);
    if (gathered || drag > .001) contact(dt,drag,(below ? .25 : .55)*gathered);
  }
  return {
    reset, step,
    get span() { return span; },
    get tilt() { return THREE.MathUtils.clamp(tilt, 0, 1); },
    get spinScale() { return Math.min(span, 1) + 2.15 * spinKick; },
  };
}
