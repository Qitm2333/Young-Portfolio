import * as THREE from 'three';
import { centerY } from '../score';
import type { FacingSpring } from './FacingSpring';
import type { createVariation } from './variations';

export type DepthWords = {words: string[]; size: number};
const font = 'italic 300 192px Edition, serif';
// In order of arrival at the front of the rotating support.
const depthSlots = [[2,1], [4,3], [6,2], [0,2]];

export function depthWords(study: ReturnType<typeof createVariation>, artwork: Map<THREE.Group, THREE.Mesh[]>, ink: string, springs?: FacingSpring[]) {
  let fontReady = false;
  void document.fonts.load(font).then(() => { fontReady = true; }, () => {});
  const sheet = springs ? new THREE.PlaneGeometry(1, 1) : undefined;
  const slots = springs ? [[0, 3], [2, 3], [4, 3], [6, 3]] : depthSlots;
  const labels = slots.map(([strand, joint]) => {
    const target = Math.min(joint, study.strands[strand].pieces.length - 1);
    const index = study.rig.cards.findIndex(card => card.strandIndex === strand && card.joint === target);
    const face = study.rig.faces[index], card = study.rig.cards[index];
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    const print = {map:texture, color:ink, toneMapped:false};
    let label: THREE.Group | THREE.Sprite;
    let material: THREE.MeshBasicMaterial | THREE.SpriteMaterial;
    if (sheet && springs) {
      label = new THREE.Group();
      material = new THREE.MeshBasicMaterial({...print, transparent:true, alphaTest:.05});
      // Print both sides of the same sheet so the reverse reads without mirroring.
      const front = new THREE.Mesh(sheet, material);
      const back = new THREE.Mesh(sheet, material);
      back.rotation.y = Math.PI;
      label.add(front, back);
      springs[index].artwork.add(label);
    } else {
      material = new THREE.SpriteMaterial({...print, depthWrite:false});
      label = new THREE.Sprite(material);
      label.layers.set(strand+1);
      face.add(label);
    }
    label.position.y = -centerY(card.piece) * card.scale - (sheet ? 18 : 0);
    let last = '', measured = false;
    function update(word: string, size: number, span: number) {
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
      const meshes = artwork.get(face);
      const paper = word ? 1-THREE.MathUtils.smoothstep(span,.26,.48) : 1;
      if (meshes) for (const mesh of meshes) {
        mesh.visible = paper > 0;
        mesh.scale.set(card.scale*paper, -card.scale*paper, card.scale*paper);
        mesh.position.y = -centerY(card.piece)*card.scale*(1-paper);
      }
      const reveal = THREE.MathUtils.smoothstep(span,.48,.91);
      label.visible = !!word && reveal > 0;
      const height = size*.64*reveal;
      label.scale.set(height*3,height,1);
      if (material instanceof THREE.SpriteMaterial) {
        const m = face.matrixWorld.elements;
        material.rotation = -.42*Math.atan2(m[4],m[5]);
      }
    }
    return {update, dispose() {texture.dispose(); material.dispose(); label.removeFromParent();}};
  });
  return {
    update: (settings: DepthWords, span: number) => labels.forEach((label,i) => label.update(settings.words[i].trim(),settings.size,span)),
    dispose() { labels.forEach(label => label.dispose()); sheet?.dispose(); },
  };
}
