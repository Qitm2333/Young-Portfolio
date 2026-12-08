import * as THREE from 'three';
import type { Motion } from '../score';
import type { PhysicsSettings } from './physics';

export type WindSampler = (position: THREE.Vector3, time: number, target: THREE.Vector3) => THREE.Vector3;

/** Add horizontal air flowing away from a spinning support's center. Air speed
 * follows actual angular speed, including the gradual start and stop. The core
 * softens continuously to zero so crossing the axis never flips the flow. */
export function addRadialWind(position: THREE.Vector3, center: THREE.Vector3, dimension: number, angularVelocity: number, strength: number, gain: number, target: THREE.Vector3) {
  const x = position.x - center.x, z = position.z - center.z;
  const core = dimension * .12;
  const speed = dimension * Math.abs(angularVelocity) * 2.4 * strength * gain / Math.sqrt(x * x + z * z + core * core);
  target.x += x * speed;
  target.z += z * speed;
  return target;
}

/** Continuous, deterministic air velocity in world space. Directional flow and
 * spatial eddies add together; neither prescribes a paper or rope angle.
 */
export function sampleWind(position: THREE.Vector3, time: number, dimension: number, strength: number, motion: Motion, settings: PhysicsSettings, target: THREE.Vector3) {
  const azimuth = THREE.MathUtils.degToRad(settings.windAzimuth ?? 0);
  const elevation = THREE.MathUtils.degToRad(settings.windElevation ?? 0);
  const direct = (settings.windDirect ?? 0) / 100 * dimension * 2;
  target.set(Math.cos(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.sin(azimuth) * Math.cos(elevation)).multiplyScalar(direct);
  const flowX = target.x, flowY = target.y, flowZ = target.z;
  const turbulence = (settings.windTurbulence ?? 100) / 100;
  if (turbulence && strength) {
    const length = dimension * (settings.windScale ?? 1);
    const rate = (settings.windRate ?? 1) * (motion === 'breathe' ? .35 : motion === 'wave' ? .7 : .55);
    const t = time * rate;
    // Large coherent eddies plus a smaller, weaker scale. Curl of a vector
    // potential gives a divergence-free field, with no frame-to-frame randomness.
    for (let octave = 0; octave < 2; octave++) {
      const frequency = (octave ? 2.17 : 1) * Math.PI * 2 / length;
      const x = (position.x - flowX * time * .04) * frequency + 1.37 + octave * 2.8;
      const y = (position.y - flowY * time * .04) * frequency - .79 + octave * 1.9;
      const z = (position.z - flowZ * time * .04) * frequency + .51 - octave * 2.3;
      const sx = Math.sin(x + t * .67), cx = Math.cos(x + t * .67);
      const sy = Math.sin(y - t * .91), cy = Math.cos(y - t * .91);
      const sz = Math.sin(z + t * .83), cz = Math.cos(z + t * .83);
      const xx = Math.cos(x - t * .57), xs = Math.sin(x - t * .57);
      const yy = Math.sin(y + t), yc = Math.cos(y + t);
      const zz = Math.sin(z - t * .73), zc = Math.cos(z - t * .73);
      const amplitude = dimension * 1.1 * turbulence * (octave ? .25 : .75);
      target.x += (-.22 * sx * sy - cz * xx) * amplitude;
      target.y += (-.12 * yy * zz - .22 * cx * cy) * amplitude;
      target.z += (-sz * xs - .12 * yc * zc) * amplitude;
    }
  }
  return target.multiplyScalar(strength);
}
