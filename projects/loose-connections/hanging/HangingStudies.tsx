import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { contours, pigment } from '../HangingSpace';
import { FORMATS, pieceHeight, type Format, type Motion, type Palette, type Strand } from '../score';
import { FocusLayer } from './FocusLayer';
import { FacingSpring } from './FacingSpring';
import { createVariation, BIRTHS, ease, type StudySettings, type NewVariation } from './variations';
import type { PhysicsSettings } from './physics';

type Props = {
  variation: NewVariation; format: Format; strands: Strand[]; palette: Palette;
  rise: number; wind: number; motion: Motion; speed: number; paused: boolean; zh: boolean;
  settings: StudySettings; physics: PhysicsSettings; seek: { time: number; revision: number }; onTime: (time: number) => void;
  onAnchorDrag: () => void;
  onReady: (ready: boolean) => void; onRemix: (index: number) => void;
};

export function HangingStudies(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const config = useRef(props); config.current = props;
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const element = canvas.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: element, alpha: true, antialias: true, preserveDrawingBuffer: true }); }
    catch { props.onReady(false); return; }
    renderer.setClearColor(0, 0); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
    const { width, height } = FORMATS[props.format], d = Math.min(width, height);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, width / height, 1, 12000);
    const distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
    const study = createVariation(props.variation, props.format, props.strands, props.rise, () => config.current.physics);
    function view() {
      if (props.variation === 'below') { camera.fov = 70; camera.updateProjectionMatrix(); camera.position.set(0, -d * .85, 0); camera.up.set(0, 0, -1); }
      else if (props.variation === 'oblique') camera.position.set(0, -d * .9, distance * .85);
      else {
        const angle = (props.variation === 'depth' ? config.current.settings.angle : 0) * Math.PI / 180;
        camera.position.set(0, distance * Math.sin(angle), distance * Math.cos(angle));
      }
      camera.lookAt(study.lookAt); camera.updateMatrixWorld(true);
    }
    view(); scene.add(study.group);
    const facing = ['depth', 'below', 'oblique'].includes(props.variation) ? study.rig.faces.map(face => new FacingSpring(face)) : [];
    // The final filament stays attached to the turning paper's lower endpoint.
    study.rig.tassels.forEach(tail => { if (facing[tail.index]) facing[tail.index].artwork.add(tail.base); });
    function orient(dt: number, reset = false) {
      if (!facing.length) return;
      view(); study.group.updateMatrixWorld(true);
      facing.forEach(spring => reset ? spring.reset(camera.position, config.current.settings.facing) : spring.step(camera.position, dt, config.current.settings.facing));
    }
    const focus = study.focus ? new FocusLayer(renderer, scene, camera, study.mounts, props.palette.paper) : undefined;
    const geometry = new Map<string, THREE.ShapeGeometry[]>();
    const supportGeometry: THREE.BufferGeometry[] = [];
    const materials: THREE.MeshBasicMaterial[] = [];
    const textures = new Map<number, ReturnType<typeof pigment>>();
    const beadGeometry = new THREE.CircleGeometry(1, 32);
    const threadGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
    const ink = new THREE.MeshBasicMaterial({ color: props.palette.ink, toneMapped: false }); materials.push(ink);
    const dotMaterials = props.palette.colors.map(color => {
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }); materials.push(material); return material;
    });
    const threadColors = [props.palette.colors[3], props.palette.colors[1], props.palette.colors[0]].map(color => new THREE.Color(color));
    study.supports.forEach(support => {
      const points = support.closed ? support.points.slice(0, -1) : support.points;
      const curve = new THREE.CatmullRomCurve3(points, support.closed, 'centripetal');
      const geom = new THREE.TubeGeometry(curve, Math.max(32, points.length * 3), support.fine ? .45 : 1.05, 6, support.closed);
      supportGeometry.push(geom);
      const color = new THREE.Color(), colors = new Float32Array(geom.getAttribute('position').count * 3);
      for (let i = 0; i < colors.length / 3; i++) {
        const u = geom.getAttribute('uv').getX(i), a = Math.min(1, Math.floor(u * 2));
        color.copy(threadColors[a]).lerp(threadColors[a + 1], u * 2 - a).toArray(colors, i * 3);
      }
      geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const material = support.fine ? ink : new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      if (!support.fine) materials.push(material);
      support.parent.add(new THREE.Mesh(geom, material));
    });
    function filament(parent: THREE.Object3D, from: number, to: number, scale: number) {
      const mesh = new THREE.Mesh(threadGeometry, ink);
      mesh.position.y = -(from + to) / 2 * scale; mesh.scale.set(.425 * scale, (to - from) * scale, .425 * scale); parent.add(mesh); return mesh;
    }
    const heads: THREE.Mesh[] = [];
    let anchorHandle: THREE.Mesh | undefined;
    study.mounts.forEach((mount, i) => {
      const scale = study.scaleOf(i);
      const bead = new THREE.Mesh(beadGeometry, dotMaterials[[1, 3, 0, 1, 3][i % 5]]);
      bead.scale.setScalar(9.5 * scale); mount.add(bead);
      if (props.variation === 'playground') {
        const material = new THREE.MeshBasicMaterial({ color: props.palette.colors[1], side: THREE.DoubleSide, transparent: true, opacity: .5, toneMapped: false });
        const handleGeometry = new THREE.RingGeometry(16 * scale, 17.5 * scale, 64);
        supportGeometry.push(handleGeometry); materials.push(material);
        anchorHandle = new THREE.Mesh(handleGeometry, material); mount.add(anchorHandle);
      }
      heads.push(filament(study.rig.roots[i], 15, 43, scale));
      const tail = study.rig.tassels[i];
      tail.joints.forEach((joint, j) => {
        const from = Math.max(0, 13 - j * 9), to = Math.min(9, 43 - j * 9);
        if (to > from) filament(joint, from, to, scale);
      });
      const tip = new THREE.Mesh(beadGeometry, dotMaterials[i % 4]); tip.scale.setScalar(5.5 * scale); tail.tip.add(tip);
      if (study.focus) mount.traverse(object => object.layers.set(i + 1));
    });
    const growingLinks = props.variation === 'grow' ? study.rig.cards.slice(1).map((card, i) => {
      const mesh = new THREE.Mesh(threadGeometry, ink); study.group.add(mesh);
      return { mesh, card, previous: i, index: i + 1 };
    }) : [];
    const start = new THREE.Vector3(), end = new THREE.Vector3(), direction = new THREE.Vector3(), upAxis = new THREE.Vector3(0, 1, 0);
    function connect() {
      heads.forEach((head, strand) => {
        const scale = study.scaleOf(strand), first = study.rig.cards.findIndex(card => card.strandIndex === strand);
        const bottom = -study.rig.pivots[first].position.y - scale;
        head.position.y = -(15 * scale + bottom) / 2;
        head.scale.y = Math.max(0, bottom - 15 * scale);
      });
      study.group.updateMatrixWorld(true);
      growingLinks.forEach(({ mesh, card, previous, index }) => {
        const progress = ease((time - BIRTHS[card.joint] + .22) / .5);
        mesh.visible = progress > 0;
        const previousCard = study.rig.cards[previous];
        start.set(0, -pieceHeight(previousCard.piece) * study.scaleOf(0), 0);
        study.rig.faces[previous].localToWorld(start); study.group.worldToLocal(start);
        study.rig.pivots[index].getWorldPosition(end); study.group.worldToLocal(end);
        end.lerpVectors(start, end, progress);
        mesh.position.copy(start).add(end).multiplyScalar(.5);
        direction.copy(end).sub(start);
        mesh.scale.set(.425, direction.length(), .425);
        if (direction.lengthSq()) mesh.quaternion.setFromUnitVectors(upAxis, direction.normalize());
      });
    }
    const cardMaterials: THREE.MeshBasicMaterial[] = [];
    const hits: THREE.Mesh[] = [];
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const anchorPoint = new THREE.Vector3(), anchorScreen = new THREE.Vector3(), dragOffset = new THREE.Vector3();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let anchorPress = false;
    study.mounts.forEach((_, i) => ray.layers.enable(i + 1));
    let ready = false, disposed = false, visible = true, frame = 0, last = 0, time = 0, report = -1;
    let seekRevision = -1;
    let press: { index: number; x: number; y: number; startX: number; startY: number; moved: boolean } | undefined;
    function render() {
      view(); connect();
      if (focus) focus.render(config.current.settings); else renderer.render(scene, camera);
    }
    function reveal() {
      if (props.variation !== 'grow') return;
      study.rig.faces.forEach((face, i) => {
        const material = cardMaterials[i]; if (!material) return;
        const opacity = face.userData.reveal ?? 1;
        if (material.transparent !== (opacity < 1)) { material.transparent = opacity < 1; material.needsUpdate = true; }
        material.opacity = opacity; material.depthWrite = opacity === 1;
      });
    }
    function seek(to: number) {
      study.reset(); time = 0; orient(0, true);
      const current = config.current;
      while (time < to) {
        const step = Math.min(1 / 60, to - time); time += step;
        study.update(time, step, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.spread);
        orient(step);
      }
      study.update(time, 0, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.spread); reveal();
    }
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .04) : 0; last = stamp;
      const current = config.current;
      if (seekRevision !== current.seek.revision) { seekRevision = current.seek.revision; seek(current.seek.time); }
      if (!current.paused && dt) {
        const step = dt * current.speed * .6; time += step;
        study.update(time, step, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.spread); orient(step); reveal();
      } else study.update(time, 0, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.spread);
      render(); element.dataset.motionTime = time.toFixed(3);
      if (Math.abs(time - report) > .2) { report = time; current.onTime(time); }
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function schedule() { cancelAnimationFrame(frame); last = 0; if (ready && visible && !document.hidden) frame = requestAnimationFrame(tick); }
    const resize = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false); focus?.resize(rect.width, rect.height); if (ready) render();
    }); resize.observe(element);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }); observer.observe(element);
    document.addEventListener('visibilitychange', schedule);
    function pick(event: PointerEvent) {
      const rect = element.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      scene.updateMatrixWorld(true); ray.setFromCamera(pointer, camera);
      return ray.intersectObjects(hits).find(hit => hit.object.visible && hit.object.parent?.visible && (hit.object as THREE.Mesh).material && cardMaterials[hit.object.userData.index]?.opacity > .15);
    }
    function pickAnchor(event: PointerEvent) {
      if (!anchorHandle) return false;
      const rect = element.getBoundingClientRect();
      study.mounts[0].getWorldPosition(anchorScreen); anchorScreen.project(camera);
      const x = rect.left + (anchorScreen.x + 1) * rect.width / 2;
      const y = rect.top + (1 - anchorScreen.y) * rect.height / 2;
      return Math.hypot(event.clientX - x, event.clientY - y) < 22;
    }
    function pointOnPlane(event: PointerEvent) {
      const rect = element.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
      ray.setFromCamera(pointer, camera);
      return ray.ray.intersectPlane(dragPlane, anchorPoint);
    }
    function down(event: PointerEvent) {
      if (pickAnchor(event) && pointOnPlane(event)) {
        anchorPress = true; element.style.cursor = 'grabbing'; element.dataset.draggingAnchor = 'true';
        dragOffset.copy(study.mounts[0].position).sub(anchorPoint);
        config.current.onAnchorDrag(); element.setPointerCapture(event.pointerId); event.preventDefault(); return;
      }
      const hit = pick(event); if (!hit) return;
      press = { index: hit.object.userData.index, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
      element.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent) {
      if (anchorPress) {
        if (pointOnPlane(event)) study.dragAnchor(anchorPoint.add(dragOffset));
        element.style.cursor = 'grabbing'; event.preventDefault(); return;
      }
      if (pickAnchor(event)) { element.style.cursor = 'grab'; return; }
      element.style.cursor = pick(event) ? 'grab' : 'default'; if (!press) return;
      const dx = event.clientX - press.x, dy = event.clientY - press.y;
      if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) > 4) press.moved = true;
      if (!config.current.paused) {
        study.rig.pluckFromView(press.index, dx, dy, camera);
        if (props.variation === 'balance') study.interact(dx);
      }
      press.x = event.clientX; press.y = event.clientY;
    }
    function up(event: PointerEvent) {
      if (anchorPress) {
        anchorPress = false; element.dataset.draggingAnchor = 'false'; element.style.cursor = 'grab';
        if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
        return;
      }
      if (press && !press.moved) config.current.onRemix(study.sources[study.rig.cards[press.index].strandIndex]);
      press = undefined; if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    }
    function cancel() { press = undefined; anchorPress = false; element.dataset.draggingAnchor = 'false'; }
    element.addEventListener('pointerdown', down); element.addEventListener('pointermove', move); element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', cancel); element.addEventListener('lostpointercapture', cancel);
    void Promise.all(study.rig.cards.map(async (card, i) => {
      const key = `${card.piece.shape}-${card.piece.flip}`;
      if (!geometry.has(key)) geometry.set(key, contours(card.piece));
      const shaded = props.palette.id === 'bloom' || props.palette.id === 'porcelain';
      if (shaded && !textures.has(card.piece.color)) textures.set(card.piece.color, pigment(card.piece, props.palette));
      const shade = shaded ? await textures.get(card.piece.color) : undefined;
      if (disposed) return;
      const material = new THREE.MeshBasicMaterial({ map: shade?.texture ?? null, color: shade ? '#ffffff' : props.palette.colors[card.piece.color], side: THREE.DoubleSide, toneMapped: false });
      materials.push(material); cardMaterials[i] = material;
      for (const shape of geometry.get(key)!) {
        const mesh = new THREE.Mesh(shape, material); mesh.scale.set(card.scale, -card.scale, card.scale); mesh.userData.index = i;
        if (study.focus) mesh.layers.set(card.strandIndex + 1);
        (facing[i]?.artwork ?? study.rig.faces[i]).add(mesh); hits.push(mesh);
      }
    })).then(() => {
      if (disposed) return;
      seek(config.current.seek.time); seekRevision = config.current.seek.revision;
      ready = true; render(); element.dataset.ready = 'true'; props.onReady(true); schedule();
    }).catch(error => { if (!disposed) { console.error('Hanging study could not initialize', error); props.onReady(false); } });
    return () => {
      disposed = true; element.dataset.ready = 'false'; props.onReady(false); cancelAnimationFrame(frame);
      resize.disconnect(); observer.disconnect(); document.removeEventListener('visibilitychange', schedule);
      element.removeEventListener('pointerdown', down); element.removeEventListener('pointermove', move); element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', cancel); element.removeEventListener('lostpointercapture', cancel);
      geometry.forEach(items => items.forEach(item => item.dispose())); supportGeometry.forEach(item => item.dispose());
      beadGeometry.dispose(); threadGeometry.dispose(); materials.forEach(material => material.dispose());
      textures.forEach(value => { void value.then(shade => shade.texture.dispose()).catch(() => {}); }); focus?.dispose(); renderer.dispose();
    };
  }, [props.variation, props.format, props.strands, props.palette]);

  return <canvas ref={canvas} className="lc-hanging-space" data-spatial="true" data-variation={props.variation} role="button" tabIndex={0}
    aria-label={props.zh ? `悬挂演绎，已选择第 ${selected + 1} 组，左右键选择，回车重新组合` : `Hanging study, group ${selected + 1}. Arrow keys select, Enter remixes.`}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); setSelected(value => (value + (event.key === 'ArrowRight' ? 1 : props.strands.length - 1)) % props.strands.length); }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); props.onRemix(selected); }
    }} />;
}
