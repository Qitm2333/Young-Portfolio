import {
  ArrowHelper, CanvasTexture, Group, Mesh, MeshBasicMaterial,
  OrthographicCamera, Quaternion, Scene, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';
import { CUBE_HANDOFF_DURATION } from './player';
import type { Visual } from './player';
import { createCubeReview } from './cubeReview';

const canonicalView = new Quaternion().setFromUnitVectors(
  new Vector3(1, 1, 1).normalize(), new Vector3(0, 0, 1),
);
// Roll the body diagonal so the six projected vertices sit on the hexagon axes.
canonicalView.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 12));
const floatInk = [0x729c94, 0x8ca9bd, 0x566e69, 0xcda383, 0x9fbbb2, 0x6d8da2];
const ease = (t: number) => { const p = Math.max(0, Math.min(1, t)); return 1 - (1 - p) ** 3; };
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const IDLE_SPEED = .55;
export type RotationAxis = { x: number; y: number; z: number; visible?: boolean };

type ScreenPoint = { x: number; y: number };
const cross = (a: ScreenPoint, b: ScreenPoint, c: ScreenPoint) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

function convexHull(points: ScreenPoint[]) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const hull: ScreenPoint[] = [];
  for (const point of points) {
    while (hull.length > 1 && cross(hull[hull.length - 2], hull[hull.length - 1], point) <= .0001) hull.pop();
    hull.push(point);
  }
  const lower = hull.length;
  for (let i = points.length - 2; i >= 0; i--) {
    const point = points[i];
    while (hull.length > lower && cross(hull[hull.length - 2], hull[hull.length - 1], point) <= .0001) hull.pop();
    hull.push(point);
  }
  hull.pop();
  return hull;
}

const distanceToHull = (point: ScreenPoint, hull: ScreenPoint[]) => {
  let nearest = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    const t = lengthSq ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq)) : 0;
    nearest = Math.min(nearest, Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t));
  }
  return nearest;
};

function silhouetteError(a: ScreenPoint[], b: ScreenPoint[]) {
  const directed = (source: ScreenPoint[], target: ScreenPoint[]) => Math.max(...source.map(point => distanceToHull(point, target)));
  return Math.max(directed(a, b), directed(b, a));
}

