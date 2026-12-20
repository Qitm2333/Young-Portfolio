import { GiftWrap, prepareWrap } from './GiftWrap';
import { useId, type ReactNode } from 'react';
import { REST_HEX_EXTENTS } from '../hex-flow/motion';
import { columnCubeOutline, cubeBracketContour, cubeCornerRadius } from '../motion-edition/columnCube';
import { createColumnRowScore } from '../motion-edition/ColumnEdition';
import { CUBE_IDLE_SPEED, CUBE_OPEN_SPIN_DURATION, createCubeCoast, openingSpin, returnAngularSpeed } from '../playground/cubeSpin';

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
  returnDuration?: number;
  closeAt?: number;
  singleReveal?: boolean;
  ifElseHandoff?: boolean;
  animate?: (index: number, openingAge: number, peak: number, still: boolean) => void;
};

// D only. Measure the moving edge over the last part of the stroke, not the
// spring's instantaneous speed after the fold has already started braking.
function ifElseTurn(sampler: ReturnType<typeof createColumnRowScore>['sampler'], factor: number, returnScale: number) {
  const lead = 120;
  const start = sampler.closingContact - lead / returnScale;
  const distance = sampler.frame('close', start).extension * factor;
  const rate = distance / cubeCornerRadius * 1000 / lead;
  // A common minimum turn for the small inserts, with diminishing gain for mood.
  const speed = Math.sqrt(2.4 ** 2 + 2.2 * rate);
  const progress = (remaining: number) => Math.max(0, 1 - remaining / lead);
  // Integral of smoothstep: both angular speed and acceleration match the coast.
  const angleAt = (remaining: number) => {
    const p = progress(remaining);
    return speed * lead / 2000 * p ** 3 * (2 - p);
  };
  // Cancel only the spring's residual velocity at contact, without multiplying
  // the entire stroke by a second ease that pulls it in too fast midway.
  const offsetAt = (remaining: number) => -sampler.closingSpeed / returnScale * remaining / 1000 * progress(remaining) ** 2;
  return { speed, lead, angleAt, offsetAt };
}

