import * as THREE from 'three';
import { centerY, type Piece } from '../score';
import type { createVariation } from './variations';
import type { DepthWords } from './DepthWords';
import { paperWord } from './DepthWords';

type Study = ReturnType<typeof createVariation>;
type Slot = {line:number; index:number; born:number};
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);

/** A score for the existing elastic single-strand rig. Slots follow face identity,
 * not joint numbers, because the camera retires old links as the string grows. */
export function becoming(study: Study, forms: Piece[], ink: string, height: number) {
  const {rig, growth} = study;
  const sheet = new THREE.PlaneGeometry(1,1);
  const slots = new Map<THREE.Group, Slot & {print: ReturnType<typeof paperWord>}>();
  let line = 0, index = 0, shape = 1, nextWord = false;
  let elapsed = 0, remaining = .30, pull = 0, landing = 0, lift = 0;
  let pinCorrection = 0;
  function clear() {
    slots.forEach(slot => slot.print.dispose());
    slots.clear();
  }
  function append(settings: DepthWords) {
    const text = words(settings.words[line]);
    const isWord = nextWord && index < text.length;
    const form: Piece = isWord ? {shape:'disc', size:.92, color:0} : forms[shape++ % forms.length];
    rig.append(form);
    growth.count++;
    if (isWord) {
      const face = rig.faces.at(-1)!;
      const card = rig.cards.at(-1)!;
      const print = paperWord(sheet, face, ink);
      print.label.position.y = -centerY(card.piece) * card.scale;
      slots.set(face, {line, index:index++, born:elapsed, print});
      remaining = .78;
      nextWord = false;
    } else {
      remaining = nextWord ? .36 : .49;
      nextWord = true;
    }
    if (index >= text.length) {
      if (isWord) remaining = 2.15;
      line = (line + 1) % settings.words.length;
      index = 0; nextWord = false;
    }
  }
  function step(dt:number, open:boolean, settings:DepthWords, rate:number) {
    elapsed += dt;
    if (growth.count > 1) pinCorrection *= Math.exp(-dt * 4);
    if (pull > 0 || (!open && growth.count > 1)) {
      pull += dt;
      const u = Math.min(1,pull / .54);
      lift = height * (.91*u*u*u - .035*Math.sin(Math.PI*u));
      if (u < 1) return;
      clear(); study.reset();
      line = index = pull = 0; shape = 1; nextWord = false; remaining = .30;
      landing = .53;
    }
    if (landing > 0) {
      landing = Math.max(0, landing - dt);
      const t = .53 - landing;
      lift = height * .64 * Math.exp(-11*t) * Math.cos(10*t) * landing/.53;
      return;
    }
    if (!open) return;
    remaining -= dt * rate/3;
    if (remaining <= 0) append(settings);
  }
  function draw(settings:DepthWords, artwork:Map<THREE.Group,THREE.Mesh[]>) {
    for (const [face, slot] of slots) {
      if (!rig.faces.includes(face)) { slot.print.dispose(); slots.delete(face); continue; }
      const word = words(settings.words[slot.line])[slot.index] ?? '';
      for (const mesh of artwork.get(face) ?? []) mesh.visible = !word;
      const u = Math.min(1,(elapsed - slot.born)/.20);
      slot.print.update(word, settings.size * (1 - (1-u)**3));
    }
  }
  // Start on the series' common pin, then leave space for the tail above the lower dot.
  function cameraOffset(initial: number) {
    const follow = THREE.MathUtils.smoothstep(-growth.cameraY, 0, height * .34);
    if (growth.count === 1 && rig.ropes[0]) {
      pinCorrection = rig.ropes[0].particles[0].position.y - study.mounts[0].position.y;
    }
    return THREE.MathUtils.lerp(initial, height * .056, follow) + pinCorrection - lift;
  }
  return { step, draw, cameraOffset, get correction() { return pinCorrection; }, dispose() {clear();sheet.dispose();} };
}
