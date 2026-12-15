import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { contours, pigment } from '../HangingSpace';
import { FORMATS, pieceHeight, type Format, type Motion, type Palette, type Strand } from '../score';
import { becoming } from './Becoming';
import { advanceSpan } from '../spanMotion';
import { distanceCache, type BakeRequest, type ClipPose } from './DistanceCache';
import { clipFps, isOpenFrame, clipTiming, willowFocus } from '../distanceClip';
import { depthWords, willowWords, type DepthWords } from './DepthWords';
import { distanceAperture, gatheredPin, type Aperture } from './DistanceAperture';
import { motionAperture, type MotionControl } from './MotionAperture';
import { FocusLayer } from './FocusLayer';
import { outerPins } from './DistanceFringe';
import { SurfaceSwipe } from './SurfaceSwipe';
import { ropeFilaments } from './RopeFilaments';
import { FacingSpring } from './FacingSpring';
import { createVariation, type StudySettings, type NewVariation } from './variations';
import type { PhysicsSettings } from './physics';

type Props = {
  variation: NewVariation; format: Format; strands: Strand[]; palette: Palette;
  overheadMistRange?: number;
  focusAmplitude?: number;
  clipFrame?: number;
  bake?: BakeRequest;
  lettering?: DepthWords;
  aperture?: Aperture;
  choreography?: MotionControl;
  levelRings?: boolean;
  rise: number; wind: number; motion: Motion; speed: number; paused: boolean; zh: boolean;
  settings: StudySettings; physics: PhysicsSettings; seek: { time: number; revision: number }; onTime: (time: number) => void;
  onAnchorDrag: () => void;
  onReady: (ready: boolean) => void; onRemix: (index: number) => void;
};

