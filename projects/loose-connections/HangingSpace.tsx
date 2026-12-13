import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { glyphPaths } from './glyphs';
import { createHangingRig } from './hanging-space';
import { advanceSpan } from './spanMotion';
import { SurfaceSwipe } from './hanging/SurfaceSwipe';
import { canopyContacts } from './hanging/CanopyContacts';
import { ropeFilaments } from './hanging/RopeFilaments';
import type { PhysicsSettings } from './hanging/physics';
import { FORMATS, compositionScale, hangingBaseY, hangingX, geometryPaint, type Format, type Motion, type Palette, type Piece, type Strand } from './score';

export type HangingOverlay = {
  railBetweenPins?: boolean;
  railY?: number;
  cardScale: (strand: number, joint: number, spacing: number) => number;
  draw: (rig: ReturnType<typeof createHangingRig>, camera: THREE.PerspectiveCamera, time: number, spacing: number) => void;
};

type Props = {
  overlay?: HangingOverlay;
  format: Format; strands: Strand[]; palette: Palette; rise: number; wind: number;
  motion: Motion; speed: number; paused: boolean; zh: boolean; physics: PhysicsSettings;
  onReady: (ready: boolean) => void; onRemix: (strand: number) => void;
  gather?: { spacing: number; speed: number; drag: number; action: string; toggle: () => void };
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
    let spacing = props.gather?.spacing ?? 1, velocity = 0;
    const linePoint = (u: number) => {
      const z = Math.sin(u * Math.PI) * 14;
      const railY = props.overlay?.railY;
      const y = railY === undefined ? height / 2 - hangingBaseY(u * width, width, height, currentRise)
        : height * (.5 - railY) * (1 - (z + 1.5) / camera.position.z);
      return new THREE.Vector3(u * width - width / 2, y, z);
    };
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
    // Give each sheet a stable print order when the pendants share a pin.
    function layer(mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>, order: number) {
      if (!props.gather) return;
      mesh.renderOrder = order;
      mesh.material.depthTest = false;
      mesh.material.depthWrite = false;
    }
    const anchors = props.strands.map((strand, i) => {
      const material = new THREE.MeshBasicMaterial({ color: props.palette.colors[[1, 3, 0, 1, 3][i % 5]], side: THREE.DoubleSide, toneMapped: false });
      materials.push(material);
      const anchor = new THREE.Mesh(anchorGeometry, material);
      const u = hangingX(width, i, props.strands.length) / width;
      anchor.position.copy(linePoint(u)); anchor.position.z += 1.5;
      anchor.scale.setScalar(9.5 * compositionScale(props.format, strand));
      layer(anchor, 1000 + i);
      scene.add(anchor);
      return anchor;
    });
    function sizeRail() {
      const follow = config.current.overlay?.railBetweenPins;
      const span = follow ? anchors[anchors.length - 1].position.x - anchors[0].position.x : width;
      threadMesh.visible = span > 0;
      threadMesh.scale.x = span / width;
    }
    const textures = new Map<string, Promise<Pigment>>();
    const rig = createHangingRig(props.format, props.strands, props.rise, () => config.current.physics);
    const { cards, roots, faces, tassels } = rig;
    const contacts = props.gather ? canopyContacts(rig) : undefined;
    roots.forEach(root => scene.add(root));
    function placePins() {
      roots.forEach((root, i) => {
        const x = (hangingX(width, i, roots.length) - width / 2) * spacing;
        root.position.copy(linePoint(.5 + x / width));
        anchors[i].position.copy(root.position); anchors[i].position.z += 1.5;
      });
    }
    if (props.gather) placePins();
    sizeRail();
    const filamentGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
    const filamentMaterial = new THREE.MeshBasicMaterial({ color: props.palette.ink, toneMapped: false });
    materials.push(filamentMaterial);
    const heads = props.strands.map((strand, i) => {
      const scale = compositionScale(props.format, strand);
      const update = ropeFilaments(rig, i, filamentGeometry, filamentMaterial, scale);
      const material = new THREE.MeshBasicMaterial({ color: props.palette.colors[i % 4], side: THREE.DoubleSide, toneMapped: false });
      materials.push(material);
      const dot = new THREE.Mesh(anchorGeometry, material);
      dot.scale.setScalar(5.5 * scale);
      layer(dot, 1+i);
      tassels[i].tip.add(dot);
      return update;
    });
    const hits: THREE.Mesh[] = [];
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let frame = 0, last = 0, visible = true, disposed = false, ready = false;
    let press: SurfaceSwipe | undefined;
    let pointerId: number | undefined;

    const resize = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
      if (ready) renderer.render(scene, camera);
    });
    resize.observe(element);

    function tick(stamp: number) {
      const elapsedFrame = last ? Math.max(0, (stamp - last) / 1000) : 0;
      const dt = Math.min(elapsedFrame, .035);
      last = stamp;
      const current = config.current;
      if (currentRise !== current.rise) {
        currentRise = current.rise;
        threadMesh.geometry.dispose();
        threadMesh.geometry = makeThread();
        rig.place(currentRise);
        placePins();
      }
      const gather = current.gather;
      const step = current.paused ? 0 : dt * current.speed;
      const count = contacts ? Math.max(1, Math.ceil(step*90)) : 1;
      const h = step/count;
      // Match the Wave clock through dropped frames without a large physics step.
      const spanDt = elapsedFrame / count;
      for (let n=0; n<count; n++) {
        if (gather && (spacing !== gather.spacing || velocity !== 0)) {
          // Move only the pins. Keep the cord level and let the paper lag behind.
          const next = advanceSpan(spacing, velocity, gather.spacing === 1, spanDt * gather.speed, gather.spacing);
          spacing = current.paused ? gather.spacing : next.span;
          velocity = current.paused ? 0 : next.velocity;
          placePins();
          if (current.paused) {
            rig.reset();
            rig.step(elapsed.current,0,current.wind,current.motion);
          }
        }
        if (h > 0) {
          elapsed.current += h;
          contacts?.(h, gather?.drag ?? 0);
          rig.step(elapsed.current, h, current.wind, current.motion);
        }
      }
      heads.forEach(update => update());
      if (current.overlay) {
        sizeRail();
        const overlay = current.overlay;
        for (const mesh of hits) {
          const card = cards[mesh.userData.index];
          const size = card.scale * overlay.cardScale(card.strandIndex, card.joint, spacing);
          mesh.scale.set(size, -size, size);
          mesh.visible = size > 0;
        }
        overlay.draw(rig, camera, elapsed.current, spacing);
      }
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

    function pick(x: number, y: number) {
      const rect = element.getBoundingClientRect();
      pointer.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
      scene.updateMatrixWorld(true);
      ray.setFromCamera(pointer, camera);
      return ray.intersectObjects(hits)[0];
    }
    const hitIndex = (x: number, y: number) => pick(x, y)?.object.userData.index as number | undefined;
    function down(event: PointerEvent) {
      if (press || event.button !== 0) return;
      press = new SurfaceSwipe(event.clientX, event.clientY, hitIndex); pointerId = event.pointerId;
      element.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent) {
      element.style.cursor = pick(event.clientX, event.clientY) ? 'grab' : config.current.gather ? 'pointer' : 'default';
      if (!press || event.pointerId !== pointerId) return;
      press.move(event.clientX, event.clientY, hitIndex, (index, dx, dy) => {
        if (!config.current.paused) rig.pluckFromView(index, dx, dy, camera);
      });
    }
    function up(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      if (press && !press.moved) {
        if (config.current.gather) config.current.gather.toggle();
        else if (press.index !== undefined) config.current.onRemix(cards[press.index].strandIndex);
      }
      press = undefined; pointerId = undefined;
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    }
    function cancel() { press = undefined; pointerId = undefined; }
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
        layer(mesh, 1 + props.strands.length + i);
        mesh.userData = { index: i };
        faces[i].add(mesh);
        hits.push(mesh);
      }
    })).then(() => {
      if (disposed) return;
      rig.step(0, 0, props.wind, props.motion);
      heads.forEach(update => update());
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
      if (props.gather) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); props.gather.toggle(); }
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setSelected(value => (value + (event.key === 'ArrowRight' ? 1 : props.strands.length - 1)) % props.strands.length);
      }
      if (event.key === 'Enter') { event.preventDefault(); props.onRemix(selected); }
      if (event.key === ' ') { event.preventDefault(); event.stopPropagation(); props.onRemix(selected); }
    }}
    aria-label={props.gather?.action ?? (props.zh ? `第 ${selected + 1} 串挂饰，左右键选择，回车或空格重新组合` : `Strand ${selected + 1}: use arrow keys to select, Enter or Space to remix`)} />;
}
