import type { Ref } from 'react';
import type { Layout, Phase } from './player';

type Point = readonly [number, number];
export type GiftFrame = Layout & { phase: Phase; elapsed: number; age: number; extension: number; content: number; reduced: boolean };
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (a: number, b: number, n: number) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const point = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const offset = ([x, y]: Point, dx: number, dy: number): Point => [x + dx, y + dy];
const between = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

const emojiFont = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", emoji';
const giftThemes = [
  ['🎁', '🍬', '🎈', '💌', '🎀', '✨', '⭐', '✨'],
  ['💐', '🌷', '🌸', '💌', '🌼', '✨', '💛', '✨'],
  ['🧁', '🍪', '🍓', '🍩', '🍫', '✨', '💕', '⭐'],
  ['🧸', '🧩', '🎈', '🎀', '🪀', '⭐', '💛', '✨'],
  ['🎧', '📼', '🎶', '💿', '🎹', '✨', '🎵', '⭐'],
] as const;

// Each slot has its own release and arc. Positions are relative to the measured content width.
const choreography = [
  { x: -.01, y: -5, delay: 0, travel: 390, size: 1.05, tilt: -10, lift: 24 },
  { x: -.34, y: -33, delay: 44, travel: 430, size: .65, tilt: -22, lift: 29 },
  { x: .31, y: -53, delay: 61, travel: 475, size: .68, tilt: 14, lift: 21 },
  { x: .28, y: 43, delay: 108, travel: 430, size: .66, tilt: 19, lift: 25 },
  { x: -.27, y: 47, delay: 91, travel: 450, size: .62, tilt: -17, lift: 23 },
  { x: -.18, y: -68, delay: 54, travel: 400, size: .3, tilt: -14, lift: 16 },
  { x: .36, y: -2, delay: 118, travel: 400, size: .23, tilt: 12, lift: 10 },
  { x: .13, y: 65, delay: 135, travel: 435, size: .19, tilt: 10, lift: 14 },
] as const;

function createEmojiImages() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `138px ${emojiFont}`;
  const cache = new Map<string, string>();
  return (emoji: string) => {
    const cached = cache.get(emoji);
    if (cached) return cached;
    // Rasterize color glyphs once so the animated transform samples the same image every frame.
    const bounds = ctx.measureText(emoji);
    ctx.clearRect(0, 0, 192, 192);
    ctx.fillText(emoji, 96 + (bounds.actualBoundingBoxLeft - bounds.actualBoundingBoxRight) / 2,
      96 + (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2);
    const image = canvas.toDataURL();
    cache.set(emoji, image);
    return image;
  };
}

export function GiftScene({ ref, maskId }: { ref: Ref<SVGGElement>; maskId: string }) {
  return <g ref={ref} className="gift-scene" visibility="hidden">
    <g className="gift-ribbon" data-ribbon>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-1000" y="-100" width="2000" height="200">
          <rect x="-1000" y="-100" width="2000" height="200" fill="white" stroke="none" />
          <g data-bow-occlusion fill="black" stroke="black">
            {[-1, 1].map(side => <use href={`#${maskId}-loop-${side}`} key={side} />)}
          </g>
        </mask>
      </defs>
      {[-1, 1].map(side => <g data-ribbon-half key={side}>
        <path data-band />
        <path className="gift-loop" data-loop id={`${maskId}-loop-${side}`} />
        <path className="gift-thread" data-thread />
      </g>)}
      <path className="gift-loop" data-knot d="M-4-52Q-2-56 3-54Q6-53 4-49Q1-46-4-49Z" />
    </g>
    <g data-gift-sprites>
      {choreography.map((_, i) => <image data-gift-sprite={i} key={i} x="-32" y="-32" width="64" height="64" opacity="0" />)}
    </g>
  </g>;
}