export function HangingStudies(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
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
    const fringe = props.variation === 'depth' && !!props.lettering;
    // The gathered papers can sit fractions of a unit apart, far from the camera.
    const camera = new THREE.PerspectiveCamera(24, width / height, fringe ? d * .5 : 1, 12000);
    const distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
    const willowType = props.variation === 'willow' && !!props.lettering;
    const study = createVariation(props.variation, props.format, props.strands, props.rise, () => config.current.physics,
      props.levelRings, fringe ? 'distance' : willowType ? 'willow-depth' : props.choreography ? 'motion' : undefined);
    const book = props.variation === 'grow' && props.lettering
      ? becoming(study, props.strands.flatMap(strand => strand.pieces), props.palette.ink, height) : undefined;
    const bookOffset = height * (.31 - (.5 - .37337));
    let foot = {span: Number(!!props.aperture?.open), velocity: 0};
    if (book) study.mounts[0].scale.setScalar(1);
    let aperture: ReturnType<typeof distanceAperture> | undefined;
    const upward = props.variation === 'below' && !!props.aperture;
    const timing = clipTiming(props.variation);
    function view() {
      if (upward) {
        const t = aperture?.tilt ?? Number(props.aperture?.open);
        const angle = t * Math.PI / 2;
        const radius = THREE.MathUtils.lerp(distance, d * 1.16, t);
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * radius)));
        camera.updateProjectionMatrix();
        camera.up.set(0, Math.cos(angle), Math.sin(angle));
        study.lookAt.y = height * (.045 - (.5 - .37337)) * (1 - t);
        camera.position.set(0, study.lookAt.y - radius * Math.sin(angle), radius * Math.cos(angle));
      } else if (props.variation === 'below') { camera.fov = 70; camera.updateProjectionMatrix(); camera.position.set(0, -d * .9, 0); camera.up.set(0, 0, -1); }
      else if (props.variation === 'oblique') camera.position.set(0, -d * .9, distance * .85);
      else {
        const angle = (props.variation === 'depth' ? config.current.settings.angle : 0) * Math.PI / 180;
        camera.position.set(0, distance * Math.sin(angle), distance * Math.cos(angle));
      }
      if (props.variation === 'willow') camera.up.set(-.407, .913, 0);
      if (props.variation === 'grow') {
        if (book) camera.position.x = study.lookAt.x = book.pan;
        camera.position.y = study.growth.cameraY + (book ? book.cameraOffset(bookOffset) : 0);
        study.lookAt.y = camera.position.y;
      }
      camera.lookAt(study.lookAt); camera.updateMatrixWorld(true);
    }
    view(); scene.add(study.group);
    const facing = ['depth', 'below', 'oblique'].includes(props.variation) ? study.rig.faces.map(face => new FacingSpring(face, upward)) : [];
    function orient(dt: number, reset = false) {
      if (!facing.length) return;
      view(); study.group.updateMatrixWorld(true);
      facing.forEach(spring => reset ? spring.reset(camera.position, config.current.settings.facing) : spring.step(camera.position, dt, config.current.settings.facing));
    }
    const overhead = props.variation === 'below' && props.overheadMistRange !== undefined;
    const focus = study.focus || overhead || willowType ? new FocusLayer(renderer, scene, camera, study.mounts, props.palette.paper, overhead || willowType) : undefined;
    const geometry = new Map<string, THREE.ShapeGeometry[]>();
    const supportGeometry: THREE.BufferGeometry[] = [];
    const materials: THREE.MeshBasicMaterial[] = [];
    const textures = new Map<number, ReturnType<typeof pigment>>();
    const beadGeometry = new THREE.CircleGeometry(1, 32);
    const threadGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
    const joined = !!props.choreography;
    // Leave the rig at full length: the artwork shrinks around each link's midpoint.
    const paperScale = props.choreography?.id === 'kite' ? .6 : 1;
    const ink = new THREE.MeshBasicMaterial({ color: props.palette.ink, toneMapped: false,
      transparent: joined || props.variation === 'willow', opacity: joined ? .54 : props.variation === 'willow' ? .62 : 1 });
    materials.push(ink);
    const dotMaterials = props.palette.colors.map(color => {
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }); materials.push(material); return material;
    });
    const threadColors = [props.palette.colors[3], props.palette.colors[1], props.palette.colors[0]].map(color => new THREE.Color(color));
    const supports = study.supports.map(support => {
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
      const mesh = new THREE.Mesh(geom, material);
      support.parent.add(mesh);
      return mesh;
    });
    const heads: (() => void)[] = [];
    const pins: THREE.Mesh[] = [];
    const beads: THREE.Mesh[] = [];
    const cameraOrientation = new THREE.Quaternion(), parentOrientation = new THREE.Quaternion();
    let anchorHandle: THREE.Mesh | undefined;
    study.mounts.forEach((mount, i) => {
      const scale = study.scaleOf(i);
      const bead = new THREE.Mesh(beadGeometry, dotMaterials[[1, 3, 0, 1, 3][i % 5]]);
      bead.scale.setScalar((props.variation === 'willow' ? 3.5 : 9.5) * scale); mount.add(bead); beads.push(bead);
      if (book) {
        bead.material = dotMaterials[3];
        bead.scale.setScalar(11 / mount.scale.x);
      }
      pins.push(bead);
      if (props.variation === 'playground') {
        const material = new THREE.MeshBasicMaterial({ color: props.palette.colors[1], side: THREE.DoubleSide, transparent: true, opacity: .5, toneMapped: false });
        const handleGeometry = new THREE.RingGeometry(16 * scale, 17.5 * scale, 64);
        supportGeometry.push(handleGeometry); materials.push(material);
        anchorHandle = new THREE.Mesh(handleGeometry, material); mount.add(anchorHandle);
      }
      const threaded = joined || (fringe && i >= outerPins);
      heads.push(ropeFilaments(study.rig, i, threadGeometry, ink, scale, threaded || props.variation === 'willow', threaded, paperScale));
      const tail = study.rig.tassels[i];
      const tip = new THREE.Mesh(beadGeometry, dotMaterials[i % 4]); tip.scale.setScalar((props.variation === 'willow' ? 3 : 5.5) * scale); tail.tip.add(tip); beads.push(tip);
      if (study.focus) mount.traverse(object => object.layers.set(i + 1));
    });
    aperture = props.choreography && props.aperture
      ? motionAperture(study, supports, pins, props.aperture.open, () => config.current.choreography!)
      : props.aperture && (props.variation === 'depth' || upward)
      ? distanceAperture(study, supports, pins, props.clipFrame === undefined && props.aperture.open) : undefined;
    // Share each pin's lens layer so the rear cords recede with their pendants.
    const suspension = aperture ? pins.map(pin => {
      const material = new THREE.MeshBasicMaterial({color: props.palette.ink, transparent: true, depthWrite: upward, toneMapped: false});
      materials.push(material);
      const cord = new THREE.Mesh(threadGeometry, material);
      cord.layers.mask = pin.layers.mask;
      scene.add(cord);
      return cord;
    }) : [];
    const bridle = new THREE.Vector3();
    const growingLinks: THREE.Mesh[] = [];
    const growingTop = props.variation === 'grow' ? new THREE.Mesh(threadGeometry, ink) : undefined;
    if (growingTop) scene.add(growingTop);
    const start = new THREE.Vector3(), end = new THREE.Vector3(), direction = new THREE.Vector3(), upAxis = new THREE.Vector3(0, 1, 0);
    function positionDots(tilt: number) {
      const control = config.current.aperture!;
      const y = upward && !props.choreography ? THREE.MathUtils.lerp(control.topInset, height / 2, tilt) : control.topInset;
      control.apex?.current?.setAttribute('cy', String(y));
      if (upward) control.moveFoot?.(tilt);
      return y;
    }
    function bookTop(control: Aperture) {
      return control.topInset + camera.position.y - bookOffset - book!.correction;
    }
    function placeBookDots(top: number, span: number) {
      const control = config.current.aperture;
      control?.apex?.current?.setAttribute('cy', String(top));
      control?.moveFoot?.(span);
    }
    function connect() {
      heads.forEach(update => update());
      study.group.updateMatrixWorld(true);
      if (aperture && config.current.aperture) {
        // Unproject the red dot at the hoop center's depth, even when the view tilts.
        study.group.getWorldPosition(start).project(camera);
        const y = positionDots(aperture.tilt);
        start.set(props.choreography?.anchorX ?? 0, 1 - 2 * y / height, start.z).unproject(camera);
        const split = THREE.MathUtils.smoothstep(aperture.span, .015, .20);
        const kite = props.choreography?.id === 'kite';
        if (kite) pins[gatheredPin].getWorldPosition(bridle);
        suspension.forEach((cord, i) => {
          const branch = kite && i !== gatheredPin;
          const origin = branch ? bridle : start;
          cord.visible = joined || i === gatheredPin || split > 0;
          if (!cord.visible) return;
          const opacity = joined ? (kite && !branch ? .52 : .31) : fringe && i >= outerPins ? .24 : upward ? .46 : .45;
          cord.material.opacity = i === gatheredPin ? THREE.MathUtils.lerp(.56, opacity, split) : opacity * split;
          pins[i].getWorldPosition(end);
          direction.subVectors(end, origin);
          const length = direction.length();
          const thickness = joined ? .75 : upward ? .8 + .32 * aperture!.tilt : .8;
          cord.scale.set(thickness, length, thickness);
          cord.position.lerpVectors(origin, end, .5);
          cord.quaternion.setFromUnitVectors(upAxis, direction.normalize());
        });
      }
      if (props.variation === 'grow') {
        const rope = study.rig.ropes[0];
        if (rope) {
          beads[0].position.copy(rope.particles[0].position); study.mounts[0].worldToLocal(beads[0].position);
          const control = config.current.aperture;
          if (book && control) {
            const top = bookTop(control);
            placeBookDots(top, foot.span);
            start.set(camera.position.x, camera.position.y + height/2 - top, 0);
          } else start.set(0, height * .55, 0);
          end.copy(rope.particles[0].position);
          growingTop!.position.copy(start).add(end).multiplyScalar(.5);
          direction.subVectors(end, start); growingTop!.scale.set(.425, direction.length(), .425);
          growingTop!.quaternion.setFromUnitVectors(upAxis, direction.normalize());
        }
        while (growingLinks.length < study.rig.cards.length - 1) {
          const mesh = new THREE.Mesh(threadGeometry, ink); study.group.add(mesh); growingLinks.push(mesh);
        }
        while (growingLinks.length > study.rig.cards.length - 1) growingLinks.pop()!.removeFromParent();
        syncGrowthArtwork();
        if (book && config.current.lettering) book.draw(config.current.lettering, artwork);
      }
      // Endpoint dots remain round in the upward view; the paper keeps its own free orientation.
      camera.getWorldQuaternion(cameraOrientation);
      beads.forEach(bead => {
        bead.parent!.getWorldQuaternion(parentOrientation).invert();
        bead.quaternion.copy(parentOrientation.multiply(cameraOrientation));
      });
      growingLinks.forEach((mesh, previous) => {
        const index = previous + 1;
        const previousCard = study.rig.cards[previous];
        start.set(0, -pieceHeight(previousCard.piece) * study.scaleOf(0) * (book?.factor(previous) ?? 1), 0);
        study.rig.faces[previous].localToWorld(start); study.group.worldToLocal(start);
        study.rig.pivots[index].getWorldPosition(end); study.group.worldToLocal(end);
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
    let press: SurfaceSwipe | undefined;
    let pointerId: number | undefined;
    function render(seconds = time) {
      const span = Math.min(1,aperture?.span ?? 1);
      const reveal = upward && aperture ? Math.min(span, aperture.tilt) : span;
      if (labels && config.current.lettering) labels.update(config.current.lettering, willowType ? wordSpan : reveal);
      view(); connect();
      const {settings, focusAmplitude} = config.current;
      const lens = willowType && focusAmplitude !== undefined
        ? {...settings, focus: willowFocus(settings.focus, focusAmplitude, seconds)} : settings;
      if (willowType) element.dataset.focusPlane = lens.focus.toFixed(2);
      if (aperture && !upward && span < .23) {
        // The mounts coincide, so use actual paper depth instead of mount order.
        camera.layers.enableAll();
        if (fringe && focus) focus.renderGathered();
        else renderer.render(scene, camera);
        camera.layers.set(0);
      } else if (focus) focus.render(aperture && reveal < 1
        ? {...lens, focus:lens.focus*reveal, depth:lens.depth*reveal, mist:lens.mist*reveal}
        : lens, willowType ? 720 : config.current.overheadMistRange, config.current.clipFrame === undefined && !!aperture && (!config.current.aperture?.open || span < .55));
      else renderer.render(scene, camera);
    }
    function seek(to: number) {
      book?.reset();
      foot = {span: 0, velocity: 0};
      wordSpan = Number(!!config.current.aperture?.open);
      study.reset(); aperture?.reset(config.current.clipFrame === undefined ? config.current.aperture?.open : false); time = 0; orient(0, true);
      const current = config.current;
      if (props.variation === 'willow') study.warmup(current.wind, current.motion);
      while (time < to) {
        const step = Math.min(1 / 60, to - time); time += step;
        study.update(time, step, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.growthRate);
        orient(step);
      }
      study.update(time, 0, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.growthRate);
    }
    function advance(current: Props, h: number, control = current.aperture) {
      if (aperture && control) aperture.step(h, control);
      if (book && control && current.lettering) {
        book.step(h, control.open, current.lettering, current.settings.growthRate);
        // Spring in both directions, preserving velocity on a quick second tap.
        foot = advanceSpan(foot.span, foot.velocity, true, h * .64, Number(control.open));
      }
      time += h;
      const rotation = aperture && control
        ? aperture.rotation(current.settings.rotation, control.closedRotation)
        : current.settings.rotation;
      // Becoming owns the camera and retires links while the rope keeps moving.
      if (book?.retracting) study.rig.step(time, h, current.wind, current.motion);
      else study.update(time, h, current.wind, current.motion, current.rise, rotation, book ? 0 : current.settings.growthRate, aperture ? 16 : undefined);
    }
    function restoreDots(pose: ClipPose) {
      if (typeof pose === 'number') positionDots(pose);
      else placeBookDots(...pose);
    }
    const cache = screen.current ? distanceCache(element, screen.current,
      fringe ? 'latest' : props.variation, upward || book ? restoreDots : undefined) : undefined;
    let clipCursor = -1, caching = false;
    function renderClip(target: number, current: Props): ClipPose {
      if (!current.aperture) return 0;
      const controls = current.aperture;
      if (target === 0) {
        seek(0);
        clipCursor = -Math.round(.8 * clipFps);
      }
      // Simulate every intervening step even when preview frames are skipped.
      const subdivisions = Math.ceil(current.speed * 120 / clipFps);
      const dt = current.speed / (clipFps * subdivisions);
      while (clipCursor < target) {
        const control = willowType ? controls : {...controls, open:isOpenFrame(clipCursor, timing)};
        for (let i=0; i<subdivisions; i++) advance(current, dt, control);
        orient(current.speed / clipFps);
        clipCursor++;
      }
      render(target / clipFps);
      element.dataset.motionTime = (target / clipFps).toFixed(3);
      element.dataset.clipFrame = String(target);
      return book ? [bookTop(controls), foot.span] : aperture?.tilt ?? 0;
    }
    function tick(stamp: number) {
      const dt = last ? Math.min((stamp - last) / 1000, .04) : 0; last = stamp;
      const current = config.current;
      if (current.clipFrame !== undefined && current.bake && cache && current.aperture) {
        caching = true;
        const {speed,gatherSpeed,closedRotation,spinSpread,drag} = current.aperture;
        const sceneKey = willowType ? ['willow-v2',current.focusAmplitude,current.aperture.open]
          : book ? ['grow-v1',...timing]
          : upward ? ['below-v4',...timing,current.levelRings,current.overheadMistRange,current.rise] : ['distance-v6',...timing];
        const key = JSON.stringify([sceneKey,element.width,element.height,current.strands,current.palette,
          current.lettering,current.settings,current.motion,current.physics,current.wind,current.speed,
          speed,gatherSpeed,closedRotation,spinSpread,drag,current.aperture.topInset]);
        cache.update(key,current.bake,current.clipFrame,index=>renderClip(index,current));
        if (visible && !document.hidden) frame = requestAnimationFrame(tick);
        return;
      }
      if (caching) {
        cache?.clear(); caching = false; clipCursor = -1;
        delete element.dataset.clipFrame; seek(0);
      }
      if (seekRevision !== current.seek.revision) { seekRevision = current.seek.revision; seek(current.seek.time); }
      if (!current.paused && dt) {
        const step = dt * current.speed;
        if (willowType) wordSpan = THREE.MathUtils.clamp(wordSpan + (current.aperture?.open ? 1 : -1) * step / .72, 0, 1);
        const count = aperture || book ? Math.ceil(step*90) : 1;
        const h = step / count;
        for (let n=0; n<count; n++) advance(current, h);
        orient(step);
      } else study.update(time, 0, current.wind, current.motion, current.rise, current.settings.rotation, current.settings.growthRate);
      render(); element.dataset.motionTime = time.toFixed(3);
      if (props.variation === 'grow') { element.dataset.growthCount = String(study.growth.count); element.dataset.growthCamera = study.growth.cameraY.toFixed(2); }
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
    function pick(x: number, y: number) {
      const rect = element.getBoundingClientRect(); pointer.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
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
    const hitIndex = (x: number, y: number) => pick(x, y)?.object.userData.index as number | undefined;
    function down(event: PointerEvent) {
      if (press || anchorPress || event.button !== 0) return;
      pointerId = event.pointerId;
      if (pickAnchor(event) && pointOnPlane(event)) {
        anchorPress = true; element.style.cursor = 'grabbing'; element.dataset.draggingAnchor = 'true';
        dragOffset.copy(study.mounts[0].position).sub(anchorPoint);
        config.current.onAnchorDrag(); element.setPointerCapture(event.pointerId); event.preventDefault(); return;
      }
      press = new SurfaceSwipe(event.clientX, event.clientY, hitIndex);
      element.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent) {
      if (pointerId !== undefined && event.pointerId !== pointerId) return;
      if (anchorPress) {
        if (pointOnPlane(event)) study.dragAnchor(anchorPoint.add(dragOffset));
        element.style.cursor = 'grabbing'; event.preventDefault(); return;
      }
      element.style.cursor = pickAnchor(event) || pick(event.clientX, event.clientY) ? 'grab' : config.current.aperture ? 'pointer' : 'default';
      if (!press) return;
      press.move(event.clientX, event.clientY, hitIndex, (index, dx, dy) => {
        if (config.current.paused || config.current.clipFrame !== undefined) return;
        study.rig.pluckFromView(index, dx, dy, camera);
        if (props.variation === 'balance') study.interact(dx);
      });
    }
    function up(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      if (press && !press.moved) {
        if (config.current.aperture) config.current.aperture.toggle();
        else if (press.index !== undefined) config.current.onRemix(study.sources[study.rig.cards[press.index].strandIndex]);
      }
      press = undefined; pointerId = undefined; anchorPress = false;
      element.dataset.draggingAnchor = 'false'; element.style.cursor = 'grab';
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    }
    function cancel() { press = undefined; pointerId = undefined; anchorPress = false; element.dataset.draggingAnchor = 'false'; }
    element.addEventListener('pointerdown', down); element.addEventListener('pointermove', move); element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', cancel); element.addEventListener('lostpointercapture', cancel);
    const artwork = new Map<THREE.Group, THREE.Mesh[]>();
    const pending = new Set<THREE.Group>();
    const growthMaterials = new Map<number, THREE.MeshBasicMaterial>();
    const sharedMaterials = props.variation === 'grow' || props.variation === 'willow';
    async function addArtwork(card: typeof study.rig.cards[number], face: THREE.Group, i: number) {
      const key = `${card.piece.shape}-${card.piece.flip}`;
      if (!geometry.has(key)) geometry.set(key, contours(card.piece));
      let material = sharedMaterials ? growthMaterials.get(card.piece.color) : undefined;
      if (!material) {
        const shaded = props.palette.id === 'bloom' || props.palette.id === 'porcelain';
        if (shaded && !textures.has(card.piece.color)) textures.set(card.piece.color, pigment(card.piece, props.palette));
        const shade = shaded ? await textures.get(card.piece.color) : undefined;
        if (disposed) return;
        material = growthMaterials.get(card.piece.color);
        if (!material || !sharedMaterials) {
          material = new THREE.MeshBasicMaterial({ map: shade?.texture ?? null, color: shade ? '#ffffff' : props.palette.colors[card.piece.color], side: THREE.DoubleSide, toneMapped: false });
          materials.push(material);
          if (sharedMaterials) growthMaterials.set(card.piece.color, material);
        }
      }
      if (disposed || !study.rig.faces.includes(face)) return;
      cardMaterials[i] = material;
      const meshes: THREE.Mesh[] = [];
      for (const shape of geometry.get(key)!) {
        const mesh = new THREE.Mesh(shape, material);
        const size = card.scale * paperScale;
        mesh.scale.set(size, -size, size);
        if (paperScale !== 1) mesh.position.y = -pieceHeight(card.piece) * study.scaleOf(card.strandIndex) * (1 - paperScale) / 2;
        mesh.userData.index = i;
        if (study.focus) mesh.layers.set(card.strandIndex + 1);
        (facing[i]?.artwork ?? face).add(mesh); hits.push(mesh); meshes.push(mesh);
      }
      artwork.set(face, meshes);
    }
    function syncGrowthArtwork() {
      for (const [face, meshes] of artwork) if (!study.rig.faces.includes(face)) {
        meshes.forEach(mesh => { mesh.removeFromParent(); const index = hits.indexOf(mesh); if (index >= 0) hits.splice(index, 1); });
        artwork.delete(face);
      }
      study.rig.faces.forEach((face, i) => {
        const meshes = artwork.get(face);
        if (meshes) {
          meshes.forEach(mesh => { mesh.userData.index = i; });
          cardMaterials[i] = meshes[0].material as THREE.MeshBasicMaterial;
        } else if (!pending.has(face)) {
          pending.add(face);
          void addArtwork(study.rig.cards[i], face, i).finally(() => pending.delete(face));
        }
      });
      cardMaterials.length = study.rig.cards.length;
    }

    let wordSpan = Number(!!props.aperture?.open);
    const labels = willowType ? willowWords(study, artwork, props.palette.ink)
      : (props.variation === 'depth' || upward) && props.lettering
      ? depthWords(study, artwork, props.palette.ink, upward ? facing : undefined) : undefined;
    // Initialize physics first: growth replay can replace its initial face.
    seek(config.current.seek.time); seekRevision = config.current.seek.revision;
    async function initialize() {
      // Future colors are ready before playback, so a shaded newborn does not
      // miss its first rendered frame while its pigment image decodes.
      if (props.variation === 'grow') await Promise.all(props.palette.colors.map(async (color, index) => {
        const shaded = props.palette.id === 'bloom' || props.palette.id === 'porcelain';
        if (shaded && !textures.has(index)) textures.set(index, pigment({ ...study.rig.cards[0].piece, color: index }, props.palette));
        const shade = shaded ? await textures.get(index) : undefined;
        if (disposed) return;
        const material = new THREE.MeshBasicMaterial({ map: shade?.texture ?? null, color: shade ? '#ffffff' : color, side: THREE.DoubleSide, toneMapped: false });
        materials.push(material); growthMaterials.set(index, material);
      }));
      await Promise.all(study.rig.cards.map((card, i) => addArtwork(card, study.rig.faces[i], i)));
      if (disposed) return;
      ready = true; render(); element.dataset.ready = 'true'; props.onReady(true); schedule();
    }
    void initialize().catch(error => { if (!disposed) { console.error('Hanging study could not initialize', error); props.onReady(false); } });
    return () => {
      disposed = true; element.dataset.ready = 'false'; props.onReady(false); cancelAnimationFrame(frame);
      resize.disconnect(); observer.disconnect(); document.removeEventListener('visibilitychange', schedule);
      element.removeEventListener('pointerdown', down); element.removeEventListener('pointermove', move); element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', cancel); element.removeEventListener('lostpointercapture', cancel);
      cache?.clear();
      book?.dispose();
      labels?.dispose();
      geometry.forEach(items => items.forEach(item => item.dispose())); supportGeometry.forEach(item => item.dispose());
      study.group.traverse(object => { if (object instanceof THREE.InstancedMesh) object.dispose(); });
      beadGeometry.dispose(); threadGeometry.dispose(); materials.forEach(material => material.dispose());
      textures.forEach(value => { void value.then(shade => shade.texture.dispose()).catch(() => {}); }); focus?.dispose(); renderer.dispose();
    };
  }, [props.variation, props.format, props.strands, props.palette, props.levelRings, props.choreography?.id, !!props.lettering]);

  return <><canvas ref={canvas} className="lc-hanging-space" data-spatial="true" data-variation={props.variation} role="button" tabIndex={0}
    aria-expanded={props.aperture?.open}
    aria-label={props.aperture?.action ?? (props.zh ? `悬挂演绎，已选择第 ${selected + 1} 组，左右键选择，回车重新组合` : `Hanging study, group ${selected + 1}. Arrow keys select, Enter remixes.`)}
    onKeyDown={event => {
      if (props.aperture) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); props.aperture.toggle(); }
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); setSelected(value => (value + (event.key === 'ArrowRight' ? 1 : props.strands.length - 1)) % props.strands.length); }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); props.onRemix(selected); }
    }} />
    {props.lettering && <canvas ref={screen} hidden aria-hidden="true" className="clip-screen"/>}
  </>;
}
