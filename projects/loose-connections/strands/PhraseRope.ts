import * as THREE from 'three';
import { RopeSimulation } from '../hanging/RopeSimulation';
import { sampleWind } from '../hanging/WindField';
import { createWillowWind, WILLOW_WARMUP_SECONDS } from '../hanging/WillowWind';
import type { PhysicsSettings } from '../hanging/physics';
import type { Motion } from '../score';
import { atDistance, pathLengths, type PhraseSlot, type Point, type TextMetrics } from './phrase-layout';

/** SVG adapter for the Hanging/Willow solver. Words are rigid paper spans;
 * intervening cord carries tension. Wind acts in the illustration plane. */
export class PhraseRope {
  readonly simulation: RopeSimulation;
  readonly distances: number[] = [];
  private anchor = new THREE.Vector3();
  private endAnchor = new THREE.Vector3();
  private willow: ReturnType<typeof createWillowWind>;
  private time = 0;
  constructor(readonly unit: number, readonly length: number, slots: PhraseSlot[], boxes: TextMetrics[], curve: Point[], readonly width: number, readonly height: number) {
    this.simulation = new RopeSimulation(unit, 4);
    this.willow = createWillowWind(unit);
    const text = slots.filter(slot => slot.kind === 'text').map(slot => ({
      a: slot.at - boxes[slot.index].width / 2, b: slot.at + boxes[slot.index].width / 2,
      mass: Math.max(.08, boxes[slot.index].width * boxes[slot.index].height / (75 * 75)),
    }));
    const marks = [0, length, ...text.flatMap(word => [word.a, word.b]), ...slots.filter(slot => slot.kind === 'symbol').map(slot => slot.at)];
    const guideLengths = pathLengths(curve), guideLength = guideLengths.at(-1)!;
    for (let d = unit * .028; d < length; d += unit * .028) if (!text.some(word => d > word.a && d < word.b)) marks.push(d);
    marks.sort((a, b) => a - b);
    for (const d of marks) {
      if (this.distances.length && d - this.distances.at(-1)! < .01) continue;
      this.distances.push(d);
      const word = text.find(word => Math.abs(d - word.a) < .01 || Math.abs(d - word.b) < .01);
      const symbol = slots.find(slot => slot.kind === 'symbol' && Math.abs(d - slot.at) < .01);
      const mass = word ? word.mass / 2 : symbol ? Math.max(.04, (symbol.size / 75) ** 2) : .012;
      const paper = Boolean(word || symbol);
      const p = atDistance(curve, guideLengths, d / length * guideLength);
      const i = this.simulation.addParticle(new THREE.Vector3(p.x - width / 2, height / 2 - p.y, 0), mass, paper ? mass * .24 : mass / 12, paper);
      if (i) {
        const previous = this.distances[i - 1];
        const rigid = text.some(word => Math.abs(previous - word.a) < .01 && Math.abs(d - word.b) < .01);
        this.simulation.connect(i - 1, i, d - previous, rigid ? 'paper' : 'cord');
        if (rigid) this.simulation.bodies.push({ top: i - 1, bottom: i });
      }
      if (i > 1) this.simulation.connect(i - 2, i, d - this.distances[i - 2], 'bend');
    }
    const tip = this.simulation.particles.at(-1)!;
    tip.mass = .065; tip.area = .015; tip.endpoint = true;
    this.anchor.copy(this.simulation.particles[0].position);
    this.endAnchor.copy(tip.position);
    this.simulation.reset(this.anchor);
  }
  step(dt: number, physics: PhysicsSettings, strength: number, motion: Motion) {
    this.time += dt;
    this.simulation.step(dt, this.anchor, {
      // This is an illustrated loose strand, not a hanging-weight study. Wind
      // alone drives its motion; global gravity would pull the whole phrase taut.
      gravity: 0, physics, time: this.time, endAnchor: this.endAnchor,
      wind: (position, time, target) => {
        sampleWind(position, time, this.unit, strength / 100, motion, physics, target);
        this.willow(position, time, strength / 100, motion, physics, target);
        // Preserve rigid word lengths in projection, without depth foreshortening.
        target.z = 0;
        return target;
      },
    });
  }
  warmup(physics: PhysicsSettings, strength: number, motion: Motion) {
    this.time = -WILLOW_WARMUP_SECONDS;
    for (let i = 0; i < WILLOW_WARMUP_SECONDS * 30; i++) this.step(1 / 30, physics, strength, motion);
    this.time = 0;
  }
  points(width: number, height: number): Point[] {
    return this.simulation.particles.map(({ position: p }) => ({
      x: width / 2 + p.x,
      y: height / 2 - p.y,
    }));
  }
}
