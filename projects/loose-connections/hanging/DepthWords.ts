import * as THREE from 'three';
import { centerY } from '../score';
import type { createVariation } from './variations';

export type DepthWords = {words: string[]; size: number};
const font = 'italic 300 192px Edition, serif';
// In order of arrival at the front of the rotating support.
const depthSlots = [[2,1], [4,3], [6,2], [0,2]];

export function depthWords(study: ReturnType<typeof createVariation>, artwork: Map<THREE.Group, THREE.Mesh[]>, ink: string) {
  let fontReady = false;
  void document.fonts.load(font).then(() => { fontReady = true; }, () => {});
  const below = study.id === 'below';
  const slots = below ? [[0, 3], [2, 3], [4, 3], [6, 3]] : depthSlots;
  const labels = slots.map(([strand, joint]) => {
    const target = Math.min(joint, study.strands[strand].pieces.length - 1);
    const index = study.rig.cards.findIndex(card => card.strandIndex === strand && card.joint === target);
    const face = study.rig.faces[index], card = study.rig.cards[index];
    const canvas = document.createElement('canvas');
    canvas.width = 768; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({map:texture, color:ink, toneMapped:false, depthWrite:below, alphaTest:below ? .05 : 0});
    const label = new THREE.Sprite(material);
    const center = -centerY(card.piece) * card.scale;
    const radial = new THREE.Vector3();
    label.position.y = center;
    // Keep the text readable, but composite it into the same lens layer as the paper.
    if (!below) label.layers.set(strand+1);
    face.add(label);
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
      if (below && label.visible) {
        // Clear the preceding paper as the camera foreshortens the strand.
        label.position.set(0, center, 0);
        face.localToWorld(label.position);
        radial.set(label.position.x, 0, label.position.z).normalize();
        label.position.addScaledVector(radial, 32 * reveal);
        face.worldToLocal(label.position);
      }
      const height = size*.64*reveal;
      label.scale.set(height*3,height,1);
      const m = face.matrixWorld.elements;
      material.rotation = below ? .16 * m[0] : -.42*Math.atan2(m[4],m[5]);
    }
    return {update, dispose() {texture.dispose(); material.dispose(); label.removeFromParent();}};
  });
  return {
    update: (settings: DepthWords, span: number) => labels.forEach((label,i) => label.update(settings.words[i].trim(),settings.size,span)),
    dispose: () => labels.forEach(label => label.dispose()),
  };
}
