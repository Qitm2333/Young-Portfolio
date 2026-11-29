import { HANDWRITTEN_DESIGN } from '../../src/data/handwrittenDesign';

export interface PanoramaPerformance {
  animations: Animation[];
  release: () => void;
}

interface DrawingLayer {
  selector: string;
  start: number;
  end: number;
  fadeAt?: number;
}

// These are drawing sequences, independent of the quiet character idle loops.
// A stroke travels along its actual contour; colour follows the finished line.
const drawings: Record<string, DrawingLayer[]> = {
  dashboard: [
    { selector: '.pan-discovery-route', start: .05, end: .47 },
    { selector: '.pan-map-mountains', start: .2, end: .65 },
    { selector: '.pan-discovery-star', start: .57, end: .76 },
  ],
  portfolio: [
    { selector: '.pan-creation-marks', start: .04, end: .28 },
    { selector: '.pan-sketch-blue', start: .08, end: .27 },
    { selector: '.pan-sketch-red', start: .17, end: .35 },
    { selector: '.pan-sketch-gold', start: .26, end: .43 },
    { selector: '.pan-paint-sparks', start: .62, end: .8 },
  ],
  explore: [
    { selector: '.pan-secret-garden', start: .04, end: .7 },
    { selector: '.pan-new-sprout', start: .37, end: .72 },
    { selector: '.pan-garden-pollen', start: .62, end: .8 },
  ],
  contact: [
    { selector: '.pan-call-left', start: .03, end: .24, fadeAt: .44 },
    { selector: '.pan-conversation-out', start: .15, end: .47, fadeAt: .68 },
    { selector: '.pan-call-right', start: .4, end: .62, fadeAt: .84 },
    { selector: '.pan-conversation-back', start: .59, end: .8 },
  ],
};

const duration = HANDWRITTEN_DESIGN.motion.performanceDuration;

interface PaintFlight {
  colour: string;
  launch: number;
  arrive: number;
  returnAt: number;
  land: number;
  end: [number, number];
  bend: [number, number];
}

// Offsets are relative to each shape's drawn position inside the canvas.
// Small, staggered arcs leave room for the two people and the shallow banner.
const paintFlights: PaintFlight[] = [
  { colour: 'blue', launch: .32, arrive: .57, returnAt: .69, land: .91, end: [-25, -30], bend: [-5, -38] },
  { colour: 'red', launch: .41, arrive: .62, returnAt: .72, land: .94, end: [42, -9], bend: [25, -30] },
  { colour: 'gold', launch: .49, arrive: .66, returnAt: .75, land: .95, end: [10, 27], bend: [-16, 15] },
];

function flightFrames(flight: PaintFlight): Keyframe[] {
  const frames: Keyframe[] = [{ translate: '0px 0px', offset: 0 }, { translate: '0px 0px', offset: flight.launch }];
  const arc = (from: [number, number], control: [number, number], to: [number, number], start: number, end: number) => {
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const x = (1 - t) ** 2 * from[0] + 2 * (1 - t) * t * control[0] + t ** 2 * to[0];
      const y = (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * control[1] + t ** 2 * to[1];
      frames.push({ translate: `${x}px ${y}px`, offset: start + (end - start) * t, easing: 'steps(1, end)' });
    }
  };
  frames[1].easing = 'steps(1, end)';
  arc([0, 0], flight.bend, flight.end, flight.launch, flight.arrive);
  frames.push({ translate: `${flight.end[0]}px ${flight.end[1]}px`, offset: flight.returnAt, easing: 'steps(1, end)' });
  arc(flight.end, [flight.end[0] * .7, flight.end[1] * .1], [0, 0], flight.returnAt, flight.land);
  frames.push({ translate: '0px 0px', offset: 1 });
  return frames;
}

export function performPanorama(element: HTMLElement, page: string): PanoramaPerformance {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return {
      animations: [...element.querySelectorAll('.pan-action-detail')].map(target => target.animate(
        [{ opacity: 0 }, { opacity: 1, offset: .4 }, { opacity: 0 }], { duration: 500 },
      )),
      release: () => {},
    };
  }

  const animations: Animation[] = [];
  const heldPaint = page === 'portfolio' ? [...element.querySelectorAll('.pan-painted-shape')].flatMap(target =>
    target.getAnimations().filter(animation => animation instanceof CSSAnimation && animation.playState === 'running'),
  ) : [];
  heldPaint.forEach(animation => animation.pause());
  const animate = (target: Element, frames: Keyframe[]) => {
    animations.push(target.animate(frames, { duration, easing: 'linear', fill: 'both' }));
  };
  for (const layer of drawings[page === 'about' ? 'explore' : page] ?? drawings.dashboard) {
    for (const group of element.querySelectorAll<SVGElement>(layer.selector)) {
      // Fade the completed drawing back into the idle scene, with no DOM swap.
      const fadeAt = layer.fadeAt ?? 1;
      animate(group, [
        { opacity: 0, offset: 0 }, { opacity: 0, offset: layer.start },
        { opacity: 1, offset: layer.start + .035 },
        { opacity: 1, offset: Math.max(layer.end, fadeAt - .2), easing: 'ease-in-out' },
        { opacity: 0, offset: fadeAt },
        { opacity: 0, offset: 1 },
      ]);
      const paths = group instanceof SVGPathElement ? [group] : [...group.querySelectorAll('path')];
      paths.forEach((path, index) => {
        const length = Math.ceil(path.getTotalLength()) + 2;
        const start = layer.start + (layer.end - layer.start) * .5 * index / Math.max(1, paths.length - 1);
        const end = paths.length === 1 ? layer.end : start + (layer.end - layer.start) * .5;
        const style = getComputedStyle(path);
        if (style.stroke !== 'none') animate(path, [
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: length, offset: 0 },
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: length, offset: start, easing: 'steps(10, end)' },
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0, offset: end },
          { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0, offset: 1 },
        ]);
        if (style.fill !== 'none') animate(path, [
          { fillOpacity: 0, offset: 0 }, { fillOpacity: 0, offset: end - .035, easing: 'ease-in-out' },
          { fillOpacity: 1, offset: Math.min(.81, end + .12) }, { fillOpacity: 1, offset: 1 },
        ]);
      });
    }
  }

  if (page === 'portfolio') for (const flight of paintFlights) {
    for (const target of element.querySelectorAll(`[data-paint-flight='${flight.colour}']`)) {
      // Move a separate wrapper so authored SVG placement, the growing stroke,
      // and the three contour frames remain independent and keep their scale.
      animate(target, flightFrames(flight));
    }
  }

  // As flowers and new paint are drawn, the original marks gently make room.
  const underneath = page === 'portfolio' ? '.pan-painted-shape' : page === 'explore' || page === 'about' ? '.pan-growing-leaf' : null;
  if (underneath) for (const target of element.querySelectorAll(underneath)) {
    const opacity = getComputedStyle(target).opacity;
    animate(target, [
      { opacity, offset: 0 }, { opacity, offset: .1 }, { opacity: 0, offset: .32 },
      { opacity: 0, offset: .8, easing: 'ease-in-out' }, { opacity, offset: 1 },
    ]);
  }

  let released = false;
  return { animations, release: () => {
    if (released) return;
    released = true;
    animations.forEach(animation => animation.cancel());
    heldPaint.forEach(animation => animation.play());
  } };
}
