import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { glyphPaths } from './glyphs';
import { PALETTES, waveY, type Motion, type Piece, type Strand } from './score';

type Card = { mesh: THREE.Mesh; height: number; bottomX: number; topX: number; phase: number; yaw: number; pitch: number; cord: THREE.Line };
type Chain = { cards: Card[]; anchor: THREE.Mesh; phase: number; index: number; tail: THREE.Line; bead: THREE.Mesh };
type Satellite = { mesh: THREE.Mesh; x: number; y: number; z: number; phase: number; scale: number; strand: number };
export type SpatialFrame = { time: number; dt: number; motion: Motion; amount: number; depth: number; paused: boolean; pointer: { x: number; strength: number; velocity: number }; look: { x: number; y: number } };

/** Owns GPU resources only. React retains composition, controls and animation time. */
export class SpatialScene {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 1, 4000);
  private composition = new THREE.Group();
  private chains: Chain[] = [];
  private satellites: Satellite[] = [];
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private grain: THREE.CanvasTexture;
  private bump: THREE.CanvasTexture;
  private light: THREE.DirectionalLight;
  private raycaster = new THREE.Raycaster();
  private width = 1200;
  private height = 620;
  private distance = 1082;
  private look = new THREE.Vector2();
  private frame?: SpatialFrame;
  private palette = 0;
  private lost: (event: Event) => void;

  constructor(private canvas: HTMLCanvasElement, onLost: () => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.grain = this.createTexture(false);
    this.bump = this.createTexture(true);
    this.scene.add(this.composition);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.65));
    this.light = new THREE.DirectionalLight(0xffffff, 2.15);
    this.light.position.set(-220, 300, 1000);
    this.scene.add(this.light);
    this.lost = event => { event.preventDefault(); onLost(); };
    canvas.addEventListener('webglcontextlost', this.lost);
  }

  private createTexture(bump: boolean) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const data = ctx.createImageData(256, 256);
    let state = 137;
    for (let i = 0; i < data.data.length; i += 4) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const n = state / 4294967296;
      const value = bump ? 105 + n * 50 : n < .026 ? 168 + n * 150 : 235 + n * 20;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
      data.data[i + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = bump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  resize(width: number, height: number) {
    this.width = width; this.height = height;
    this.distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(16)));
    this.camera.aspect = width / height;
    this.camera.position.set(0, 0, this.distance);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.frame) this.render(this.frame);
  }

  setComposition(strands: Strand[], palette: number) {
    this.geometries.forEach(geometry => geometry.dispose());
    this.materials.forEach(material => material.dispose());
    this.geometries = []; this.materials = []; this.chains = []; this.satellites = [];
    this.composition.clear(); this.palette = palette;
    const colors = PALETTES[palette];
    this.scene.background = new THREE.Color(colors.paper);
    const faces = colors.colors.map(color => new THREE.MeshStandardMaterial({ color, map: this.grain, bumpMap: this.bump, bumpScale: .32, roughness: .96, metalness: 0 }));
    const edge = new THREE.MeshStandardMaterial({ color: palette === 2 ? '#828984' : '#b8b9b0', roughness: .92 });
    const cordMaterial = new THREE.LineBasicMaterial({ color: colors.ink, transparent: true, opacity: .48 });
    this.materials.push(...faces, edge, cordMaterial);
    const sphere = new THREE.SphereGeometry(1, 16, 12);
    this.geometries.push(sphere);
    const makeLine = (vertices = 2) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(vertices * 3), 3));
      this.geometries.push(geometry);
      const line = new THREE.Line(geometry, cordMaterial);
      line.frustumCulled = false;
      this.composition.add(line);
      return line;
    };
    const makeChain = (strand: Strand, index: number): Chain => {
      const anchor = new THREE.Mesh(sphere, faces[[1, 3, 0, 1, 3][index % 5]]);
      anchor.scale.setScalar(5);
      anchor.userData = { strand: index, anchor: true };
      this.composition.add(anchor);
      const cards = strand.pieces.map((piece, j) => {
        const { geometry, height, topX, bottomX } = this.cardGeometry(piece);
        this.geometries.push(geometry);
        const mesh = new THREE.Mesh(geometry, [faces[piece.color], edge]);
        mesh.castShadow = false; mesh.receiveShadow = false;
        mesh.userData = { strand: index, card: true };
        this.composition.add(mesh);
        const phase = strand.phase + j * 1.37;
        return { mesh, height, topX, bottomX, phase, yaw: Math.sin(phase * 2.3) * .4, pitch: Math.cos(phase) * .18, cord: makeLine() };
      });
      const bead = new THREE.Mesh(sphere, faces[index % 4]);
      bead.scale.setScalar(2.8);
      this.composition.add(bead);
      return { cards, anchor, phase: strand.phase, index, tail: makeLine(), bead };
    };
    strands.forEach((strand, i) => this.chains.push(makeChain(strand, i)));
    // A few untethered marks break the necklace rhythm and turn the scene into a loose constellation.
    const loosePieces: Piece[] = [
      { shape: 'snowflake', color: 2, size: .5 },
      { shape: 'flower', color: 0, size: .46 },
      { shape: 'triangle', color: 3, size: .58, flip: true },
      { shape: 'spark', color: 1, size: .62 },
    ];
    loosePieces.forEach((piece, i) => {
      const geometry = this.cardGeometry(piece).geometry;
      this.geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, [faces[piece.color], edge]);
      mesh.userData = { strand: i % strands.length, satellite: true };
      this.composition.add(mesh);
      this.satellites.push({ mesh, x: [.22, .41, .59, .78][i], y: [.39, .68, .34, .73][i], z: [-160, 130, -80, 175][i], phase: i * 1.71 + .6, scale: [.88, 1.12, .92, 1.08][i], strand: i % strands.length });
    });
    const thread = makeLine(121);
    thread.name = 'thread';
  }

  private cardGeometry(piece: Piece) {
    const markup = glyphPaths(piece).map(p => `<path d="${p.d}"${p.transform ? ` transform="${p.transform}"` : ''}/>`).join('');
    const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`).paths.flatMap(path => SVGLoader.createShapes(path));
    const flat = new THREE.ShapeGeometry(shapes, 16);
    flat.computeBoundingBox();
    const box = flat.boundingBox!;
    const top = box.min.y, height = box.max.y - top;
    flat.dispose();
    // Genuine punched holes in solid cards; their size stays independent of the silhouette scale.
    if (['disc', 'bean', 'clover', 'triangle'].includes(piece.shape) && shapes.length === 1) {
      for (const y of [top + 3.8, box.max.y - 3.8]) {
        const hole = new THREE.Path(); hole.absarc(0, y, 1.05, 0, Math.PI * 2, true); shapes[0].holes.push(hole);
      }
    }
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 1.15 / piece.size, bevelEnabled: true, bevelSize: .08, bevelThickness: .04, bevelSegments: 1, steps: 1, curveSegments: 16 });
    geometry.translate(0, -top, -.575 / piece.size);
    geometry.scale(piece.size, -piece.size, 1);
    // Preserve triangle winding after reflecting SVG's down-axis into world space.
    const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
    for (let i = 0; i < position.count; i += 3) {
      for (const attribute of [position, normal, uv]) {
        const a = Array.from({ length: attribute.itemSize }, (_, c) => attribute.array[(i + 1) * attribute.itemSize + c]);
        for (let c = 0; c < attribute.itemSize; c++) {
          attribute.array[(i + 1) * attribute.itemSize + c] = attribute.array[(i + 2) * attribute.itemSize + c];
          attribute.array[(i + 2) * attribute.itemSize + c] = a[c];
        }
      }
    }
    for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / 100, position.getY(i) / 100);
    geometry.computeVertexNormals();
    return { geometry, height: height * piece.size, topX: 0, bottomX: 0 };
  }

  private line(line: THREE.Line, from: THREE.Vector3, to: THREE.Vector3) {
    const positions = line.geometry.getAttribute('position') as THREE.BufferAttribute;
    positions.setXYZ(0, from.x, from.y, from.z); positions.setXYZ(1, to.x, to.y, to.z); positions.needsUpdate = true;
  }

  render(frame: SpatialFrame) {
    this.frame = frame;
    const { time: t, dt, motion, amount, depth, paused, pointer } = frame;
    const count = this.chains.length;
    const scale = this.width < 600 ? .8 : Math.min(1.13, Math.max(.8, this.width / 1120));
    const spatial = depth / 100;
    const yAt = (x: number) => waveY(x, this.width, t, amount, motion) + 34 + pointer.strength * Math.exp(-Math.pow((x - pointer.x) / (this.width * .19), 2));
    if (!paused) this.look.lerp(new THREE.Vector2(frame.look.x, frame.look.y), Math.min(1, dt * 3));
    this.camera.position.set(this.look.x * 30, -this.look.y * 17, this.distance);
    this.camera.lookAt(0, 0, 0);
    this.chains.forEach(chain => {
      const { index: i } = chain;
      const x = this.width * (i + .7) / (count + .4);
      const z = [260, -140, 190, -240, 90][i] * spatial;
      let previous = new THREE.Vector3(x - this.width / 2, this.height / 2 - yAt(x) + Math.sin(i * 1.73) * 18 * spatial, z);
      chain.anchor.position.copy(previous);
      const chainScale = scale * (1 - z / this.distance * .22);
      chain.cards.forEach((card, j) => {
        const wave = motion === 'wave' ? Math.cos(t * .8 - i * 1.2 - j * .4) : motion === 'breathe' ? Math.sin(t * .6 + chain.phase) * .5 : Math.sin(t * .63 + card.phase);
        const pull = Math.exp(-Math.pow((x - pointer.x) / (this.width * .22), 2)) * pointer.velocity * .0008;
        const yaw = card.yaw + wave * .34 * amount / 62;
        const pitch = card.pitch + Math.sin(t * .72 + card.phase) * .19 * amount / 62 + pull;
        const roll = Math.sin(t * .9 + chain.phase - j * .45) * .14 * amount / 62;
        card.mesh.rotation.set(pitch, yaw, roll);
        card.mesh.scale.setScalar(chainScale);
        const drift = (Math.sin(t * .62 + card.phase) * 24 + Math.sin(i * 2 + j * 1.8) * 13) * amount / 62;
        const top = previous.clone().add(new THREE.Vector3(drift, -(j ? 32 : 44) * chainScale, (Math.sin(card.phase) * 45 + (j % 2 ? 28 : -25)) * spatial));
        const cardScale = chainScale * (1 + Math.sin(card.phase * 1.2) * .1 * spatial);
        card.mesh.scale.setScalar(cardScale);
        const topOffset = new THREE.Vector3(card.topX * cardScale, -3 * cardScale, 0).applyEuler(card.mesh.rotation);
        card.mesh.position.copy(top).sub(topOffset);
        this.line(card.cord, previous, top);
        previous = new THREE.Vector3(card.bottomX * cardScale, -(card.height - 3) * cardScale, 0).applyEuler(card.mesh.rotation).add(card.mesh.position);
      });
      const tail = previous.clone().add(new THREE.Vector3(Math.sin(t + chain.phase) * 4, -26 * chainScale, 0));
      this.line(chain.tail, previous, tail); chain.bead.position.copy(tail);
    });
    this.satellites.forEach(item => {
      const z = item.z * spatial;
      const drift = Math.sin(t * .42 + item.phase) * 18 * amount / 62;
      const yDrift = Math.cos(t * .53 + item.phase) * 14 * amount / 62;
      item.mesh.position.set((item.x - .5) * this.width + drift, this.height / 2 - item.y * this.height + yDrift, z);
      const turn = t * .2 + item.phase;
      item.mesh.rotation.set(Math.sin(turn * .8) * .27, Math.sin(turn) * .64, Math.cos(turn * .6) * .16);
      item.mesh.scale.setScalar(scale * item.scale * (1 - z / this.distance * .18));
    });
    const thread = this.composition.getObjectByName('thread') as THREE.Line | undefined;
    if (thread) {
      const positions = thread.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i <= 120; i++) { const x = i * this.width / 120; positions.setXYZ(i, x - this.width / 2, this.height / 2 - yAt(x), 0); }
      positions.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  pick(x: number, y: number) {
    this.raycaster.setFromCamera(new THREE.Vector2(x / this.width * 2 - 1, 1 - y / this.height * 2), this.camera);
    // A generous sphere makes the small suspension points usable on touch screens.
    const sphere = new THREE.Sphere();
    for (const chain of this.chains) {
      sphere.center.copy(chain.anchor.position); sphere.radius = 20;
      if (this.raycaster.ray.intersectsSphere(sphere)) return { strand: chain.index, anchor: true };
    }
    const meshes = [...this.chains.flatMap(c => c.cards.map(card => card.mesh)), ...this.satellites.map(item => item.mesh)];
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    return hit ? { strand: hit.object.userData.strand as number, anchor: false } : null;
  }

  async snapshot() {
    if (!this.frame) return null;
    this.render(this.frame);
    return new Promise<Blob | null>(resolve => this.canvas.toBlob(resolve, 'image/png'));
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.geometries.forEach(geometry => geometry.dispose());
    this.materials.forEach(material => material.dispose());
    for (const object of this.scene.children.filter(child => child instanceof THREE.Mesh)) {
      const mesh = object as THREE.Mesh; mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]; materials.forEach(material => material.dispose());
    }
    this.grain.dispose(); this.bump.dispose();
    this.renderer.dispose();
  }
}
