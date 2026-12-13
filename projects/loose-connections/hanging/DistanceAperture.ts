import * as THREE from 'three';
import { advanceSpan } from '../spanMotion';
import { canopyContacts } from './CanopyContacts';
import type { createVariation } from './variations';

export type Aperture = {topInset:number; apex?:{readonly current:SVGCircleElement|null}; moveFoot?:(progress:number)=>void; open:boolean; speed:number; gatherSpeed?:number; closedRotation:number; spinSpread:number; drag:number; toggle:()=>void; action:string};

export const gatheredPin = 1;

/** Move the suspension points in the tilted ring's local plane. Paper stays full size. */
export function distanceAperture(study: ReturnType<typeof createVariation>, supports: THREE.Mesh[], pins: THREE.Mesh[], open: boolean) {
  const below = study.id === 'below';
  const rest = study.mounts.map(m => m.position.clone());
  const sizes = pins.map(pin => pin.scale.x);
  const contact = canopyContacts(study.rig);
  let span = Number(open), velocity = 0, load = 0, spinKick = 0;
  let tilt = span, tiltVelocity = 0;
  let gatherSpin = 0;
  const radial = new THREE.Vector3();
  // At a shared pin the hoop has no lever arm. Carry its azimuth into
  // the hanging papers without moving the pin or changing their heights.
  function turnBundle(dt: number, weight: number, spread: number, spreadSpeed: number) {
    const response = -Math.expm1(-dt * 7 * weight);
    // A rotating cone opens with angular speed squared, in either direction.
    // Soften the opening kick so it can't fling the bundle above the pin.
    const drive = spread / 100 * (spreadSpeed / .52) ** 2;
    const slope = 2 * Math.tanh(drive / 2);
    study.rig.ropes.forEach((rope, i) => {
      if (!rope) return;
      const pin = rope.particles[0].position;
      radial.copy(rest[i]).applyQuaternion(study.group.quaternion);
      radial.y = 0;
      radial.normalize();
      for (const body of rope.bodies) {
        for (const j of [body.top, body.bottom]) {
          const p = rope.particles[j];
          const drop = Math.max(0, pin.y - p.position.y);
          const radius = rest[i].length() * .23 * -Math.expm1(-drop / 85) + drop * slope;
          p.velocity.x += (6 * (pin.x + radial.x * radius - p.position.x) - p.velocity.x) * response;
          p.velocity.z += (6 * (pin.z + radial.z * radius - p.position.z) - p.velocity.z) * response;
        }
      }
    });
  }
  // The shrinking hoop loses leverage. Transfer its turn along the tangent only,
  // leaving gravity and the radial swing to the rope solver.
  function carryGatherSpin(dt: number, pull: number, opening: boolean) {
    // Keep Distance turning while the bundled cords settle, but release on a new open.
    const decay = below ? 4.5 : opening ? 2.8 : 1.1;
    gatherSpin = Math.max(pull, gatherSpin * Math.exp(-dt * decay));
    if (gatherSpin < .001) return;
    const blend = -Math.expm1(-dt * 28 * gatherSpin);
    const target = study.angularVelocity * (1 + (below ? 2.5 : 1.8) * gatherSpin);
    for (const rope of study.rig.ropes) {
      if (!rope) continue;
      for (let i = 1; i < rope.particles.length; i++) {
        const { position: p, velocity: v } = rope.particles[i];
        const radiusSq = p.x * p.x + p.z * p.z;
        const angularMomentum = p.z * v.x - p.x * v.z;
        // Fade near the axis, where a tiny displacement can imply a huge spin.
        const core = radiusSq + 40 * 40;
        const delta = blend * (target * radiusSq - angularMomentum) / core;
        v.x += p.z * delta;
        v.z -= p.x * delta;
        if (!below) {
          // Supply the inward acceleration for the turn without amplifying fast swipes.
          const omega = (p.z * v.x - p.x * v.z) / core;
          const inward = dt * Math.min(omega * omega, 64) * Math.min(1, gatherSpin * 5);
          v.x -= p.x * inward;
          v.z -= p.z * inward;
        }
      }
    }
  }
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
  function reset(initial = open) {
    span = tilt = Number(initial);
    velocity = tiltVelocity = load = spinKick = gatherSpin = 0;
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
    const speed = settings.open ? settings.speed : (settings.gatherSpeed ?? settings.speed);
    const rate = speed * (below ? .72 : 1);
    const next = advanceSpan(span,velocity,settings.open,dt*rate);
    // Radial acceleration in ring radii/s². Smooth the braking impulse on quick reversals.
    const acceleration = Math.abs(next.velocity-velocity)*rate/dt;
    const targetLoad = Math.min(1, acceleration / 55);
    // Keep drag through the trailing swing, after the mounts have stopped.
    const response = targetLoad > load ? 18 : 3.6;
    load += (targetLoad - load) * -Math.expm1(-dt * response);
    velocity = next.velocity;
    span = Math.max(0,next.span);
    // Match the direction of the pull so spring recoil cannot retrigger the spin.
    const pullSpeed = settings.open ? velocity : -velocity;
    const kick = THREE.MathUtils.clamp(pullSpeed * rate / 5, 0, 1);
    const decay = settings.open ? 2.8 : 3.6;
    spinKick = Math.max(kick, spinKick * Math.exp(-dt * decay));
    carryGatherSpin(dt, settings.open ? 0 : kick, settings.open);
    place();
    const gathered = 1-THREE.MathUtils.smoothstep(span,.08,.8);
    const pull = Math.min(1,Math.abs(velocity)*rate/3+load);
    const drag = settings.drag*(.42*gathered+.36*pull+1.1*load);
    const bundled = 1 - THREE.MathUtils.smoothstep(span, 0, .23);
    if (bundled) {
      // Let Looking Up keep a little of the spin burst as the canopy folds.
      const spin = Math.abs(study.angularVelocity);
      const steady = Math.min(spin, Math.abs(settings.closedRotation) * .065);
      const spreadSpeed = settings.open ? spin : THREE.MathUtils.lerp(steady, spin, below ? .4 : 0);
      turnBundle(dt, bundled, settings.spinSpread, spreadSpeed);
    }
    if (gathered || drag > .001) contact(dt,drag,(below ? .25 : .55) * (1 - bundled) * gathered);
  }
  return {
    reset, step,
    get span() { return span; },
    get tilt() { return THREE.MathUtils.clamp(tilt, 0, 1); },
    rotation(openRate: number, closedRate: number) {
      const base = THREE.MathUtils.lerp(closedRate, openRate, Math.min(span, 1));
      // Distance is nearly edge-on; carry the hoop through the whole gather.
      const sweep = below ? 0 : 6 * gatherSpin;
      return base + openRate * (2.15 * spinKick + sweep);
    },
  };
}
