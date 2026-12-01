import {
  ArrowHelper, CanvasTexture, Group, Mesh, MeshBasicMaterial,
  OrthographicCamera, Quaternion, Scene, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';
import type { Visual } from './player';

const canonicalView = new Quaternion().setFromUnitVectors(
  new Vector3(1, 1, 1).normalize(), new Vector3(0, 0, 1),
);
// Roll the body diagonal so the six projected vertices sit on the hexagon axes.
canonicalView.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 12));
const floatInk = [0x729c94, 0x8ca9bd, 0x566e69, 0xcda383, 0x9fbbb2, 0x6d8da2];
const ease = (t: number) => { const p = Math.max(0, Math.min(1, t)); return 1 - (1 - p) ** 3; };
export type RotationAxis = { x: number; y: number; z: number; visible?: boolean };

function deformMaterial(material: MeshBasicMaterial, stretch: { value: number }, openness: { value: number }, fit: { x: number; y: number }) {
  material.onBeforeCompile = shader => {
    shader.uniforms.shellStretch = stretch;
    shader.uniforms.shellOpenness = openness;
    shader.vertexShader = `uniform float shellStretch; uniform float shellOpenness;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
        float shoulderRadius = mix(8.0, 18.0, clamp(shellOpenness, 0.0, 1.0));
        float projectedWidth = 69.282032 - 0.41421356 * shoulderRadius;
        float restWidth = 69.282032 - 0.41421356 * 8.0;
        mvPosition.x *= ${fit.x.toPrecision(10)} * restWidth / projectedWidth;
        mvPosition.y *= ${fit.y.toPrecision(10)};
        float screenX = mvPosition.x;
        float influence = 1.0 - pow(1.0 - min(abs(screenX) / 69.0, 1.0), 3.0);
        mvPosition.x += sign(screenX) * shellStretch * influence;
        gl_Position = projectionMatrix * mvPosition;`);
  };
}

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
  const hullInput: ScreenPoint[] = [...distinct.values()].map(() => ({ x: 0, y: 0 }));
  const localVertices = [...distinct.values()];
  // A white fill keeps the cube's interior clean; its outline is drawn by the
  // SVG path projected from this same mesh below.
  const shell = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const stretch = { value: 0 };
  const openness = { value: 0 };
  deformMaterial(shell, stretch, openness, fit);
  const hero = new Mesh(geometry, shell);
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
  scene.add(axisGizmo);
  hero.renderOrder = 1;
  hero.quaternion.copy(canonicalView);
  scene.add(hero);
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
  const target = canonicalView.clone();
  const alignFrom = canonicalView.clone();
  const axis = new Vector3(0, 1, 0);
  const spin = new Quaternion();
  let lastPhase: Visual['phase'] | null = null;
  const lane = [-.38, -.17, .04, .28, .38, -.29];
  const height = [-6, 25, -24, 24, -23, -35];
  const sizes = [17, 15, 26, 18, 13, 11];

  function draw(now: number) {
    raf = 0;
    if (!active || document.hidden) return;
    const state = visual();
    const dt = previous ? Math.min(40, now - previous) / 1000 : 0;
    previous = now;
    time += media.matches ? 0 : dt;
    if (state.phase === 'aligning' && lastPhase !== 'aligning') alignFrom.copy(hero.quaternion);
    if (state.phase === 'rest') {
      // Slider values use the labeled cube basis shown by axisGizmo.
      axis.set(-rotationAxis.current.y, rotationAxis.current.z, -rotationAxis.current.x);
      if (axis.lengthSq() < .0001) hero.quaternion.copy(canonicalView);
      else {
        axis.normalize();
        spin.setFromAxisAngle(axis, time * .55);
        // Rotation is expressed in the cube's local basis, not the camera's
        // screen/world basis. The gizmo uses that same basis below.
        hero.quaternion.copy(canonicalView).multiply(spin);
      }
    } else if (state.phase === 'aligning') hero.quaternion.slerpQuaternions(alignFrom, target, state.alignment);
    else hero.quaternion.copy(target);
    lastPhase = state.phase;
    axisGizmo.quaternion.copy(hero.quaternion);
    axisGizmo.visible = rotationAxis.current.visible ?? false;
    hero.visible = true;
    stretch.value = state.stretch;
    openness.value = state.openness;
    vectorOverlay.setAttribute('viewBox', `0 0 ${state.width} ${state.height}`);
    vectorPath.setAttribute('stroke-width', String(3.35 * state.scale));
    if (debug) {
      const reference = root.closest('.canvas')?.querySelector<SVGPathElement>('.outline defs path')?.getAttribute('d') ?? '';
      const cx = state.width / 2, cy = state.height / 2;
      debugGroup.setAttribute('transform', `translate(${cx} ${cy}) scale(${state.scale * 3})`);
      debugCubeGroup.setAttribute('transform', `translate(${cx} ${cy}) scale(3) translate(${-cx} ${-cy})`);
      debugPathA.setAttribute('d', reference);
      debugPathB.setAttribute('d', reference);
      debugCubePath.setAttribute('d', vectorPath.getAttribute('d') ?? '');
    }
    objects.visible = state.reveal > .01;
    for (let i = 0; i < localVertices.length; i++) {
      const [x, y, z] = localVertices[i];
      sample.set(x, y, z).applyQuaternion(hero.quaternion);
      const opennessProgress = Math.max(0, Math.min(1, state.openness));
      sample.x *= fit.x * ((69.282032 - .41421356 * 8.0) / (69.282032 - .41421356 * (8.0 + 10.0 * opennessProgress)));
      sample.y *= fit.y;
      const screenX = sample.x;
      const influence = 1 - Math.pow(1 - Math.min(Math.abs(screenX) / 69, 1), 3);
      sample.x += Math.sign(screenX) * state.stretch * influence;
      hullInput[i].x = state.width / 2 + sample.x * state.scale;
      hullInput[i].y = state.height / 2 - sample.y * state.scale;
    }
    const hull = convexHull(hullInput);
    vectorPath.setAttribute('d', hull.length ? `M${hull.map(point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join('L')}Z` : '');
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
    raf = requestAnimationFrame(draw);
  }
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
    geometry.dispose(); shell.dispose();
    vectorOverlay.remove();
    pieces.forEach(piece => piece.material.dispose());
    renderer.dispose(); renderer.domElement.remove();
  };
}
