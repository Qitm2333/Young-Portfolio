import { GiftWrap, prepareWrap } from './GiftWrap';
import { useId, type ReactNode } from 'react';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';
import { columnCubeOutline } from '../motion-edition/columnCube';
import { createColumnRowScore } from '../motion-edition/ColumnEdition';
import { CUBE_OPEN_SPIN_DURATION, createCubeCoast, openingSpin } from '../playground/cubeSpin';

const scale = .43;
export function set(node: Element, key: string, value: string) {
  if (node.getAttribute(key) !== value) node.setAttribute(key, value);
}

// The outer group supplies the baseline. A fold can contain several editions
// of its text; switching the active one happens while the cube is closed.
export function Fold({ children, delay = 0, tone = '', gift = false }: { children: ReactNode; delay?: number; tone?: string; gift?: boolean }) {
  const id = useId();
  const clipHeight = gift ? 192 : 76;
  return <g className={'fold ' + tone} data-delay={delay}>
    <defs><path id={id} /><clipPath id={id + '-clip'}><rect y={-clipHeight / 2} height={clipHeight} width="0" /></clipPath></defs>
    <g transform={'scale(' + scale + ')'} stroke="currentColor" strokeWidth={2.2 / scale} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path className="fold-cube" />
      {gift && <GiftWrap />}
      <g className="fold-pair"><use href={'#' + id} /><use href={'#' + id} transform="rotate(180)" /></g>
    </g>
    <g className="fold-content" clipPath={'url(#' + id + '-clip)'}>{children}</g>
  </g>;
}

type FoldOptions = {
  inertia?: 'overprint' | 'inline' | 'one-sided';
  selectionPeriod?: number;
  singleReveal?: boolean;
  animate?: (index: number, openingAge: number, peak: number, still: boolean) => void;
};

