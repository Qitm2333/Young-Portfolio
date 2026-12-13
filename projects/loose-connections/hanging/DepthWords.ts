import * as THREE from 'three';
import { centerY } from '../score';
import type { FacingSpring } from './FacingSpring';
import type { createVariation } from './variations';

export type DepthWords = {words: string[]; size: number};
const font = 'italic 300 192px Edition, serif';
// In order of arrival at the front of the rotating support.
const depthSlots = [[2,1], [4,3], [6,2], [0,2]];

function wordTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    let last = '', measured = false;
    let fontReady = false;
    void document.fonts.load(font).then(() => { fontReady = true; }, () => {});
    function paint(word: string) {
      if (last !== word || measured !== fontReady) {
        last = word; measured = fontReady;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.font = font;
        ctx.fillStyle = 'white';
        const m = ctx.measureText(word);
        const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
        const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
        const scale = Math.min(1, 624/Math.max(1,w), 210/Math.max(1,h));
        ctx.save();
        ctx.translate(canvas.width/2,canvas.height/2);
        ctx.scale(scale,scale);
        ctx.fillText(word,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
        ctx.restore();
        texture.needsUpdate = true;
      }
    }
    return {texture, paint};
}

export function paperWord(sheet:THREE.PlaneGeometry, parent:THREE.Group, ink:string) {
  const {texture, paint} = wordTexture();
  const label = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({map:texture, color:ink, toneMapped:false, transparent:true, alphaTest:.05});
  const front = new THREE.Mesh(sheet, material), back = new THREE.Mesh(sheet, material);
  back.rotation.y = Math.PI;
  label.add(front,back); parent.add(label);
  return {label, update(word:string, height:number) {
    paint(word);
    label.visible = !!word && height > 0;
    label.scale.set(height*3,height,1);
  }, dispose() { texture.dispose(); material.dispose(); label.removeFromParent(); }};
}

function distanceWord(face:THREE.Group, strand:number, ink:string) {
  const {texture, paint} = wordTexture();
  const material = new THREE.SpriteMaterial({map:texture, color:ink, toneMapped:false, depthWrite:false});
  const label = new THREE.Sprite(material);
  label.layers.set(strand+1); face.add(label);
  return {label, update(word:string, height:number) {
    paint(word);
    label.visible = !!word && height > 0;
    label.scale.set(height*3,height,1);
    const m = face.matrixWorld.elements;
    material.rotation = -.42*Math.atan2(m[4],m[5]);
  }, dispose() { texture.dispose(); material.dispose(); label.removeFromParent(); }};
}

export function depthWords(study: ReturnType<typeof createVariation>, artwork: Map<THREE.Group, THREE.Mesh[]>, ink: string, springs?: FacingSpring[]) {
  const sheet = springs ? new THREE.PlaneGeometry(1, 1) : undefined;
  const slots = springs ? [[0, 3], [2, 3], [4, 3], [6, 3]] : depthSlots;
  const labels = slots.map(([strand, joint]) => {
    const target = Math.min(joint, study.strands[strand].pieces.length - 1);
    const index = study.rig.cards.findIndex(card => card.strandIndex === strand && card.joint === target);
    const face = study.rig.faces[index], card = study.rig.cards[index];
    const print = sheet && springs ? paperWord(sheet, springs[index].artwork, ink) : distanceWord(face,strand,ink);
    print.label.position.y = -centerY(card.piece) * card.scale - (sheet ? 18 : 0);
    function update(word: string, size: number, span: number) {
      const meshes = artwork.get(face);
      const paper = word ? 1-THREE.MathUtils.smoothstep(span,.26,.48) : 1;
      if (meshes) for (const mesh of meshes) {
        mesh.visible = paper > 0;
        mesh.scale.set(card.scale*paper, -card.scale*paper, card.scale*paper);
        mesh.position.y = -centerY(card.piece)*card.scale*(1-paper);
      }
      const reveal = THREE.MathUtils.smoothstep(span,.48,.91);
      print.update(word, size*.64*reveal);
    }
    return {update, dispose:print.dispose};
  });
  return {
    update: (settings: DepthWords, span: number) => labels.forEach((label,i) => label.update(settings.words[i].trim(),settings.size,span)),
    dispose() { labels.forEach(label => label.dispose()); sheet?.dispose(); },
  };
}

// Each word occupies three consecutive leaves. Their particles keep moving even
// while the ink replaces the paper, so switching never restarts the breeze.
export function willowWords(study: ReturnType<typeof createVariation>, artwork: Map<THREE.Group, THREE.Mesh[]>, ink: string) {
  const { rig } = study;
  const sheet = new THREE.PlaneGeometry(1, 1);
  const tangent = new THREE.Vector3(), up = new THREE.Vector3();
  const orientation = new THREE.Quaternion();
  const slots = [[1, 9], [3, 9], [5, 14], [8, 14]].map(([strand, joint], i) => {
    const start = rig.cards.findIndex(c => c.strandIndex === strand && c.joint === joint);
    const print = paperWord(sheet, study.group, ink);
    function update(settings: DepthWords, span: number) {
      const word = settings.words[i].trim();
      const phase = word ? THREE.MathUtils.smoothstep(span, i * .12, i * .12 + .64) : 0;
      const scale = 1 - THREE.MathUtils.smoothstep(phase, 0, .45);
      for (let j = start; j <= start + 2; j++) {
        const card = rig.cards[j];
        for (const mesh of artwork.get(rig.faces[j]) ?? []) {
          mesh.visible = scale > 0;
          mesh.scale.set(card.scale * scale, -card.scale * scale, card.scale * scale);
          mesh.position.y = -centerY(card.piece) * card.scale * (1 - scale);
        }
      }
      const rope = rig.ropes[strand]!;
      const a = rope.particles[rope.bodies[joint].top].position;
      const b = rope.particles[rope.bodies[joint + 2].bottom].position;
      tangent.subVectors(a, b);
      const height = Math.min(settings.size * .70, (tangent.length() + 22) / 2.44);
      print.update(word, height * THREE.MathUtils.smoothstep(phase, .4, 1));
      if (!print.label.visible) return;
      // Follow the full 3D chord, retaining the middle paper's twist.
      print.label.position.lerpVectors(a, b, .5);
      rig.faces[start + 1].getWorldQuaternion(orientation);
      up.set(0, 1, 0).applyQuaternion(orientation);
      print.label.quaternion.setFromUnitVectors(up, tangent.normalize()).multiply(orientation);
      print.label.rotateZ(Math.PI / 2);
    }
    return { update, dispose: print.dispose };
  });
  return {
    update: (settings: DepthWords, span: number) => slots.forEach(slot => slot.update(settings, span)),
    dispose() { slots.forEach(slot => slot.dispose()); sheet.dispose(); },
  };
}