export function createGiftPainter(root: SVGGElement) {
  const get = <T extends SVGElement>(parent: SVGGElement, id: string) => parent.querySelector<T>(`[data-${id}]`)!;
  const ribbon = get<SVGGElement>(root, 'ribbon');
  const knot = get<SVGPathElement>(ribbon, 'knot');
  const bowOcclusion = get<SVGGElement>(ribbon, 'bow-occlusion');
  const halves = Array.from(root.querySelectorAll<SVGGElement>('[data-ribbon-half]'), element => ({
    band: get<SVGPathElement>(element, 'band'), loop: get<SVGPathElement>(element, 'loop'), thread: get<SVGPathElement>(element, 'thread'),
  }));
  const sprites = [...root.querySelectorAll<SVGImageElement>('[data-gift-sprite]')];
  const imageFor = createEmojiImages();
  let lastPhase: Phase = 'rest';
  let theme = -1;
  const set = (el: SVGElement, name: string, value: string | number) => {
    const next = typeof value === 'number' ? value.toFixed(4) : value;
    if (el.getAttribute(name) !== next) el.setAttribute(name, next);
  };
  root.removeAttribute('visibility');

  return ({ phase, elapsed, age, extension, content, width, height, scale, fit, reduced }: GiftFrame) => {
    const resting = phase === 'rest';
    const holding = phase === 'open';
    const closing = phase === 'closing';
    if ((phase === 'opening' || holding) && lastPhase !== 'opening' && lastPhase !== 'open') {
      const pick = Math.floor(Math.random() * (theme < 0 ? giftThemes.length : giftThemes.length - 1));
      theme = pick >= theme && theme >= 0 ? pick + 1 : pick;
      sprites.forEach((sprite, i) => set(sprite, 'href', imageFor(giftThemes[theme][i])));
    }
    lastPhase = phase;
    const breadth = 69 + extension;
    const tear = resting ? 0 : holding ? 1 : closing ? 1 - ease(180, 503, elapsed) : ease(104, 353, elapsed);
    const silk = resting ? 1 : holding ? 0 : closing ? ease(232, 640, elapsed) : 1 - ease(228, 665, elapsed);
    const diamond = (u: number, v: number): Point => [(u - v) * breadth, -80 + (u + v) * 40];
    set(root, 'transform', `translate(${width / 2} ${height / 2})`);
    set(ribbon, 'transform', `scale(${scale})`);
    set(ribbon, 'opacity', silk);
    set(knot, 'opacity', 1 - ease(0, .32, tear));
    set(bowOcclusion, 'opacity', silk * (1 - ease(.08, .6, tear)));

    // The invisible box anchors the ribbon across two projected planes.
    // The inner ends pull away as the knot opens; the bends stay on the edges.
    halves.forEach((half, i) => {
      const sign = i === 0 ? -1 : 1;
      const anchor = .5 + .33 * tear;
      const back = i === 0 ? diamond(0, anchor) : diamond(anchor, 0);
      const foldEdge = i === 0 ? diamond(1 - anchor, 1) : diamond(1, 1 - anchor);
      const down = offset(foldEdge, sign * 8 * tear, mix(80, 33, tear));
      const center = diamond(.5, .5);
      const nearBack = between(center, back, tear * .88);
      const nearFront = between(center, foldEdge, tear * .83);
      const tip = offset(between(nearBack, nearFront, .38), -sign * 10 * tear, -11 - 2 * tear);
      const recoil = Math.sin(Math.PI * tear);
      const bandRoot = offset(tip, sign * 1.5 * (1 - tear), 4 * (1 - tear));
      const frontControl = offset(between(foldEdge, bandRoot, .42), 0, 10 * recoil + 5 * tear);
      const wallControl = offset(between(foldEdge, down, .48), -sign * 10 * tear, 1);
      set(half.band, 'd', `M${point(bandRoot)}Q${point(frontControl)} ${point(foldEdge)}Q${point(wallControl)} ${point(down)}`);
      const left = i === 0;
      const loop = mix(left ? 51 : 46, 8, tear);
      const lift = mix(left ? 24 : 34, 5, tear);
      const loopRoot = offset(tip, sign * 4 * (1 - tear), (left ? -1 : -2) * (1 - tear));
      const lobe = (u: number, v: number) => point(offset(loopRoot, sign * loop * u, lift * v));
      set(half.loop, 'd', `M${point(loopRoot)}C${lobe(.31, -.54)} ${lobe(.76, -1.19)} ${lobe(.94, -.79)}C${lobe(1.15, -.35)} ${lobe(.89, .27)} ${lobe(.53, .21)}Q${lobe(.27, .19)} ${point(loopRoot)}Z`);
      const thread = (x: number, y: number, endX: number, endY: number) => point(offset(tip, sign * mix(x, endX, tear), mix(y, endY, tear)));
      const tail = left
        ? `${thread(14, 12, 1, 4)} ${thread(27, 13, -4, 7)} ${thread(40, 20, -8, 6)}S${thread(55, 34, -15, 5)} ${thread(61, 44, -20, -5)}`
        : `${thread(13, 7, 1, 4)} ${thread(28, 6, -4, 7)} ${thread(39, 19, -8, 6)}S${thread(47, 41, -15, 5)} ${thread(54, 55, -20, -5)}`;
      set(half.thread, 'd', `M${point(offset(tip, sign * 4 * (1 - tear), 2 * (1 - tear)))}C${tail}`);
    });

    const mobileFit = mix(.69, 1, clamp((content / fit - 145) / 193));
    // Follow the pull, rather than the transient gap between the rotating tips.
    const pulledOpen = holding || closing ? 1 : ease(14, 62, extension * scale);
    sprites.forEach((sprite, i) => {
      const item = choreography[i];
      // Closing starts from the same floating pose and clock.
      const time = reduced ? 1300 : age;
      const flight = resting ? 0 : holding || closing ? 1 : clamp((time - item.delay) / item.travel);
      const travel = 1 - (1 - flight) ** 3 * (1 + 3 * flight);
      const arc = Math.sin(Math.PI * travel) ** 1.25;
      const drift = reduced ? 0 : ease(item.delay + 330, item.delay + 820, time);
      const wave = time / 1000 * (1.13 + i * .06) + i * 1.22;
      const returnOffset = (i % 3) * 8;
      const start = i === 0 ? 12 : returnOffset;
      const end = i === 0 ? 240 : 156 + returnOffset;
      const progress = closing ? clamp((elapsed - start) / (end - start)) : 0;
      const retract = ease(0, 1, progress);
      // Make room for the shoulders before the rotating contour sweeps inward.
      const tuck = ease(i === 0 ? .22 : .07, .96, retract);
      const opacity = pulledOpen * ease(0, i === 0 ? .30 : .36, flight) * (1 - ease(i === 0 ? .4 : .12, i === 0 ? .93 : .83, progress));
      const x = (item.x * content * travel + Math.cos(wave * .74) * .8 * drift * fit) * (1 - retract);
      const origin = -40 * scale;
      const y = mix(origin, (item.y * mix(.81, 1, mobileFit) + Math.sin(wave) * 2.3 * drift) * fit, travel) - item.lift * arc * fit;
      const py = y * (1 - retract);
      const size = item.size * mobileFit * fit * (mix(.24, 1, travel) + .19 * arc) * mix(1, .035, tuck);
      const angle = item.tilt * mix(-.6, 1, travel) * (1 - tuck);
      set(sprite, 'opacity', opacity);
      set(sprite, 'transform', `translate(${x.toFixed(2)} ${py.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${size.toFixed(4)})`);
    });
  };
}