export function prepareFold(group: SVGGElement, period: number, holdExtra = 0,
  { inertia, animate, selectionPeriod = period, singleReveal = false }: FoldOptions = {}) {
  const editions = Array.from(group.querySelector('.fold-content')!.children);
  const cube = group.querySelector<SVGPathElement>('.fold-cube')!, pair = group.querySelector('.fold-pair')!;
  const path = group.querySelector('defs path')!, clip = group.querySelector('rect')!;
  const wrap = group.querySelector<SVGGElement>('.cube-wrap');
  const tie = wrap && prepareWrap(wrap);
  const scores = editions.map(edition => {
    const text = edition instanceof SVGTextElement ? edition : edition.querySelector('text')!;
    const width = text.getComputedTextLength();
    const motion = createColumnRowScore(width);
    const close = motion.closeAt + holdExtra;
    const contact = motion.contactAt + holdExtra;
    const coastTime = (period - contact) / 1000;
    // Only 05 carries the longer strokes further. Its short, inline symbols
    // also need a visible first turn even when the two halves barely travel.
    const { sampler } = motion;
    // With one edge pinned, the other covers both halves of the gap.
    const factor = inertia === 'one-sided' ? 2 : 1;
    const travel = sampler.frame('open', sampler.openDuration).extension * scale * factor;
    const weight = Math.min(1, Math.max(0, travel / 220));
    const impulse = inertia === 'inline' || inertia === 'one-sided' ? 2.65 : 0;
    const coast = inertia ? createCubeCoast(Math.hypot(motion.coast.speedAt(0), impulse) * factor,
      .82 - .49 * weight) : motion.coast;
    const repeat = openingSpin(coast.angleAt(coastTime), coast.speedAt(coastTime),
      2 * Math.PI * 4000 / 720, Math.PI / 2);
    return { ...motion, coast, close, contact, repeat, textHalf: width / 2 };
  });
  const delay = Number(group.dataset.delay);
  let selected = -1;
  const frame = (time: number, still: boolean) => {
    const elapsed = time - delay;
    const cycle = Math.max(0, Math.floor(elapsed / period));
    const age = elapsed - cycle * period;
    const index = selectionPeriod === period
      ? (still ? Math.floor(time / period) : cycle) % editions.length
      : Math.floor(time / selectionPeriod) % editions.length;
    if (selected !== index) {
      selected = index;
      editions.forEach((edition, i) => set(edition, 'visibility', i === index ? 'visible' : 'hidden'));
    }
    const score = scores[index];
    const open = still || (age >= CUBE_OPEN_SPIN_DURATION && age < score.contact);
    const returning = !still && (inertia === 'inline' || inertia === 'one-sided') && open && age >= score.close;
    set(cube, 'visibility', open && !returning ? 'hidden' : 'visible');
    cube.style.opacity = returning
      ? String(Math.min(1, Math.max(0, (age - (score.contact - 190)) / 190))) : '1';
    if (wrap) set(wrap, 'visibility', open ? 'hidden' : 'visible');
    set(pair, 'visibility', open ? 'visible' : 'hidden');
    let extension = 0;
    if (open) {
      animate?.(index, age - CUBE_OPEN_SPIN_DURATION, score.sampler.openingPeak, still);
      if (returning) {
        // Reveal the cube underneath the returning brackets, already moving
        // at the exact angular velocity it carries past contact. This removes
        // the old 'brackets finish, then cube suddenly starts' handoff.
        const toContact = (score.contact - age) / 1000;
        set(cube, 'd', columnCubeOutline(-score.coast.angleAt(toContact)));
      }
      const pose = still ? score.sampler.frame('open', score.sampler.openDuration)
        : age < score.close ? score.sampler.frame('open', age - CUBE_OPEN_SPIN_DURATION)
        : score.sampler.frame('close', age - score.close);
      set(path, 'd', pose.path);
      const half = Math.max(0, pose.innerEdge * scale - 4);
      // Keep the reveal tight until the last glyph clears the fold. The remaining
      // gap then lets the halo spread past the brackets, also in reverse on close.
      const halo = wrap ? Math.min(56, Math.max(0, half - score.textHalf) * 4) : 0;
      // The rotating tips form a temporary second gap on the opposite side.
      // Only reveal the paper insert on the pass facing the open position.
      const clipHalf = singleReveal && Math.abs(pose.phaseNow - 1) > .25 ? 0 : half + halo;
      set(clip, 'x', String(-clipHalf));
      set(clip, 'width', String(clipHalf * 2));
      extension = pose.extension;
    } else {
      const previousIndex = cycle === 0 ? (index + scores.length - 1) % scores.length
        : ((Math.floor((time - period) / selectionPeriod) % scores.length) + scores.length) % scores.length;
      const previous = scores[previousIndex];
      const angle = age < 0 ? 0 : age >= score.contact ? score.coast.angleAt((age - score.contact) / 1000)
        : cycle === 0 ? score.spin.angleAt(age / CUBE_OPEN_SPIN_DURATION)
        : previous.repeat.angleAt(age / CUBE_OPEN_SPIN_DURATION);
      set(cube, 'd', columnCubeOutline(angle));
      if (tie) {
        const closing = age >= score.contact;
        const remaining = (closing ? period : 0) + CUBE_OPEN_SPIN_DURATION - age;
        tie(angle, remaining, closing ? age - score.contact : Infinity);
      }
      // The inline slot is anchored at one end. Carry its inward velocity
      // through contact, so the cube and semicolon settle together.
      const sinceContact = age - score.contact;
      if ((inertia === 'inline' || inertia === 'one-sided') && sinceContact >= 0 && sinceContact < 240) {
        extension = -score.sampler.closingSpeed * sinceContact / 1000 * (1 - sinceContact / 240) ** 3;
      }
      set(clip, 'width', '0');
    }
    return (REST_HEX_EXTENTS.halfWidth + extension) * scale;
  };
  // Expose the measured cues so decorations can follow the fold without retiming it.
  const timing = scores.map(({ close, contact, sampler }) => ({
    open: delay + CUBE_OPEN_SPIN_DURATION, close: delay + close, contact: delay + contact,
    peak: sampler.openingPeak,
    edgeAt: (phase: 'open' | 'close', ms: number) =>
      (REST_HEX_EXTENTS.halfWidth + Math.max(0, sampler.frame(phase, ms).extension)) * scale,
  }));
  return Object.assign(frame, { timing });
}