export function prepareFold(group: SVGGElement, period: number, holdExtra = 0,
  { inertia, animate, selectionPeriod = period, singleReveal = false, returnDuration, closeAt, ifElseHandoff = false }: FoldOptions = {}) {
  const editions = Array.from(group.querySelector('.fold-content')!.children);
  const cube = group.querySelector<SVGPathElement>('.fold-cube')!, pair = group.querySelector('.fold-pair')!;
  const path = group.querySelector('defs path')!, clip = group.querySelector('rect')!;
  const wrap = group.querySelector<SVGGElement>('.cube-wrap');
  const tie = wrap && prepareWrap(wrap);
  const oneSided = inertia === 'one-sided';
  const ribbonLead = ifElseHandoff ? 64 : 0;
  const scores = editions.map(edition => {
    const text = edition instanceof SVGTextElement ? edition : edition.querySelector('text')!;
    const width = text.getComputedTextLength();
    const motion = createColumnRowScore(width);
    const { sampler } = motion;
    // Retiming preserves the return spring's trajectory and scales its live
    // velocity before that momentum is handed to the rotating gift.
    const returnScale = returnDuration === undefined ? 1 : returnDuration / sampler.closingContact;
    const close = closeAt ?? motion.closeAt + holdExtra;
    const contact = close + sampler.closingContact * returnScale;
    const coastTime = (period - contact) / 1000;
    // Only 05 carries the longer strokes further. Its short, inline symbols
    // also need a visible first turn even when the two halves barely travel.
    // With one edge pinned, the other covers both halves of the gap.
    const factor = oneSided ? 2 : 1;
    const travel = sampler.frame('open', sampler.openDuration).extension * scale * factor;
    const weight = Math.min(1, Math.max(0, travel / 220));
    const radius = REST_HEX_EXTENTS.halfWidth * scale;
    // Either end of a code line can be pinned. Transfer the travelling edge's speed
    // to a corner of the cube, without doubling the idle spin or a fixed kick.
    const handoff = ifElseHandoff ? ifElseTurn(sampler, factor, returnScale) : null;
    const speed = handoff?.speed ?? (oneSided ? Math.hypot(CUBE_IDLE_SPEED, sampler.closingSpeed * factor / (returnScale * cubeCornerRadius))
      : Math.hypot(returnAngularSpeed(sampler.closingSpeed * scale / returnScale, scale), inertia === 'inline' ? 2.65 : 0));
    const coast = inertia ? createCubeCoast(speed,
      .82 - .49 * weight) : returnScale === 1 ? motion.coast : createCubeCoast(speed, .85);
    const turn = 2 * Math.PI;
    const naturalExit = turn * 4000 / 720;
    const exitSpeed = oneSided ? Math.min(19, Math.max(12, travel / radius * 1000 / CUBE_OPEN_SPIN_DURATION)) : naturalExit;
    const spin = oneSided ? openingSpin(0, CUBE_IDLE_SPEED, exitSpeed, Math.PI / 2) : motion.spin;
    // Let the tips take on the rotating gift's projection before they meet.
    const leadMs = handoff?.lead ?? (oneSided ? Math.min(110, 900 / speed) : 0);
    const contactAngle = speed * leadMs / 2000;
    // Coast belongs to the outgoing insert; the target speed belongs to the incoming one.
    const resume = (targetSpeed: number) => openingSpin(contactAngle + coast.angleAt(coastTime), coast.speedAt(coastTime), targetSpeed, Math.PI / 2);
    // Contact precedes the end of the sampler's orbit. Finish the missing
    // fraction of a turn with a Hermite offset, preserving the return stroke.
    const duration = sampler.closingContact * returnScale;
    const end = leadMs ? sampler.frame('close', duration / returnScale).phaseNow : 2;
    const rate = leadMs ? end - sampler.frame('close', (duration - 1) / returnScale).phaseNow : 0;
    const tangent = (speed / (1000 * turn) - rate) * duration;
    // Ease the centre out of rest independently of the rotating tips.
    const launch = oneSided ? sampler.frame('open', .1).extension / .1 : 0;
    const openingPose = (ms: number) => {
      const blend = 96;
      if (!oneSided || ms >= blend) return sampler.frame('open', ms);
      const extensionOffset = -launch * ms * (1 - ms / blend) ** 3;
      const orbitOffset = (exitSpeed - naturalExit) / (1000 * turn) * ms * (1 - ms / blend) ** 2;
      return sampler.frame('open', ms, undefined, false, false, { extensionOffset, orbitOffset });
    };
    const closingPose = (ms: number) => {
      if (!leadMs) return sampler.frame('close', ms / returnScale);
      // Ease out the remaining travel (including its acceleration) as the
      // projection takes over. The moving edge travels twice this distance.
      const remaining = duration - ms;
      const ease = handoff ? 0 : Math.max(0, 1 - remaining / 86);
      const extensionScale = 1 - ease * ease * (3 - 2 * ease);
      const extensionOffset = handoff?.offsetAt(remaining) ?? 0;
      const u = ms / duration;
      const orbitOffset = u * u * ((3 - 2 * u) * (2 - end) + (u - 1) * tangent);
      const p = Math.max(0, 1 - remaining / leadMs);
      const angle = handoff?.angleAt(remaining) ?? contactAngle * p * p;
      const contour = p > 0 ? { at: cubeBracketContour(angle), amount: p * p * (3 - 2 * p) } : undefined;
      return sampler.frame('close', ms / returnScale, undefined, false, false, { extensionOffset, extensionScale, orbitOffset, contour });
    };
    return { ...motion, spin, coast, close, contact, contactAngle, handoff, openingPose, closingPose, resume, exitSpeed, textHalf: width / 2 };
  });
  const repeats = scores.map((score, i) => ({
    same: score.resume(score.exitSpeed),
    next: score.resume(scores[(i + 1) % scores.length].exitSpeed),
  }));
  const delay = Number(group.dataset.delay);
  // Extend the entry speed back to the first frame. Waiting gifts
  // reach angle zero on cue, with the same velocity as the opening spin.
  const idleSpeed = wrap ? CUBE_IDLE_SPEED : 0;
  const insert = group.querySelector('.fold-content')!;
  let selected = -1;
  const frame = (time: number, still: boolean) => {
    const elapsed = time - delay;
    const cycle = Math.max(0, Math.floor(elapsed / period));
    const age = elapsed - cycle * period;
    // A delayed row must finish the previous gift before switching the copy
    // and coast curve, even if the page has already advanced to the next wish.
    const index = Math.floor((still ? time : cycle * period) / selectionPeriod) % editions.length;
    if (selected !== index) {
      selected = index;
      editions.forEach((edition, i) => set(edition, 'visibility', i === index ? 'visible' : 'hidden'));
    }
    const score = scores[index];
    const open = still || (age >= CUBE_OPEN_SPIN_DURATION && age < score.contact);
    // At contact the two tips and the projected cube share a silhouette.
    // Never paint the cube behind the pair during the return stroke.
    set(cube, 'visibility', open ? 'hidden' : 'visible');
    const earlyTie = open && !still && score.handoff && age >= score.contact - ribbonLead;
    if (wrap) set(wrap, 'visibility', open && !earlyTie ? 'hidden' : 'visible');
    if (earlyTie && score.handoff) tie?.(score.handoff.angleAt(score.contact - age), Infinity, age - score.contact + ribbonLead);
    set(pair, 'visibility', open ? 'visible' : 'hidden');
    let extension = 0;
    if (open) {
      animate?.(index, age - CUBE_OPEN_SPIN_DURATION, score.sampler.openingPeak, still);
      const pose = still ? score.sampler.frame('open', score.sampler.openDuration)
        : age < score.close ? score.openingPose(age - CUBE_OPEN_SPIN_DURATION)
        : score.closingPose(age - score.close);
      set(path, 'd', pose.path);
      const half = Math.max(0, pose.innerEdge * scale - 4);
      // Keep the reveal tight until the last glyph clears the fold. The remaining
      // gap then lets the halo spread past the brackets, also in reverse on close.
      const halo = wrap ? Math.min(56, Math.max(0, half - score.textHalf) * 4) : 0;
      // The rotating tips form a temporary second gap on the opposite side.
      // Only reveal the paper insert on the pass facing the open position.
      if (singleReveal) {
        // Match A's fade over the first third of the return, before the
        // revolving tips cross a second time. Keep the outline fully opaque.
        const t = still ? 0 : Math.max(0, Math.min(1, 3 * (age - score.close) / (score.contact - score.close)));
        set(insert, 'opacity', (1 - t * t * (3 - 2 * t)).toFixed(3));
      }
      const clipHalf = singleReveal && Math.abs(pose.phaseNow - 1) > .25 ? 0 : half + halo;
      set(clip, 'x', String(-clipHalf));
      set(clip, 'width', String(clipHalf * 2));
      extension = pose.extension;
    } else {
      const previousIndex = Math.floor(Math.max(0, cycle - 1) * period / selectionPeriod) % scores.length;
      const repeat = repeats[previousIndex][previousIndex === index ? 'same' : 'next'];
      const angle = age < 0 ? idleSpeed * age / 1000
        : age >= score.contact ? score.contactAngle + score.coast.angleAt((age - score.contact) / 1000)
        : cycle === 0 ? score.spin.angleAt(age / CUBE_OPEN_SPIN_DURATION)
        : repeat.angleAt(age / CUBE_OPEN_SPIN_DURATION);
      set(cube, 'd', columnCubeOutline(angle));
      if (tie) {
        const closing = age >= score.contact;
        const remaining = (closing ? period : 0) + CUBE_OPEN_SPIN_DURATION - age;
        tie(angle, remaining, closing ? age - score.contact + ribbonLead : Infinity);
      }
      set(clip, 'width', '0');
    }
    return (REST_HEX_EXTENTS.halfWidth + extension) * scale;
  };
  // Expose the measured cues so decorations can follow the fold without retiming it.
  const timing = scores.map(({ close, contact, sampler, openingPose, closingPose }) => ({
    open: delay + CUBE_OPEN_SPIN_DURATION, close: delay + close, contact: delay + contact,
    peak: sampler.openingPeak,
    edgeAt: (phase: 'open' | 'close', ms: number) =>
      (REST_HEX_EXTENTS.halfWidth + Math.max(0, (phase === 'open' ? openingPose(ms) : closingPose(ms)).extension)) * scale,
  }));
  return Object.assign(frame, { timing, selectionPeriod, delay });
}

// The spring's first outward and inward strokes move air; rebounds do not.
export const sampleMs = 20;
export function foldStrokes(timing: ReturnType<typeof prepareFold>['timing']) {
  return timing.map(({ open, peak, close, contact, edgeAt }) => {
    const edge = Array.from({ length: Math.ceil(peak / sampleMs) + 1 },
      (_, j) => edgeAt('open', Math.min(peak, j * sampleMs)));
    const inward = [edgeAt('close', 0)];
    for (let t = sampleMs; t < contact - close + sampleMs; t += sampleMs) {
      const x = edgeAt('close', Math.min(t, contact - close));
      inward.push(Math.min(inward[inward.length - 1], x));
    }
    return { open, edge, close, inward, rest: edgeAt('open', close - open) };
  });
}
