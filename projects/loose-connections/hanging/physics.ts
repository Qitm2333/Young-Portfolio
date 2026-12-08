import * as THREE from 'three';

export const PHYSICS_CONTROLS = [
  { key: 'inertia', zh: '纸片质量', en: 'Paper mass', min: .25, max: 4, step: .05, initial: 1, unit: '×' },
  { key: 'stiffness', zh: '绳子硬度 · 抗弯', en: 'Cord stiffness', min: 0, max: 20, step: .1, initial: 18.5, unit: '×' },
  { key: 'damping', zh: '摆动阻尼', en: 'Swing damping', min: .15, max: 1.5, step: .05, initial: .5, unit: '' },
  { key: 'gravity', zh: '重力', en: 'Gravity', min: .25, max: 2, step: .05, initial: 1.25, unit: '×' },
  { key: 'elasticity', zh: '绳子拉伸柔度', en: 'Cord stretch compliance', min: 0, max: 20, step: 1, initial: 0, unit: '%' },
  { key: 'endMass', zh: '末端小球质量', en: 'Endpoint mass', min: .25, max: 10, step: .25, initial: 8, unit: '×' },
  { key: 'tailDamping', zh: '尾绳阻尼', en: 'Tail damping', min: .2, max: 1.2, step: .05, initial: .4, unit: '' },
] as const;
export const PHYSICS_HELP: Record<typeof PHYSICS_CONTROLS[number]['key'], readonly [string, string]> = {
  inertia: ['越重，越难被同样的风与拨动带动', 'Heavier paper responds less to the same wind or swipe.'],
  stiffness: ['越大越抗弯；0 最软，20 最挺', 'Higher resists bending. 0 is softest; 20 is firmest.'],
  damping: ['越大，整体摆动停得越快', 'Higher makes the swing settle sooner.'],
  gravity: ['影响自然下垂和回摆的速度', 'Controls gravity and the pace of the return swing.'],
  elasticity: ['越大越容易拉长；0 不拉长', 'Higher stretches more. 0 keeps the cord length.'],
  endMass: ['默认 8×；1× 为基准重量，只改重量，不改大小', 'Default 8×; 1× is the reference weight. Size stays the same.'],
  tailDamping: ['只控制末端细绳停得多快，不改变硬度', 'How quickly the fine tail settles, independently of stiffness.'],
};
export const WIND_CONTROLS = [
  { key: 'windRadial', zh: '径向风 · 随转速', en: 'Radial wind · follows spin', min: 0, max: 200, step: 1, initial: 0, unit: '%' },
  { key: 'windTurbulence', zh: '湍流强度', en: 'Turbulence', min: 0, max: 100, step: 1, initial: 100, unit: '%' },
  { key: 'windDirect', zh: '定向风强度', en: 'Directional wind', min: 0, max: 100, step: 1, initial: 0, unit: '%' },
  { key: 'windAzimuth', zh: '风向 · 0° 向右', en: 'Direction · 0° right', min: -180, max: 180, step: 5, initial: 0, unit: '°' },
  { key: 'windElevation', zh: '风向仰角', en: 'Wind elevation', min: -60, max: 60, step: 5, initial: 0, unit: '°' },
  { key: 'windScale', zh: '湍流尺度', en: 'Eddy size', min: .25, max: 3, step: .05, initial: 1, unit: '×' },
  { key: 'windRate', zh: '湍流变化速度', en: 'Turbulence rate', min: .1, max: 3, step: .1, initial: 1, unit: '×' },
] as const;
export const ALL_PHYSICS_CONTROLS = [...PHYSICS_CONTROLS, ...WIND_CONTROLS];
export type PhysicsSettings = Record<typeof ALL_PHYSICS_CONTROLS[number]['key'], number>;
export type RopeSettings = Pick<PhysicsSettings, typeof PHYSICS_CONTROLS[number]['key']>;
export type WindSettings = Pick<PhysicsSettings, typeof WIND_CONTROLS[number]['key']>;
export const DEFAULT_PHYSICS = Object.freeze(Object.fromEntries(ALL_PHYSICS_CONTROLS.map(control => [control.key, control.initial])) as PhysicsSettings);
export const PHYSICS_STORAGE_KEY = 'loose-connections-physics-v3';

export function ropeSettings(value: unknown): RopeSettings {
  const settings = normalizePhysics(value);
  return Object.fromEntries(PHYSICS_CONTROLS.map(control => [control.key, settings[control.key]])) as RopeSettings;
}

export function windSettings(value: unknown): WindSettings {
  const settings = normalizePhysics(value);
  return Object.fromEntries(WIND_CONTROLS.map(control => [control.key, settings[control.key]])) as WindSettings;
}

export function normalizePhysics(value: unknown): PhysicsSettings {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(ALL_PHYSICS_CONTROLS.map(control => {
    const candidate = source[control.key];
    return [control.key, typeof candidate === 'number' && Number.isFinite(candidate) ? THREE.MathUtils.clamp(candidate, control.min, control.max) : control.initial];
  })) as PhysicsSettings;
}

/** A handle follows the pointer smoothly; the shared rope follows its world-space position. */
export class AnchorMotion {
  readonly position = new THREE.Vector3();
  readonly target = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  readonly acceleration = new THREE.Vector3();
  private force = new THREE.Vector3();

  reset(position: THREE.Vector3) {
    this.position.copy(position); this.target.copy(position);
    this.velocity.set(0, 0, 0); this.acceleration.set(0, 0, 0);
  }

  step(dt: number) {
    if (dt <= 0) return;
    const steps = Math.ceil(dt * 240), h = dt / steps;
    this.acceleration.set(0, 0, 0);
    for (let i = 0; i < steps; i++) {
      this.force.subVectors(this.target, this.position).multiplyScalar(90).addScaledVector(this.velocity, -19);
      this.acceleration.addScaledVector(this.force, 1 / steps);
      this.velocity.addScaledVector(this.force, h);
      this.position.addScaledVector(this.velocity, h);
    }
  }
}
