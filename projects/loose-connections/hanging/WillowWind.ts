import * as THREE from 'three';
import type { Motion } from '../score';
import type { PhysicsSettings } from './physics';

// Smooth lattice noise has no repeating time cycle. Its analytic derivatives
// avoid finite-difference sampling and remain continuous across cell boundaries.
const fade = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const derivative = (x: number) => 30 * x * x * (x - 1) * (x - 1);
function hash(x: number, y: number, z: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}
function gradient(x: number, y: number, z: number, seed: number, target: THREE.Vector3) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fade(fx), v = fade(fy), w = fade(fz);
  const du = derivative(fx), dv = derivative(fy), dw = derivative(fz);
  target.set(0, 0, 0);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const value = hash(ix + i, iy + j, iz + k, seed);
    const a = i ? u : 1 - u, b = j ? v : 1 - v, c = k ? w : 1 - w;
    target.x += value * (i ? du : -du) * b * c;
    target.y += value * a * (j ? dv : -dv) * c;
    target.z += value * a * b * (k ? dw : -dw);
  }
  return target;
}

/** Only Willow adds this local spectrum to the shared wind. The mean directional
 * flow stays intact; smaller moving eddies bend individual sections differently.
 * Every strand samples the same world-space field, without per-strand animation.
 */
export function createWillowWind(dimension: number) {
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  return (position: THREE.Vector3, time: number, strength: number, motion: Motion, settings: PhysicsSettings, target: THREE.Vector3) => {
    const turbulence = settings.windTurbulence / 100;
    if (!strength || !turbulence) return target;
    const azimuth = THREE.MathUtils.degToRad(settings.windAzimuth);
    const elevation = THREE.MathUtils.degToRad(settings.windElevation);
    const direct = settings.windDirect / 100 * dimension * 2 * strength;
    const flowX = Math.cos(azimuth) * Math.cos(elevation) * direct;
    const flowY = Math.sin(elevation) * direct;
    const flowZ = Math.sin(azimuth) * Math.cos(elevation) * direct;
    // Keep a little of the shared large weather pattern, underneath local gusts.
    target.set(flowX + (target.x - flowX) * .22, flowY + (target.y - flowY) * .22, flowZ + (target.z - flowZ) * .22);
    const t = time * settings.windRate * (motion === 'breathe' ? .35 : motion === 'wave' ? .7 : .55);
    const length = dimension * .09 * settings.windScale;
    for (let octave = 0; octave < 3; octave++) {
      const scale = octave === 0 ? 1 : octave === 1 ? .46 : .21;
      const size = length * scale;
      const x = (position.x - flowX * t * .035) * .6 / size + t * .08 + 13.7;
      const y = (position.y - flowY * t * .035) / size + t * .11 - 9.3;
      const z = (position.z - flowZ * t * .035) / size + t * .18 + 5.1;
      gradient(x, y, z, 17041 + octave * 7919, a);
      gradient(x + 19.1, y - 7.7, z + 11.3, 63029 + octave * 3571, b);
      const amplitude = dimension * 3.2 * strength * turbulence * (octave === 0 ? .62 : octave === 1 ? .28 : .1);
      // Curl of two noise potentials, with the x-coordinate stretch accounted for.
      target.x += (b.y - .65 * a.z) * amplitude;
      target.y -= .6 * b.x * amplitude;
      target.z += .39 * a.x * amplitude;
    }
    return target;
  };
}

export const WILLOW_WARMUP_SECONDS = 12;
