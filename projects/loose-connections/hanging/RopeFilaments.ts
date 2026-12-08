import * as THREE from 'three';
import type { createHangingRig } from '../hanging-space';

/** Fixed mesh buffers follow the simulated polyline, including slack and stretching. */
export function ropeFilaments(rig: ReturnType<typeof createHangingRig>, strand: number, geometry: THREE.BufferGeometry, material: THREE.Material, scale: number) {
  const root = rig.roots[strand];
  const make = () => {
    const mesh = new THREE.Mesh(geometry, material); root.add(mesh); return mesh;
  };
  const heads = Array.from({ length: 3 }, make), tails = Array.from({ length: 8 }, make);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), delta = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function connect(mesh: THREE.Mesh, first: THREE.Vector3, last: THREE.Vector3, trimStart = 0, trimEnd = 0) {
    a.copy(first); b.copy(last); root.worldToLocal(a); root.worldToLocal(b);
    delta.subVectors(b, a);
    const length = delta.length();
    mesh.visible = length > trimStart + trimEnd;
    if (!mesh.visible) return;
    delta.divideScalar(length); a.addScaledVector(delta, trimStart); b.addScaledVector(delta, -trimEnd);
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(up, delta);
    mesh.scale.set(.425 * scale, length - trimStart - trimEnd, .425 * scale);
  }
  return () => {
    root.updateWorldMatrix(true, false);
    const rope = rig.ropes[strand]; if (!rope) return;
    heads.forEach((mesh, j) => connect(mesh, rope.particles[rope.head[j]].position,
      rope.particles[rope.head[j + 1]].position, j === 0 ? 15 * scale : 0, j === 2 ? scale : 0));
    const last = rope.bodies.at(-1)!.bottom;
    // The last body's lower endpoint, two gap nodes, then the six light tail links.
    const points = [last, last + 1, ...rope.tail];
    tails.forEach((mesh, j) => connect(mesh, rope.particles[points[j]].position,
      rope.particles[points[j + 1]].position, j === 0 ? scale : 0, j === 7 ? 4 * scale : 0));
  };
}
