import * as THREE from 'three';

/** A torsional spring on the artwork, independent of the gravity-bearing links. */
export class FacingSpring {
  readonly artwork = new THREE.Group();
  readonly velocity = new THREE.Vector3();
  private polarity = 1;
  private direction = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private torque = new THREE.Vector3();
  private axis = new THREE.Vector3();
  private increment = new THREE.Quaternion();
  private inverse = new THREE.Quaternion();

  constructor(readonly face: THREE.Object3D, private readonly orbitingView = false) { face.add(this.artwork); }

  private target(camera: THREE.Vector3) {
    this.face.getWorldPosition(this.direction);
    this.direction.subVectors(camera, this.direction);
    this.face.getWorldQuaternion(this.inverse).invert();
    this.direction.applyQuaternion(this.inverse).normalize();
    if (this.orbitingView) {
      // Pick the nearer side of the uncorrected paper as the lens passes underneath.
      // A dead band at grazing incidence prevents wind from flipping the target each frame.
      if (this.direction.z * this.polarity < -.06) this.polarity *= -1;
      return this.direction.multiplyScalar(this.polarity);
    }
    this.direction.multiplyScalar(this.polarity);
    // Looking straight up must still read as hanging paper, rather than a flat ceiling.
    const tilt = Math.hypot(this.direction.x, this.direction.z) * .42;
    this.direction.y = THREE.MathUtils.clamp(this.direction.y, -tilt, tilt);
    return this.direction.normalize();
  }

  reset(camera: THREE.Vector3, strength: number) {
    this.artwork.quaternion.identity(); this.velocity.set(0, 0, 0); this.polarity = 1;
    if (!this.orbitingView && this.target(camera).z < 0) this.polarity = -1;
    // Start in a settled pose; subsequent changes retain their angular momentum.
    for (let i = 0; i < 180; i++) this.step(camera, 1 / 60, strength);
  }

  step(camera: THREE.Vector3, dt: number, strength: number) {
    if (dt <= 0) return;
    const target = this.target(camera), q = this.artwork.quaternion;
    // Run the same spring on the faster camera clock, without increasing its resting pull.
    const elapsed = dt * (this.orbitingView ? 4 : 1);
    const steps = Math.max(1, Math.ceil(elapsed * 120)), h = elapsed / steps;
    for (let i = 0; i < steps; i++) {
      this.normal.set(0, 0, 1).applyQuaternion(q);
      this.torque.crossVectors(this.normal, target).multiplyScalar(7 * strength / 100);
      // A weak attachment memory leaves a visible oblique angle and wind-driven lag.
      const sign = q.w < 0 ? -1 : 1;
      this.axis.set(q.x, q.y, q.z);
      const sine = this.axis.length();
      const angle = 2 * Math.atan2(sine, Math.abs(q.w));
      if (sine > 1e-10) this.torque.addScaledVector(this.axis, -1.2 * sign * angle / sine);
      this.velocity.addScaledVector(this.torque, h).multiplyScalar(Math.exp(-2.2 * h));
      this.velocity.clampLength(0, 1.6);
      const speed = this.velocity.length();
      if (speed > 1e-10) {
        this.increment.setFromAxisAngle(this.axis.copy(this.velocity).divideScalar(speed), speed * h);
        q.premultiply(this.increment).normalize();
      }
    }
  }
}
