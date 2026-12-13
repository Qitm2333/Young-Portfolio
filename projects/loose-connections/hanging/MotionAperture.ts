import * as THREE from 'three';
import { advanceSpan } from '../spanMotion';
import { canopyContacts } from './CanopyContacts';
import type { Aperture, distanceAperture } from './DistanceAperture';

export type MotionControl = {
  id: 'jellyfish' | 'kite' | 'swarm';
  anchorX: number; waveRate: number; reach: number; pulse: number;
};

// Only the attachment points are choreographed. Papers, joints and tassels
// keep their simulation state on every reversal, including mid-stroke taps.
export function motionAperture(study: Parameters<typeof distanceAperture>[0], supports: THREE.Mesh[], pins: THREE.Mesh[],
  open: boolean, controls: () => MotionControl): ReturnType<typeof distanceAperture> {
  const { id } = controls();
  const contact = canopyContacts(study.rig);
  supports.forEach(mesh => { mesh.visible = false; });
  const radii = pins.map(pin => pin.scale.x);
  const rest = study.mounts.map(m => m.position.clone());
  const still = () => ({span:Number(open),velocity:0});
  let core = still(), rim = still(), view = still(), time = 0;
  const tilt = () => {
    switch (id) {
      case 'swarm': return .14 + .47 * view.span;
      case 'jellyfish': return .08 + .24 * view.span;
      default: return .045;
    }
  };
  function place() {
    const {reach, pulse} = controls();
    const s = core.span, r = rim.span;
    const breath = pulse * (.5 - .5 * Math.cos(time * 2.4)) ** 2;
    study.mounts.forEach((m,i) => {
      const inner = i >= 8, p = rest[i];
      const a = Math.atan2(p.z,p.x), spread = inner ? s : r;
      m.position.copy(p);
      if (id === 'jellyfish') {
        const width = inner ? .32 + s * .77 : .25 + r * .82;
        m.position.x *= width * reach * (1 - .21 * breath);
        m.position.z *= width * reach * (1 - .21 * breath);
        m.position.y += (inner ? 93 : -28) + 96 * (1 - s) + 56 * breath - 118 * (r - s);
      } else if (id === 'kite') {
        const lift = inner ? r : s;
        const dart = pulse * Math.sin(time * 1.45) * lift;
        m.position.set(-100 + lift * 310 * reach + p.x * (.12 + .33 * r) + 44 * dart,
          68 + lift * 224 + p.x * .29 - Math.abs(p.z) * .24 + 28 * dart, p.z * .47);
      } else {
        const burst = (.13 + spread * (inner ? 1.55 : .98)) * reach;
        const twist = 1.55 * (s - r) + pulse * .28 * Math.sin(time * 1.65 + a);
        m.position.applyAxisAngle(axis, twist);
        m.position.x *= burst; m.position.z *= burst;
        m.position.y += 52 + spread * (inner ? 153 : -55) * pulse * Math.sin(3 * a + time);
      }
      pins[i].visible = true;
      pins[i].scale.setScalar(radii[i] * (i === 1 ? 1 : .55 + .35 * spread));
    });
  }
  const axis = new THREE.Vector3(0,1,0);
  function reset() {
    time = 0; core = still(); rim = still(); view = still();
    place(); study.rig.reset(); study.rig.step(0,0,0,'breeze');
  }
  function step(dt: number, settings: Aperture) {
    const h = dt * settings.speed;
    time += h * controls().waveRate;
    const expanding = settings.open;
    core = advanceSpan(core.span,core.velocity,expanding,h * .78);
    rim = advanceSpan(rim.span,rim.velocity,expanding,h * .38);
    view = advanceSpan(view.span,view.velocity,expanding,h * .29);
    place();
    const braking = Math.min(1,Math.abs(core.velocity-rim.velocity) / 5);
    contact(dt,settings.drag * (.17 + .85 * braking), .18 * (1-rim.span));
  }
  return {reset, step, get span(){return .25 + .75 * rim.span;}, get tilt(){return tilt();},
    rotation(rate, closed){return THREE.MathUtils.lerp(closed,rate,core.span) + rate * .13 * core.velocity;}};
}