export function mountCubes(root: HTMLElement, visual: () => Visual, rotationAxis: { current: RotationAxis }) {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); }
  catch { return null; }
  renderer.setClearColor(0, 0);
  // Render the 3D fill with supersampling as well as MSAA. The vector outline
  // below stays resolution independent; the extra samples keep the fill edge
  // and interior from softening when the study is zoomed in.
  renderer.setPixelRatio(Math.min(4, Math.max(3, window.devicePixelRatio || 1)));
  renderer.domElement.setAttribute('data-cube-canvas', '');
  root.append(renderer.domElement);

  const vectorOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  vectorOverlay.setAttribute('aria-hidden', 'true');
  vectorOverlay.setAttribute('preserveAspectRatio', 'none');
  Object.assign(vectorOverlay.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none', zIndex: '2' });
  const vectorPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  vectorPath.setAttribute('fill', 'none');
  vectorPath.setAttribute('stroke', '#294338');
  vectorPath.setAttribute('stroke-linejoin', 'round');
  vectorPath.setAttribute('stroke-linecap', 'round');
  vectorOverlay.append(vectorPath);
  root.append(vectorOverlay);

  // `?cubeDebug=1` overlays the resting SVG contour in magenta for a direct,
  // high-contrast alignment check. It is absent from the normal presentation.
  const debugGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const debugCubeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const debugPathA = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const debugPathB = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const debugCubePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const debug = new URLSearchParams(location.search).has('cubeDebug');
  if (debug) {
    debugGroup.setAttribute('fill', 'none');
    debugGroup.setAttribute('stroke', '#ec168c');
    debugGroup.setAttribute('stroke-width', '3.35');
    debugGroup.setAttribute('stroke-linecap', 'round');
    debugGroup.setAttribute('stroke-linejoin', 'round');
    debugPathB.setAttribute('transform', 'rotate(180)');
    debugGroup.append(debugPathA, debugPathB);
    debugCubeGroup.setAttribute('fill', 'none');
    debugCubeGroup.setAttribute('stroke', '#294338');
    debugCubeGroup.setAttribute('stroke-width', '3.35');
    debugCubeGroup.setAttribute('stroke-linecap', 'round');
    debugCubeGroup.setAttribute('stroke-linejoin', 'round');
    debugCubeGroup.append(debugCubePath);
    vectorOverlay.append(debugCubeGroup, debugGroup);
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 2000);
  camera.position.z = 460;
  // Viewed along a body diagonal, an orthographic cube projects to a regular
  // hexagon. This edge length gives it the same 80-unit radius as the SVG.
  const edge = 80 * Math.sqrt(3 / 2);
  // The white fill and vector contour share this exact rounded cube geometry.
  const cornerRadius = 17;
  const geometry = new RoundedBoxGeometry(edge, edge, edge, 12, cornerRadius);
  const position = geometry.attributes.position;
  const distinct = new Map<string, [number, number, number]>();
  const sample = new Vector3();
  let projectedHalfWidth = 0, projectedHalfHeight = 0;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    sample.set(x, y, z).applyQuaternion(canonicalView);
    projectedHalfWidth = Math.max(projectedHalfWidth, Math.abs(sample.x));
    projectedHalfHeight = Math.max(projectedHalfHeight, Math.abs(sample.y));
    distinct.set(`${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`, [x, y, z]);
  }
  const fit = {
    x: REST_HEX_EXTENTS.halfWidth / projectedHalfWidth,
    y: REST_HEX_EXTENTS.halfHeight / projectedHalfHeight,
  };
  const localVertices = [...distinct.values()];
  const projectedHull = (orientation: Quaternion) => {
    const points = localVertices.map(([x, y, z]) => {
      sample.set(x, y, z).applyQuaternion(orientation);
      return { x: sample.x * fit.x, y: sample.y * fit.y };
    });
    return convexHull(points);
  };
  const restingSilhouette = projectedHull(canonicalView);
  const matchAngleCache = new Map<string, number>();
  const matchingAngle = (axis: Vector3) => {
    if (axis.lengthSq() < .0001) return 0;
    const key = `${axis.x.toFixed(3)},${axis.y.toFixed(3)},${axis.z.toFixed(3)}`;
    const cached = matchAngleCache.get(key);
    if (cached !== undefined) return cached;
    const scoreAt = (angle: number) => {
      spin.setFromAxisAngle(axis, angle);
      return silhouetteError(restingSilhouette, projectedHull(canonicalView.clone().multiply(spin)));
    };
    // Test exact cube symmetries rather than stopping at the edge of an error
    // tolerance. An arbitrary user axis returns to the fit after a full turn.
    const result = [Math.PI / 2, 2 * Math.PI / 3, Math.PI, 4 * Math.PI / 3, 3 * Math.PI / 2, 2 * Math.PI]
      .find(angle => scoreAt(angle) < .0001) ?? Math.PI * 2;
    matchAngleCache.set(key, result);
    return result;
  };
  // A white fill keeps the cube's interior clean; its outline is drawn by the
  // SVG path projected from this same mesh below.
  const shell = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const hero = new Mesh(geometry, shell);
  const fitGroup = new Group();
  fitGroup.scale.set(fit.x, fit.y, 1);
  fitGroup.add(hero);
  // Debug gizmo follows the cube's own X/Y/Z basis. With the cube viewed
  // corner-on, the three positive axes project as the three spokes in the
  // reference sketch (vertical, upper-right, lower-right).
  const axisGizmo = new Group();
  const axisLength = 112;
  const axisHeadLength = 13;
  const axisHeadWidth = 8;
  const axisDefinitions = [
    // Match the hand-drawn screen projection: Z points up, X up-right, Y down-right.
    { label: 'X', direction: new Vector3(0, 0, -1), color: 0xd34d3f },
    { label: 'Y', direction: new Vector3(1, 0, 0), color: 0x4e8c63 },
    { label: 'Z', direction: new Vector3(0, 1, 0), color: 0x477ba8 },
  ];
  for (const axis of axisDefinitions) {
    const arrow = new ArrowHelper(axis.direction, new Vector3(), axisLength, axis.color, axisHeadLength, axisHeadWidth);
    if (!Array.isArray(arrow.line.material)) arrow.line.material.depthTest = false;
    if (!Array.isArray(arrow.cone.material)) arrow.cone.material.depthTest = false;
    arrow.line.renderOrder = 5;
    arrow.cone.renderOrder = 5;
    axisGizmo.add(arrow);
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 64;
    labelCanvas.height = 64;
    const context = labelCanvas.getContext('2d');
    if (context) {
      context.fillStyle = `#${axis.color.toString(16).padStart(6, '0')}`;
      context.font = '600 42px ui-sans-serif, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(axis.label, 32, 34);
    }
    const label = new Sprite(new SpriteMaterial({ map: new CanvasTexture(labelCanvas), depthTest: false, transparent: true }));
    label.position.copy(axis.direction).multiplyScalar(axisLength + 13);
    label.scale.set(23, 23, 1);
    label.renderOrder = 6;
    axisGizmo.add(label);
  }
  axisGizmo.visible = true;
  fitGroup.add(axisGizmo);
  hero.renderOrder = 1;
  hero.quaternion.copy(canonicalView);
  scene.add(fitGroup);
  const objects = new Group();
  const pieces = floatInk.map((color, i) => {
    const material = new MeshBasicMaterial({ color, transparent: true, depthTest: false });
    const cube = new Mesh(geometry, material);
    objects.add(cube);
    return cube;
  });
  scene.add(objects);

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, previous = 0, time = 0;
  let active = true;
  let layoutWidth = 0, layoutHeight = 0, scale = 0;
  const transitionAxis = new Vector3(0, 1, 0);
  const idleAxis = new Vector3();
  const spin = new Quaternion();
  let rotation = 0, startRotation = 0, transitionAngle = Math.PI * 2;
  let entrySpeed = IDLE_SPEED, exitSpeed = IDLE_SPEED;
  let lastPhase: Visual['phase'] | null = null;
  const lane = [-.38, -.17, .04, .28, .38, -.29];
  const height = [-6, 25, -24, 24, -23, -35];
  const sizes = [17, 15, 26, 18, 13, 11];
  const review = import.meta.env.DEV && new URLSearchParams(location.search).has('cubeReview')
    ? createCubeReview(root) : null;

  function draw(now: number) {
    raf = 0;
    if (!active || document.hidden) return;
    const state = visual();
    const dt = previous ? Math.min(40, now - previous) / 1000 : 0;
    previous = now;
    time += media.matches ? 0 : dt;
    idleAxis.set(-rotationAxis.current.y, rotationAxis.current.z, -rotationAxis.current.x);
    const rotating = idleAxis.lengthSq() > .0001 && !media.matches;
    if (rotating) idleAxis.normalize();
    if (state.phase === 'aligning' && lastPhase !== 'aligning') {
      transitionAxis.copy(idleAxis);
      if (state.handoff === 'open') {
        startRotation = rotation;
        const period = rotating ? matchingAngle(transitionAxis) : 2 * Math.PI;
        // Take a full forceful turn, then the next exact matching pose ahead.
        const target = (Math.floor(rotation / period) + 1) * period + 2 * Math.PI;
        transitionAngle = rotating ? target - rotation : 0;
        entrySpeed = rotating ? IDLE_SPEED : 0;
        exitSpeed = rotating ? 2 * Math.PI * state.handoffSpeed : 0;
      } else {
        // At contact the SVG is precisely the canonical hexagon. Start from
        // that projection, taking its circulating line's velocity into 3D.
        startRotation = 0;
        entrySpeed = rotating ? 2 * Math.PI * state.handoffSpeed : 0;
        exitSpeed = rotating ? IDLE_SPEED : 0;
      }
    }
    if (state.phase === 'aligning') {
      const progress = clamp(state.alignment);
      const seconds = CUBE_HANDOFF_DURATION / 1000;
      if (state.handoff === 'open') {
        const remaining = transitionAngle - entrySpeed * seconds;
        const power = remaining > 0 ? Math.max(1.01, (exitSpeed - entrySpeed) * seconds / remaining) : 1;
        rotation = startRotation + entrySpeed * seconds * progress + remaining * progress ** power;
      } else {
        rotation = startRotation + seconds * (exitSpeed * progress
          + (entrySpeed - exitSpeed) * (1 - (1 - progress) ** 4) / 4);
      }
      spin.setFromAxisAngle(transitionAxis, rotating ? rotation : 0);
      hero.quaternion.copy(canonicalView).multiply(spin);
    } else if (state.phase === 'rest') {
      // Keep the outgoing angle when returning to idle, including on resize.
      if (lastPhase === 'aligning') {
        rotation = startRotation + CUBE_HANDOFF_DURATION / 1000 * (exitSpeed + (entrySpeed - exitSpeed) / 4);
      }
      if (rotating) rotation += dt * IDLE_SPEED;
      if (!rotating) rotation = 0;
      spin.setFromAxisAngle(idleAxis, rotation);
      hero.quaternion.copy(canonicalView).multiply(spin);
    } else hero.quaternion.copy(canonicalView);
    lastPhase = state.phase;
    axisGizmo.quaternion.copy(hero.quaternion);
    axisGizmo.visible = rotationAxis.current.visible ?? false;
    hero.visible = state.cube > .5;
    vectorOverlay.style.opacity = state.cube > .5 ? '1' : '0';
    vectorOverlay.setAttribute('viewBox', `0 0 ${state.width} ${state.height}`);
    vectorPath.setAttribute('stroke-width', String(3.35 * state.scale));
    if (debug) {
      const reference = root.closest('.canvas')?.querySelector<SVGPathElement>('.outline defs path')?.getAttribute('d') ?? '';
      const cx = state.width / 2, cy = state.height / 2;
      debugGroup.setAttribute('transform', `translate(${cx} ${cy}) scale(${state.scale})`);
      debugCubeGroup.removeAttribute('transform');
      debugCubeGroup.setAttribute('stroke-width', String(3.35 * state.scale));
      debugPathA.setAttribute('d', reference);
      debugPathB.setAttribute('d', reference);
    }
    objects.visible = state.reveal > .01;
    const hull = projectedHull(hero.quaternion);
    for (const point of hull) {
      point.x = state.width / 2 + point.x * state.scale;
      point.y = state.height / 2 - point.y * state.scale;
    }
    vectorPath.setAttribute('d', hull.length ? `M${hull.map(point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join('L')}Z` : '');
    if (debug) debugCubePath.setAttribute('d', vectorPath.getAttribute('d') ?? '');
    const span = state.content;
    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i];
      const t = time * (.78 + .07 * i) + i * 1.81;
      const progress = ease((state.reveal - i * .025) / .8);
      const size = Math.min(sizes[i], span * .10);
      piece.scale.setScalar(size / (state.scale * edge));
      const x = span * lane[i] + Math.sin(t * .83) * Math.min(5, span * .015) + Math.sin(t * 1.7) * 2;
      piece.position.set(x * progress / state.scale,
        (height[i] + Math.sin(t) * 7 + Math.cos(t * 2.1) * 3) * progress / state.scale, Math.sin(t * .81) * 17);
      piece.rotation.set(t * .64, t * .81, t * .42);
      piece.material.opacity = progress;
    }
    if (layoutWidth !== state.width || layoutHeight !== state.height || scale !== state.scale) {
      layoutWidth = state.width; layoutHeight = state.height; scale = state.scale;
      renderer.setSize(layoutWidth, layoutHeight, false);
      camera.left = -layoutWidth / (2 * scale); camera.right = -camera.left;
      camera.top = layoutHeight / (2 * scale); camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    review?.capture(state, rotation, renderer.domElement, vectorPath);
    raf = requestAnimationFrame(draw);
  }
  // Both layers must paint in the player's frame. Independent RAF loops can
  // otherwise leave a one-frame blank or double outline at the SVG/3D swap.
  const onFrame = () => { cancelAnimationFrame(raf); draw(performance.now()); };
  root.parentElement?.addEventListener('little-ice-frame', onFrame);
  const wake = () => {
    cancelAnimationFrame(raf); raf = 0; previous = 0;
    if (active && !document.hidden) raf = requestAnimationFrame(draw);
  };
  const observer = new IntersectionObserver(([entry]) => { active = entry.isIntersecting; wake(); });
  observer.observe(root);
  document.addEventListener('visibilitychange', wake);
  wake();
  return () => {
    active = false; cancelAnimationFrame(raf); observer.disconnect();
    document.removeEventListener('visibilitychange', wake);
    root.parentElement?.removeEventListener('little-ice-frame', onFrame);
    review?.destroy();
    geometry.dispose(); shell.dispose();
    vectorOverlay.remove();
    pieces.forEach(piece => piece.material.dispose());
    renderer.dispose(); renderer.domElement.remove();
  };
}
