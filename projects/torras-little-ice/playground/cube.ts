import {
  DirectionalLight, Group, HemisphereLight, Mesh, MeshPhysicalMaterial,
  OrthographicCamera, Quaternion, Scene, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Visual } from './player';

const canonicalView = new Quaternion().setFromUnitVectors(
  new Vector3(1, 1, 1).normalize(), new Vector3(0, 0, 1),
);
// Roll the cube so its six projected vertices land on the contour's six corners.
canonicalView.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 12));
const floatInk = [0x729c94, 0x8ca9bd, 0x566e69, 0xcda383, 0x9fbbb2, 0x6d8da2];
const ease = (t: number) => { const p = Math.max(0, Math.min(1, t)); return 1 - (1 - p) ** 3; };

export function mountCubes(root: HTMLElement, visual: () => Visual) {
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
  scene.add(new HemisphereLight(0xf7fffb, 0x9aa9a2, 1.15));
  const light = new DirectionalLight(0xffffff, 1.3);
  light.position.set(-4, 6, 8); scene.add(light);

  // Viewed along a body diagonal, an orthographic cube projects to a regular
  // hexagon. This edge length gives it the same 80-unit radius as the SVG.
  const edge = 80 * Math.sqrt(3 / 2);
  // Keep the cube in its canonical view. The SVG remains visible on top so the
  // solid silhouette can be checked against the contour at every point.
  const cornerRadius = 17;
  const geometry = new RoundedBoxGeometry(edge, edge, edge, 12, cornerRadius);
  const shell = new MeshPhysicalMaterial({
    color: 0x71968a, roughness: .92, metalness: 0, clearcoat: 0,
    transparent: true, depthWrite: false,
  });
  const stretch = { value: 0 };
  const openness = { value: 0 };
  shell.onBeforeCompile = shader => {
    // Correct the measured projected bounds, then use the SVG's same horizontal
    // field to turn the closed cube into its long open form.
    shader.uniforms.shellStretch = stretch;
    shader.uniforms.shellOpenness = openness;
    shader.vertexShader = `uniform float shellStretch; uniform float shellOpenness;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
        float shoulderRadius = mix(8.0, 18.0, clamp(shellOpenness, 0.0, 1.0));
        float projectedWidth = 69.282032 - 0.41421356 * shoulderRadius;
        mvPosition.x *= 1.035 * 69.0 / projectedWidth;
        mvPosition.y *= 1.035 * 1.15541625;
        float screenX = mvPosition.x;
        float influence = 1.0 - pow(1.0 - min(abs(screenX) / 69.0, 1.0), 3.0);
        mvPosition.x += sign(screenX) * shellStretch * influence;
        gl_Position = projectionMatrix * mvPosition;`);
  };
  const hero = new Mesh(geometry, shell);
  hero.quaternion.copy(canonicalView);
  scene.add(hero);
  const objects = new Group();
  const pieces = floatInk.map((color, i) => {
    const material = new MeshPhysicalMaterial({ color, roughness: .5, clearcoat: .12, transparent: true });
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
    hero.quaternion.copy(target);
    hero.visible = true;
    stretch.value = state.stretch;
    openness.value = state.openness;
    shell.opacity = 1;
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
    pieces.forEach(piece => piece.material.dispose());
    renderer.dispose(); renderer.domElement.remove();
  };
}
