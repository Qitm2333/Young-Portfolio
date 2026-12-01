import {
  ArrowHelper, BackSide, CanvasTexture, Group, Mesh, MeshBasicMaterial,
  OrthographicCamera, Quaternion, Scene, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Visual } from './player';

const canonicalView = new Quaternion().setFromUnitVectors(
  new Vector3(1, 1, 1).normalize(), new Vector3(0, 0, 1),
);
// Roll the body diagonal so the six projected vertices sit on the hexagon axes.
canonicalView.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 12));
const idleView = canonicalView.clone().multiply(
  new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 4),
);
const floatInk = [0x729c94, 0x8ca9bd, 0x566e69, 0xcda383, 0x9fbbb2, 0x6d8da2];
const ease = (t: number) => { const p = Math.max(0, Math.min(1, t)); return 1 - (1 - p) ** 3; };
export type RotationAxis = { x: number; y: number; z: number };

function deformMaterial(material: MeshPhysicalMaterial | MeshBasicMaterial, stretch: { value: number }, openness: { value: number }, outline = false) {
  material.onBeforeCompile = shader => {
    shader.uniforms.shellStretch = stretch;
    shader.uniforms.shellOpenness = openness;
    shader.vertexShader = `uniform float shellStretch; uniform float shellOpenness;${outline ? ' uniform vec2 shellViewport; uniform float shellOutline;' : ''}\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
        float shoulderRadius = mix(8.0, 18.0, clamp(shellOpenness, 0.0, 1.0));
        float projectedWidth = 69.282032 - 0.41421356 * shoulderRadius;
        mvPosition.x *= 1.035 * 69.0 / projectedWidth;
        mvPosition.y *= 1.035 * 1.15541625;
        float screenX = mvPosition.x;
        float influence = 1.0 - pow(1.0 - min(abs(screenX) / 69.0, 1.0), 3.0);
        mvPosition.x += sign(screenX) * shellStretch * influence;
        gl_Position = projectionMatrix * mvPosition;${outline ? `
        vec2 projectedNormal = normalize((normalMatrix * normal).xy + vec2(0.00001));
        gl_Position.xy += projectedNormal * (shellOutline * 2.0 / shellViewport) * gl_Position.w;` : ''}`);
  };
}

export function mountCubes(root: HTMLElement, visual: () => Visual, rotationAxis: { current: RotationAxis }) {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); }
  catch { return null; }
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.domElement.setAttribute('data-cube-canvas', '');
  root.append(renderer.domElement);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 2000);
  camera.position.z = 460;
  // Viewed along a body diagonal, an orthographic cube projects to a regular
  // hexagon. This edge length gives it the same 80-unit radius as the SVG.
  const edge = 80 * Math.sqrt(3 / 2);
  // The fill and the contour are two passes of this exact same rounded cube.
  const cornerRadius = 17;
  const geometry = new RoundedBoxGeometry(edge, edge, edge, 12, cornerRadius);
  // White inner pass masks the filled silhouette, leaving only the extracted
  // geometric stroke visible against the white study canvas.
  const shell = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const stretch = { value: 0 };
  const openness = { value: 0 };
  deformMaterial(shell, stretch, openness);
  const ink = new MeshBasicMaterial({ color: 0x294338, side: BackSide });
  const viewport = { value: new Vector2(1, 1) };
  const outlineWidth = { value: 1.7 };
  ink.onBeforeCompile = shader => {
    shader.uniforms.shellStretch = stretch;
    shader.uniforms.shellOpenness = openness;
    shader.uniforms.shellViewport = viewport;
    shader.uniforms.shellOutline = outlineWidth;
    shader.vertexShader = `uniform float shellStretch; uniform float shellOpenness; uniform vec2 shellViewport; uniform float shellOutline;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
        float shoulderRadius = mix(8.0, 18.0, clamp(shellOpenness, 0.0, 1.0));
        float projectedWidth = 69.282032 - 0.41421356 * shoulderRadius;
        mvPosition.x *= 1.035 * 69.0 / projectedWidth;
        mvPosition.y *= 1.035 * 1.15541625;
        float screenX = mvPosition.x;
        float influence = 1.0 - pow(1.0 - min(abs(screenX) / 69.0, 1.0), 3.0);
        mvPosition.x += sign(screenX) * shellStretch * influence;
        gl_Position = projectionMatrix * mvPosition;
        vec2 projectedNormal = normalize((normalMatrix * normal).xy + vec2(0.00001));
        gl_Position.xy += projectedNormal * (shellOutline * 2.0 / shellViewport) * gl_Position.w;`);
  };
  ink.customProgramCacheKey = () => 'cube-silhouette-outline-v1';
  const hero = new Mesh(geometry, shell);
  const outline = new Mesh(geometry, ink);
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
    arrow.line.material.depthTest = false;
    arrow.cone.material.depthTest = false;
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
  outline.renderOrder = 0;
  hero.renderOrder = 1;
  hero.quaternion.copy(idleView);
  outline.quaternion.copy(idleView);
  scene.add(hero);
  scene.add(outline);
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
  const alignFrom = idleView.clone();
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
    outline.quaternion.copy(hero.quaternion);
    axisGizmo.quaternion.copy(hero.quaternion);
    hero.visible = true;
    outline.visible = true;
    stretch.value = state.stretch;
    openness.value = state.openness;
    viewport.value.set(layoutWidth || state.width, layoutHeight || state.height);
    objects.visible = state.reveal > .01;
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
      viewport.value.set(layoutWidth, layoutHeight);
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
    geometry.dispose(); shell.dispose(); ink.dispose();
    pieces.forEach(piece => piece.material.dispose());
    renderer.dispose(); renderer.domElement.remove();
  };
}
