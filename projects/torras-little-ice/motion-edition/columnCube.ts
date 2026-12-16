import { Quaternion, Vector3 } from 'three';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';

type Point = { x: number; y: number };
const radius = 17;
const half = 80 * Math.sqrt(3 / 2) / 2 - radius;
// The same body-diagonal view and cube-local Z axis as the accepted Cube study.
const view = new Quaternion().setFromUnitVectors(new Vector3(1, 1, 1).normalize(), new Vector3(0, 0, 1));
view.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 12));
const axis = new Vector3(0, 1, 0);
const vertices = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => new Vector3(x * half, y * half, z * half))));
const spin = new Quaternion();
const orientation = new Quaternion();
const projected = new Vector3();
const cross = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

function hull(points: Point[]) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const lower: Point[] = [], upper: Point[] = [];
  for (const point of points) {
    while (lower.length > 1 && cross(lower.at(-2)!, lower.at(-1)!, point) <= .00001) lower.pop();
    lower.push(point);
  }
  for (const point of [...points].reverse()) {
    while (upper.length > 1 && cross(upper.at(-2)!, upper.at(-1)!, point) <= .00001) upper.pop();
    upper.push(point);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function rotate(angle: number) {
  spin.setFromAxisAngle(axis, angle);
  orientation.copy(view).multiply(spin);
}

function project(angle: number) {
  rotate(angle);
  return hull(vertices.map(vertex => {
    projected.copy(vertex).applyQuaternion(orientation);
    return { x: projected.x, y: -projected.y };
  }));
}

const canonical = project(0);
const fitX = REST_HEX_EXTENTS.halfWidth / (Math.max(...canonical.map(p => Math.abs(p.x))) + radius);
const fitY = REST_HEX_EXTENTS.halfHeight / (Math.max(...canonical.map(p => Math.abs(p.y))) + radius);
const point = (p: Point) => `${(p.x * fitX).toFixed(3)} ${(p.y * fitY).toFixed(3)}`;

/** Orthographic silhouette of a rounded cube: the projected inner box plus
 * a circular offset. Exact SVG arcs keep it crisp without one WebGL per row. */
export function columnCubeOutline(angle: number) {
  const polygon = project(angle);
  const normals = polygon.map((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: (b.y - a.y) / length, y: (a.x - b.x) / length };
  });
  const offset = (p: Point, normal: Point) => ({ x: p.x + radius * normal.x, y: p.y + radius * normal.y });
  let path = `M${point(offset(polygon[0], normals.at(-1)!))}`;
  polygon.forEach((vertex, i) => {
    const next = polygon[(i + 1) % polygon.length];
    path += `A${(radius * fitX).toFixed(3)} ${(radius * fitY).toFixed(3)} 0 0 1 ${point(offset(vertex, normals[i]))}`;
    path += `L${point(offset(next, normals[i]))}`;
  });
  return `${path}Z`;
}

// Local axes in SVG coordinates, with camera depth retained for hiding back faces.
export function columnCubeAxes(angle: number) {
  rotate(angle);
  const basis = (x: number, y: number, z: number) => {
    projected.set(x, y, z).applyQuaternion(orientation);
    return { x: projected.x * fitX, y: -projected.y * fitY, z: projected.z };
  };
  return { x: basis(1, 0, 0), y: basis(0, 1, 0), z: basis(0, 0, 1), half, radius };
}
