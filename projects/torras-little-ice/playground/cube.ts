import {
  DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, MeshPhysicalMaterial,
  OrthographicCamera, Quaternion, Scene, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Visual } from './player';

const origin = new Vector3();
const angleAxis = new Vector3(.5, 1, .16).normalize();
const tiltAxis = new Vector3(1, 0, 0);
const floatInk = [0x729c94, 0x8ca9bd, 0x566e69, 0xcda383, 0x9fbbb2, 0x6d8da2];
const vertices = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => new Vector3(x, y, z))));
const alignments = vertices.flatMap(vertex => {
  const normal = vertex.clone().normalize();
  return vertices.filter(corner => Math.abs(corner.dot(vertex)) === 1).map(corner => {
    const up = corner.clone().addScaledVector(normal, -corner.dot(normal)).normalize();
    return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(normal, origin, up).transpose());
  });
});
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
  scene.add(new HemisphereLight(0xf7fffb, 0x73827e, 1.35));
  const light = new DirectionalLight(0xffffff, 1.85);
  light.position.set(-4, 6, 8); scene.add(light);
  const rim = new DirectionalLight(0xe7f5ff, .85);
  rim.position.set(4, 2, -6); scene.add(rim);

  // Its orthographic circumradius is edge * sqrt(2/3), the same 80 units as the SVG.
  const edge = 80 * Math.sqrt(3 / 2);
  const geometry = new RoundedBoxGeometry(edge, edge, edge, 4, 5.8);
  const shell = new MeshPhysicalMaterial({ color: 0x79a29a, roughness: .40, metalness: .05, clearcoat: .22, clearcoatRoughness: .55, transparent: true });
  const stretch = { value: 0 };
  const split = { value: 0 };
  shell.onBeforeCompile = shader => {
    // Deform the aligned solid in screen space with the same horizontal field as the SVG.
    shader.uniforms.shellStretch = stretch;
    shader.uniforms.shellSplit = split;
    shader.vertexShader = `uniform float shellStretch; varying float shellX;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
        shellX = mvPosition.x;
        float influence = 1.0 - pow(1.0 - min(abs(shellX) / 69.0, 1.0), 3.0);
        mvPosition.x += sign(mvPosition.x) * shellStretch * influence;
        gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = `uniform float shellSplit; varying float shellX;\n${shader.fragmentShader}`
      .replace('#include <alphatest_fragment>', `if (shellSplit > 0.0) {
          float opening = mix(-3.0, 75.0, shellSplit);
          float surfaceX = abs(shellX);
          if (surfaceX < opening - 1.5) discard;
          diffuseColor.a *= smoothstep(opening - 1.5, opening + 1.5, surfaceX);
        }
        #include <alphatest_fragment>`);
  };
  const hero = new Mesh(geometry, shell);
  hero.quaternion.copy(alignments[0]);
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
  let active = true, lastPhase: Visual['phase'] | null = null;
  let layoutWidth = 0, layoutHeight = 0, scale = 0;
  let from = hero.quaternion.clone(), target = from.clone();
  const spin = new Quaternion();
  const tilt = new Quaternion();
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
    if (lastPhase !== state.phase) {
      if (state.phase === 'aligning') {
        from = hero.quaternion.clone();
        target = alignments.reduce((best, q) => Math.abs(q.dot(from)) > Math.abs(best.dot(from)) ? q : best, alignments[0]);
      }
      lastPhase = state.phase;
    }
    if (state.phase === 'rest' && !media.matches) {
      spin.setFromAxisAngle(angleAxis, dt * .73);
      tilt.setFromAxisAngle(tiltAxis, dt * Math.cos(time * .8) * .19);
      hero.quaternion.premultiply(spin).multiply(tilt).normalize();
    } else if (state.phase === 'aligning') {
      hero.quaternion.slerpQuaternions(from, target, state.alignment);
    } else {
      hero.quaternion.copy(target);
    }
    hero.visible = state.cube > .005;
    stretch.value = state.stretch;
    split.value = state.split;
    shell.opacity = state.cube;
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
