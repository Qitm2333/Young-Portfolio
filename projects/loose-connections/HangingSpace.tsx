import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { glyphPaths } from './glyphs';
import { createHangingRig } from './hanging-space';
import type { PhysicsSettings } from './hanging/physics';
import { FORMATS, compositionScale, hangingBaseY, hangingX, geometryPaint, type Format, type Motion, type Palette, type Piece, type Strand } from './score';

type Props = {
  format: Format; strands: Strand[]; palette: Palette; rise: number; wind: number;
  motion: Motion; speed: number; paused: boolean; zh: boolean; physics: PhysicsSettings;
  onReady: (ready: boolean) => void; onRemix: (strand: number) => void;
};
type Pigment = { texture: THREE.CanvasTexture };

/** Opaque pigment lives inside actual contour meshes, avoiding transparent texture fringes. */
export async function pigment(piece: Piece, palette: Palette): Promise<Pigment> {
  const fill = geometryPaint(palette, palette.colors[piece.color]);
  const gradient = document.getElementById(`lc-${palette.id}-${piece.color}`)?.outerHTML ?? '';
  const grain = palette.id === 'bloom' ? document.getElementById('lc-pastel-pigment')?.outerHTML ?? '' : '';
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="576" height="552" viewBox="-48 -6 96 92"><defs>${gradient}${grain}</defs><rect x="-48" y="-6" width="96" height="92" fill="${palette.paper}"/><rect x="-48" y="-6" width="96" height="92" fill="${fill}"${grain ? ' filter="url(#lc-pastel-pigment)"' : ''}/></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 576; canvas.height = 552;
  const context = canvas.getContext('2d')!;
  context.drawImage(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { texture };
}

export function contours(piece: Piece) {
  const paths = glyphPaths(piece).map(path => `<path fill="#fff" d="${path.d}"${path.transform ? ` transform="${path.transform}"` : ''}/>`).join('');
  return new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${paths}</svg>`).paths.flatMap(path =>
    SVGLoader.createShapes(path).map(shape => {
      const geometry = new THREE.ShapeGeometry(shape, 48);
      const positions = geometry.getAttribute('position');
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < positions.count; i++) uv.setXY(i, (positions.getX(i) + 48) / 96, 1 - (positions.getY(i) + 6) / 92);
      return geometry;
    }));
}

export function HangingSpace(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const config = useRef(props);
  config.current = props;
  const elapsed = useRef(0);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const element = canvas.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, alpha: true, antialias: true, preserveDrawingBuffer: true });
    } catch {
      props.onReady(false);
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(2);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    const { width, height } = FORMATS[props.format];
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, width / height, 1, 10000);
    camera.position.z = height / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
    const geometries = new Map<string, THREE.ShapeGeometry[]>();
    const materials: THREE.MeshBasicMaterial[] = [];
    let currentRise = props.rise;
    const linePoint = (u: number) => new THREE.Vector3(u * width - width / 2, height / 2 - hangingBaseY(u * width, width, height, currentRise), Math.sin(u * Math.PI) * 14);
    const stops = [new THREE.Color(props.palette.colors[3]), new THREE.Color(props.palette.colors[1]), new THREE.Color(props.palette.colors[1]), new THREE.Color(props.palette.colors[0])];
    function makeThread() {
      const thread = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => linePoint(i / 32)));
      const geometry = new THREE.TubeGeometry(thread, 160, 1.2, 8, false);
      const colors = new Float32Array(geometry.getAttribute('position').count * 3);
      const color = new THREE.Color();
      for (let i = 0; i < colors.length / 3; i++) {
        const u = Math.floor(i / 9) / 160;
        const segment = u < .35 ? 0 : u < .67 ? 1 : 2;
        const start = [0, .35, .67][segment], end = [.35, .67, 1][segment];
        color.copy(stops[segment]).lerp(stops[segment + 1], (u - start) / (end - start));
        color.toArray(colors, i * 3);
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geometry;
    }
    const threadMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    materials.push(threadMaterial);
    const threadMesh = new THREE.Mesh(makeThread(), threadMaterial);
    scene.add(threadMesh);
    const anchorGeometry = new THREE.CircleGeometry(1, 40);
    const anchors = props.strands.map((strand, i) => {
      const material = new THREE.MeshBasicMaterial({ color: props.palette.colors[[1, 3, 0, 1, 3][i % 5]], side: THREE.DoubleSide, toneMapped: false });
      materials.push(material);
      const anchor = new THREE.Mesh(anchorGeometry, material);
      const u = hangingX(width, i, props.strands.length) / width;
      anchor.position.copy(linePoint(u)); anchor.position.z += 1.5;
      anchor.scale.setScalar(9.5 * compositionScale(props.format, strand));
      scene.add(anchor);
      return anchor;
    });
    const textures = new Map<string, Promise<Pigment>>();
    const rig = createHangingRig(props.format, props.strands, props.rise, () => config.current.physics);
    const { cards, roots, faces, tassels } = rig;
    roots.forEach(root => scene.add(root));
    const filamentGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
    const filamentMaterial = new THREE.MeshBasicMaterial({ color: props.palette.ink, toneMapped: false });
    materials.push(filamentMaterial);
    function filament(parent: THREE.Object3D, from: number, to: number, scale: number) {
      const line = new THREE.Mesh(filamentGeometry, filamentMaterial);
      line.position.y = -(from + to) / 2 * scale;
      line.scale.set(.425 * scale, (to - from) * scale, .425 * scale);
      parent.add(line);
      return line;
    }
    const heads = props.strands.map((strand, i) => {
      const scale = compositionScale(props.format, strand);
      const head = filament(roots[i], 15, 43, scale);
      tassels[i].joints.forEach((joint, j) => {
        const from = Math.max(0, 13 - j * 9), to = Math.min(9, 43 - j * 9);
        if (to > from) filament(joint, from, to, scale);
      });
      const material = new THREE.MeshBasicMaterial({ color: props.palette.colors[i % 4], side: THREE.DoubleSide, toneMapped: false });
      materials.push(material);
      const dot = new THREE.Mesh(anchorGeometry, material);
      dot.scale.setScalar(5.5 * scale);
      tassels[i].tip.add(dot);
      return head;
    });
    const hits: THREE.Mesh[] = [];
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let frame = 0, last = 0, visible = true, disposed = false, ready = false;
    let press: { index: number; x: number; y: number; startX: number; startY: number; moved: boolean } | undefined;

    const resize = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
      if (ready) renderer.render(scene, camera);
    });
    resize.observe(element);

    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .035) : 0;
      last = stamp;
      const current = config.current;
      if (currentRise !== current.rise) {
        currentRise = current.rise;
        threadMesh.geometry.dispose();
        threadMesh.geometry = makeThread();
        rig.place(currentRise);
        roots.forEach((root, i) => {
          anchors[i].position.copy(root.position); anchors[i].position.z += 1.5;
        });
      }
      if (!current.paused && dt) {
        const step = dt * current.speed;
        elapsed.current += step;
        rig.step(elapsed.current, step, current.wind, current.motion);
      }
      heads.forEach((head, strand) => {
        const scale = compositionScale(props.format, props.strands[strand]);
        const first = cards.findIndex(card => card.strandIndex === strand);
        const bottom = -rig.pivots[first].position.y - scale;
        head.position.y = -(15 * scale + bottom) / 2;
        head.scale.y = Math.max(0, bottom - 15 * scale);
      });
      renderer.render(scene, camera);
      element.dataset.motionTime = elapsed.current.toFixed(3);
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function schedule() {
      cancelAnimationFrame(frame); last = 0;
      if (ready && visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
    visibility.observe(element);
    document.addEventListener('visibilitychange', schedule);

    function pick(event: PointerEvent) {
      const rect = element.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      scene.updateMatrixWorld(true);
      ray.setFromCamera(pointer, camera);
      return ray.intersectObjects(hits)[0];
    }
    function down(event: PointerEvent) {
      const hit = pick(event);
      if (!hit) return;
      press = { index: hit.object.userData.index, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
      element.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent) {
      element.style.cursor = pick(event) ? 'grab' : 'default';
      if (!press) return;
      const dx = event.clientX - press.x, dy = event.clientY - press.y;
      if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) > 4) press.moved = true;
      if (!config.current.paused) {
        rig.pluckFromView(press.index, dx, dy, camera);
      }
      press.x = event.clientX; press.y = event.clientY;
    }
    function up(event: PointerEvent) {
      if (press && !press.moved) config.current.onRemix(cards[press.index].strandIndex);
      press = undefined;
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    }
    function cancel() { press = undefined; }
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', cancel);
    element.addEventListener('lostpointercapture', cancel);

    void Promise.all(cards.map(async (card, i) => {
      const key = `${card.piece.shape}-${card.piece.flip}`;
      if (!geometries.has(key)) geometries.set(key, contours(card.piece));
      const shaded = props.palette.id === 'bloom' || props.palette.id === 'porcelain';
      const colorKey = String(card.piece.color);
      if (shaded && !textures.has(colorKey)) textures.set(colorKey, pigment(card.piece, props.palette));
      const ink = shaded ? await textures.get(colorKey)! : undefined;
      if (disposed) return;
      const material = new THREE.MeshBasicMaterial({ map: ink?.texture ?? null, color: ink ? '#ffffff' : props.palette.colors[card.piece.color], side: THREE.DoubleSide, toneMapped: false });
      materials.push(material);
      for (const geometry of geometries.get(key)!) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.scale.set(card.scale, -card.scale, card.scale);
        mesh.userData = { index: i };
        faces[i].add(mesh);
        hits.push(mesh);
      }
    })).then(() => {
      if (disposed) return;
      ready = true;
      renderer.render(scene, camera);
      element.dataset.ready = 'true';
      props.onReady(true);
      schedule();
    }).catch(error => { if (!disposed) { console.error('Hanging artwork could not initialize', error); props.onReady(false); } });

    return () => {
      disposed = true;
      element.dataset.ready = 'false';
      props.onReady(false);
      cancelAnimationFrame(frame);
      resize.disconnect(); visibility.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', cancel);
      element.removeEventListener('lostpointercapture', cancel);
      geometries.forEach(items => items.forEach(geometry => geometry.dispose()));
      threadMesh.geometry.dispose(); anchorGeometry.dispose(); filamentGeometry.dispose();
      materials.forEach(material => material.dispose());
      textures.forEach(value => { void value.then(ink => ink.texture.dispose()).catch(() => {}); });
      renderer.dispose();
    };
  }, [props.format, props.strands, props.palette]);

  return <canvas ref={canvas} className="lc-hanging-space" data-spatial="true" role="button" tabIndex={0}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setSelected(value => (value + (event.key === 'ArrowRight' ? 1 : props.strands.length - 1)) % props.strands.length);
      }
      if (event.key === 'Enter') { event.preventDefault(); props.onRemix(selected); }
      if (event.key === ' ') { event.preventDefault(); event.stopPropagation(); props.onRemix(selected); }
    }}
    aria-label={props.zh ? `第 ${selected + 1} 串挂饰，左右键选择，回车或空格重新组合` : `Strand ${selected + 1}: use arrow keys to select, Enter or Space to remix`} />;
}
