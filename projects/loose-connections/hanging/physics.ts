import * as THREE from 'three';

export const PHYSICS_CONTROLS = [
  { key: 'inertia', zh: '纸片质量', en: 'Paper mass', min: .25, max: 4, step: .05, initial: 1, unit: '×' },
  { key: 'stiffness', zh: '绳子弯曲挺度', en: 'Cord bending stiffness', min: 0, max: 2, step: .05, initial: 1, unit: '×' },
  { key: 'damping', zh: '摆动阻尼', en: 'Swing damping', min: .15, max: 1.5, step: .05, initial: .5, unit: '' },
  { key: 'gravity', zh: '重力', en: 'Gravity', min: .25, max: 2, step: .05, initial: 1, unit: '×' },
  { key: 'elasticity', zh: '绳子拉伸柔度', en: 'Cord stretch compliance', min: 0, max: 20, step: 1, initial: 0, unit: '%' },
  { key: 'tailDamping', zh: '尾绳阻尼', en: 'Tail damping', min: .2, max: 1.2, step: .05, initial: .55, unit: '' },
] as const;
export type PhysicsSettings = Record<typeof PHYSICS_CONTROLS[number]['key'], number>;
export const DEFAULT_PHYSICS = Object.freeze(Object.fromEntries(PHYSICS_CONTROLS.map(control => [control.key, control.initial])) as PhysicsSettings);
export const PHYSICS_STORAGE_KEY = 'loose-connections-physics-v1';

export function normalizePhysics(value: unknown): PhysicsSettings {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(PHYSICS_CONTROLS.map(control => {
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
