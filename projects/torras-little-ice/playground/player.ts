import { calculatedOvershoot, createMotionSampler, DEFAULT_SETTINGS, type MotionSettings, type MotionVariant } from '../hex-flow/motion';
import type { GiftFrame } from './GiftScene';
import { calibratedContactSpeed, CUBE_MAIN_RETURN_DURATION, CUBE_OPEN_SPIN_DURATION, CUBE_SPIN_DAMPING, returnAngularSpeed, type CubeSpeedCurve } from './cubeSpin';
import { faceReleaseAt, stepLayoutSpring, type FaceRebound } from './layoutMotion';
import { paintFaceClip } from './faceGeometry';
import { stringRecoilClock, stringSpan, type StringFrame } from './stringMotion';
import type { StringRelease } from './stringWorld';

export type Phase = 'rest' | 'aligning' | 'opening' | 'open' | 'closing';
export type Layout = { width: number; height: number; scale: number; fit: number };
export type ContactSpeedReport = { trajectoryPx: number; selectedPx: number; accelerationPx: number };
export type Visual = Layout & { phase: Phase; handoff: 'open' | 'close' | null; handoffSpeed: number; cubeSpinDamping: number; contactSpeedPx: number; inheritedSpeedPx: number; bracketVelocityPx: number; bracketAccelerationPx: number; content: number; reveal: number; alignment: number; cube: number; stretch: number; openness: number };
export type ReturnModel = Extract<MotionVariant, 'velocity-spring' | 'velocity-spring-2'>;
export const DEFAULT_CONTROLS = { padding: 32, fontSize: 36, stringReturnTime: DEFAULT_SETTINGS.closingDuration, stringClearReturnTime: 600, cubeReturnTime: CUBE_MAIN_RETURN_DURATION, cubeContactSpeed: 0, cubeSpinDamping: CUBE_SPIN_DAMPING, cubeSpeedCurve: 'trajectory' as CubeSpeedCurve, returnModel: 'velocity-spring-2' as ReturnModel, returnSpeedLimit: DEFAULT_SETTINGS.returnSpeedLimit };
export type Controls = typeof DEFAULT_CONTROLS;
type FaceAccent = { start: number; peak: number };
const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const ease = (x: number) => { const p = clamp(x); return p * p * (3 - 2 * p); };
const probe = createMotionSampler(DEFAULT_SETTINGS);
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;
const edgeGuard = 14;
const outerRadius = 69;
const settledGap = (spread: number, scale: number) => 2 * (innerOffset + innerSlope * spread - 2) * scale;
const shapeScale = (width: number) => width <= 470 ? .30 : .35;
const spreadForContent = (canvasWidth: number, contentWidth: number, padding: number) =>
  Math.max(1, ((contentWidth + 2 * padding) / (2 * shapeScale(canvasWidth)) - innerOffset + 2) / innerSlope);

/** Fit the complete composition, including the opening spring's furthest reach.
 * Content and padding stay in natural CSS pixels until this one shared fit. */
export function fitBracketLayout(canvasWidth: number, spread: number) {
  const base = shapeScale(canvasWidth);
  const peak = spread * (1 + calculatedOvershoot({ ...DEFAULT_SETTINGS, spread }) / 100);
  const fit = Math.min(1, Math.max(1, canvasWidth / 2 - edgeGuard) / ((outerRadius + peak) * base));
  return { fit, scale: base * fit };
}

export function createPlayer(stage: HTMLElement, path: SVGPathElement, contour: SVGGElement, options: {
  cube: boolean; face?: boolean; elasticWidth?: boolean; initiallyOpen: boolean; controls: Controls;
  onPhase: (phase: Phase) => void; onVisual: (visual: Visual) => void;
  onContactSpeed?: (report: ContactSpeedReport) => void;
  onFaceTime?: (age: number, canAdvance: boolean) => void;
  onFaceRebound?: () => FaceAccent | undefined;
  paintGift?: (frame: GiftFrame) => void;
  paintString?: (frame: StringFrame) => void;
}) {
  let phase: Phase = options.initiallyOpen ? 'open' : 'rest';
  let contentWidth = 0, layoutContentWidth = 0, controls = options.controls;
  let layout: Layout = { width: 640, height: 400, scale: .35, fit: 1 };
  let goal = 150, width = 150, velocity = 0, closingWidth = 150;
  let stringPull = 0;
  let stringRecoil = false;
  const motionSettings = (spread: number, closingDuration = DEFAULT_SETTINGS.closingDuration): MotionSettings => ({
    ...DEFAULT_SETTINGS,
    variant: controls.returnModel,
    returnSpeedLimit: controls.returnSpeedLimit,
    spread,
    closingDuration,
  });
  let sampler = createMotionSampler(motionSettings(width));
  let elapsed = 0, frame = 0, last = 0, paused = false, disposed = false;
  let giftAge = 0, holdAge = 0;
  let faceAccent: FaceAccent | undefined;
  let linkedReturn = false;
  let faceRebound: FaceRebound | undefined;
  let awaitingFaceMeasure = false;
  let handoff: 'open' | 'close' | null = null;
  let pending: 'open' | 'close' | null = null;
  let closingContactSpeedPx = 0;
  let closingContactScale = layout.scale;
  let contactReport: ContactSpeedReport = { trajectoryPx: 0, selectedPx: 0, accelerationPx: 0 };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const setPhase = (next: Phase) => {
    phase = next;
    stage.dataset.phase = next;
    options.onPhase(next);
  };
  const chooseWidth = () => spreadForContent(layout.width, contentWidth, controls.padding);
  const closeEnd = () => linkedReturn ? sampler.closingTurnaround : options.cube ? sampler.closingContact : sampler.closeDuration;
  const closingClock = () => stringRecoil ? stringRecoilClock(elapsed) : elapsed;
  const openingClock = () => faceRebound ? faceReleaseAt(elapsed, faceRebound).clock : elapsed;
  const faceActionAt = (time: number) => {
    if (!faceAccent) return time;
    const peakTime = sampler.openingPeak;
    if (time >= peakTime) return faceAccent.peak + time - peakTime;
    const t = time / peakTime;
    // Start the expression on the opening impulse and put its accent at max span.
    const rise = t + .22 * Math.sin(Math.PI * t) * t * (1 - t);
    return faceAccent.start + (faceAccent.peak - faceAccent.start) * rise;
  };
  const publishContactSpeed = (spread = goal, source?: ReturnType<typeof createMotionSampler>) => {
    if (!options.cube) return;
    const duration = Math.max(250, controls.cubeReturnTime || CUBE_MAIN_RETURN_DURATION);
    const trajectory = source ?? createMotionSampler(motionSettings(spread, duration));
    const trajectoryPx = trajectory.closingSpeed * layout.scale;
    // M-2 hands off the exact speed used by its bracket trajectory. The older
    // override and fitted curves remain available only for M-1 comparisons.
    const selectedPx = controls.returnModel === 'velocity-spring-2' ? trajectoryPx
      : controls.cubeContactSpeed > 0 ? controls.cubeContactSpeed
      : calibratedContactSpeed(trajectoryPx, duration, controls.cubeSpeedCurve);
    contactReport = {
      trajectoryPx,
      selectedPx,
      accelerationPx: trajectory.closingAccelerationAt(trajectory.closingContact) * layout.scale,
    };
    options.onContactSpeed?.(contactReport);
  };
  const render = () => {
    const returning = phase === 'closing';
    const rest = phase === 'rest' || phase === 'aligning';
    // Live width changes already have a spring. Deriving the fit from that same
    // width keeps resizing continuous and does not squeeze the content first.
    // A cargo throw changes closingWidth, but must retain the scale used at the
    // outward turn so its stretched span carries straight into the return.
    // Face uses the widest entry for one stable responsive scale throughout a
    // playlist. Anticipating the next width must not resize the current glyphs.
    const fitWidth = options.face ? spreadForContent(layout.width, layoutContentWidth, controls.padding) : width;
    Object.assign(layout, fitBracketLayout(layout.width, fitWidth));
    const leg = returning ? 'close' : 'open';
    const release = phase === 'opening' && faceRebound ? faceReleaseAt(elapsed, faceRebound) : undefined;
    const clock = rest ? 0 : phase === 'open' ? sampler.openDuration : returning ? closingClock() : release?.clock ?? elapsed;
    const displayWidth = options.paintString && phase === 'open' ? width + stringPull / (2 * layout.scale * innerSlope) : width;
    const pose = sampler.frame(rest ? 'open' : leg, clock, rest ? width : returning ? closingWidth : displayWidth, false, returning && options.cube, release);
    const aperture = rest ? 0 : Math.max(0, (pose.innerEdge - 2) * 2 * layout.scale);
    const content = Math.max(0, settledGap(goal, layout.scale) - 2 * controls.padding * layout.fit);
    const alignment = phase === 'aligning' ? clamp(elapsed / CUBE_OPEN_SPIN_DURATION) : 0;
    // Angular velocity is in radians/second, driven by actual contact speed
    // rather than the contour's longer, spring-inclusive playback duration.
    const contactSpeedPx = returning || handoff === 'close' ? closingContactSpeedPx : contactReport.selectedPx;
    const trajectoryContactSpeedPx = returning ? sampler.closingSpeed * layout.scale : contactReport.trajectoryPx;
    const bracketVelocityPx = returning ? sampler.closingVelocityAt(elapsed) * layout.scale : 0;
    const bracketAccelerationPx = returning ? sampler.closingAccelerationAt(elapsed) * layout.scale : 0;
    const handoffSpeed = handoff === 'open' ? 2 * Math.PI * 4000 / DEFAULT_SETTINGS.openingDuration
      : handoff === 'close' ? returnAngularSpeed(contactSpeedPx, closingContactScale) : 0;
    // The cube only occupies the closed pose and the rotation handoff. Brackets
    // own the entire opening/closing silhouette; the solid never stretches.
    const cube = options.cube && (phase === 'rest' || phase === 'aligning') ? 1 : 0;
    const stretch = rest ? 0 : pose.extension;
    const eyeProgress = rest ? 0 : ease(Math.max(0, pose.extension) / Math.max(12, Math.min(width * .55, 120)));
    const eyeTarget = innerOffset + innerSlope * Math.max(0, pose.extension) - (controls.padding + 5) * layout.fit / layout.scale;
    const eyeX = 19 + Math.max(0, eyeTarget - 19) * eyeProgress;
    const eyeSize = 1 - .25 * eyeProgress;
    const reveal = rest ? 0 : options.face ? 1 : returning ? 1 - ease(elapsed / 155) : phase === 'open' ? 1
    : options.cube ? ease((elapsed - 205) / 360) : ease((elapsed - 280) / 240);
    path.setAttribute('d', pose.path);
    contour.setAttribute('transform', `translate(${layout.width / 2} ${layout.height / 2}) scale(${layout.scale})`);
    stage.style.setProperty('--aperture', `${aperture}px`);
    stage.style.setProperty('--content-width', `${content}px`);
    stage.style.setProperty('--scene-fit', String(layout.fit));
    stage.style.setProperty('--shape-scale', String(layout.scale));
    stage.style.setProperty('--cube-alignment', String(alignment));
    stage.style.setProperty('--reveal', String(reveal));
    stage.style.setProperty('--eye-x', `${eyeX}px`);
    stage.style.setProperty('--eye-size', String(eyeSize));
    if (options.face) {
      stage.style.setProperty('--eye-roundness', String(1 - (1 - 17 / 28) * eyeProgress));
      paintFaceClip(stage, pose.path, layout.scale, layout.fit, eyeX, eyeSize, rest ? 0 : pose.extension, 3.35);
    }
    stage.style.setProperty('--contour-ink', String(options.cube ? 1 - cube : 1));
    stage.style.setProperty('--cube-ink', options.cube ? String(cube) : '0');
    options.onVisual({ ...layout, phase, handoff, handoffSpeed, cubeSpinDamping: controls.cubeSpinDamping / 100, contactSpeedPx: trajectoryContactSpeedPx, inheritedSpeedPx: contactSpeedPx,
      bracketVelocityPx, bracketAccelerationPx, content, reveal, alignment, cube, stretch, openness: pose.openness });
    if (options.cube) stage.dispatchEvent(new Event('little-ice-frame'));
    options.paintGift?.({ ...layout, phase, content, elapsed, age: giftAge, extension: pose.extension, reduced: media.matches });
    const stringRest = 56 * layout.scale;
    const stringWidth = returning ? closingWidth : goal;
    const stringGoal = Math.max(stringRest, settledGap(stringWidth, layout.scale));
    const stringStrain = rest ? 0 : clamp(pose.extension / Math.max(1, stringWidth), 0, 1.15);
    const span = phase === 'open' ? Math.max(stringRest, settledGap(displayWidth, layout.scale)) : stringSpan(stringRest, stringGoal, stringStrain);
    const maxStringSpread = (layout.width / 2 - edgeGuard) / layout.scale - outerRadius;
    options.paintString?.({ ...layout, phase, span, maxSpan: settledGap(maxStringSpread, layout.scale), strain: stringStrain, reduced: media.matches });
  };
  function request() {
    if (disposed || paused || document.hidden || frame) return;
    if (phase === 'aligning' || phase === 'opening' || phase === 'closing' || Math.abs(width - goal) > .015 || Math.abs(velocity) > .08
      || (phase === 'open' && (options.onFaceTime || (options.paintGift && !media.matches)))) frame = requestAnimationFrame(tick);
  }
  function activate(next: 'open' | 'close', linked = false, accent?: FaceAccent, resume?: {elapsed: number; now: number; stringRecoil?: boolean}) {
    if (next === 'open') {
      if (phase === 'closing' && !(linked && faceRebound)) { pending = 'open'; return; }
      if (phase === 'open' || phase === 'opening') { pending = null; return; }
      pending = null;
      stringRecoil = false;
      giftAge = 0;
      holdAge = 0;
      faceAccent = accent;
      if (!linked) faceRebound = undefined;
      awaitingFaceMeasure = Boolean(faceRebound);
      width = goal; velocity = 0;
      sampler = createMotionSampler(motionSettings(width));
      setPhase(media.matches ? 'open' : 'opening');
    } else {
      pending = null;
      // Stopping a linked playlist lets its existing spring finish naturally.
      if (phase === 'closing') { if (!linked) linkedReturn = false; return; }
      if (phase === 'opening') { pending = 'close'; return; }
      if (phase !== 'open') return;
      stringRecoil = Boolean(resume?.stringRecoil);
      faceRebound = undefined;
      linkedReturn = linked;
      closingWidth = width + (options.paintString ? stringPull / (2 * layout.scale * innerSlope) : 0);
      stringPull = 0;
      const returnTime = options.cube ? controls.cubeReturnTime
        : options.paintString ? stringRecoil ? controls.stringClearReturnTime : controls.stringReturnTime
        : DEFAULT_SETTINGS.closingDuration;
      sampler = createMotionSampler(motionSettings(closingWidth, Math.max(250, returnTime)));
      publishContactSpeed(closingWidth, sampler);
      closingContactSpeedPx = contactReport.selectedPx;
      closingContactScale = layout.scale;
      setPhase(media.matches ? 'rest' : 'closing');
    }
    elapsed = resume?.elapsed ?? 0;
    last = resume?.now ?? (next === 'open' && linked ? performance.now() : 0);
    render();
    request();
  }
  function tick(now: number) {
    frame = 0;
    const wasOpen = phase === 'open';
    const ms = last ? Math.min(40, Math.max(0, now - last)) : 0;
    last = now;
    if (phase !== 'closing' && !media.matches) {
      if (options.elasticWidth) {
        const next = stepLayoutSpring(width, velocity, goal, ms / 1000);
        width = next.position; velocity = next.velocity;
      } else {
        const dt = ms / 1000, rate = 22, delta = width - goal;
        const impulse = velocity + rate * delta, decay = Math.exp(-rate * dt);
        width = goal + (delta + impulse * dt) * decay;
        velocity = (velocity - rate * impulse * dt) * decay;
        if (Math.abs(width - goal) < .015 && Math.abs(velocity) < .08) { width = goal; velocity = 0; }
      }
    }
    elapsed += ms;
    if (options.paintGift && phase !== 'rest') giftAge += ms;
    if (phase === 'aligning' && elapsed >= CUBE_OPEN_SPIN_DURATION) {
      const carry = elapsed - CUBE_OPEN_SPIN_DURATION;
      handoff = null;
      activate('open', false, undefined, {elapsed: carry, now});
      return;
    } else if (phase === 'opening' && openingClock() >= sampler.openDuration) {
      faceRebound = undefined;
      setPhase('open');
      if (pending === 'close') { activate('close'); return; }
    } else if (phase === 'closing' && closingClock() >= closeEnd()) {
      if (linkedReturn && !media.matches) {
        const accent = options.onFaceRebound?.();
        if (accent) {
          const turn = sampler.closingTurnaround;
          const pose = sampler.frame('close', turn, closingWidth);
          const before = sampler.frame('close', turn - .5, closingWidth);
          const after = sampler.frame('close', turn + .5, closingWidth);
          faceRebound = { extension: pose.extension, orbit: pose.phaseNow, orbitVelocity: (after.phaseNow - before.phaseNow) * 1000 };
          activate('open', true, accent, { elapsed: elapsed - turn, now });
          options.onFaceTime?.(faceActionAt(openingClock()), false);
          return;
        }
        linkedReturn = false;
        // Cancellation keeps the current closing pose and remaining rebound.
        render(); request(); return;
      }
      width = goal; velocity = 0;
      if (options.cube && !media.matches) {
        handoff = 'close'; elapsed -= closeEnd();
        // The cube owns its residual spin. It is already closed and can be
        // clicked again; do not hold the player in a timed settling phase.
        setPhase('rest');
      } else {
        setPhase('rest');
        if (pending === 'open') { activate('open'); return; }
      }
    }
    render();
    if (options.onFaceTime) {
      if (phase === 'opening') {
        holdAge = faceActionAt(openingClock());
        options.onFaceTime(holdAge, false);
      } else if (phase === 'open') {
        holdAge = wasOpen ? holdAge + ms : faceActionAt(sampler.openDuration);
        options.onFaceTime(holdAge, true);
      }
    }
    request();
    if (!frame) last = 0;
  }
  const retarget = () => {
    goal = chooseWidth();
    if (phase === 'rest' || phase === 'aligning' || media.matches || awaitingFaceMeasure) {
      width = goal; velocity = 0;
      if (awaitingFaceMeasure) { sampler = createMotionSampler(motionSettings(width)); awaitingFaceMeasure = false; }
    }
    render();
    publishContactSpeed(goal);
    request();
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    layout = { ...layout, width: w, height: h };
    retarget();
  };
  const visibility = () => { cancelAnimationFrame(frame); frame = 0; last = 0; request(); };
  const preference = () => {
    if (media.matches) {
      if (phase === 'aligning') { handoff = null; activate('open'); }
      if (phase === 'opening') setPhase('open');
      if (phase === 'closing') setPhase('rest');
      pending = null;
      faceRebound = undefined;
      width = goal; velocity = 0;
      render();
    }
    visibility();
  };
  const observer = new ResizeObserver(resize);
  const intersection = new IntersectionObserver(([entry]) => { paused = !entry.isIntersecting; visibility(); });
  observer.observe(stage);
  intersection.observe(stage);
  document.addEventListener('visibilitychange', visibility);
  media.addEventListener('change', preference);
  // Size the initial held pose before the first paint.
  setPhase(phase);
  resize();
  width = goal; velocity = 0;
  sampler = createMotionSampler(motionSettings(width));
  render();
  return {
    open(linked = false, accent?: FaceAccent) { activate('open', linked, accent); }, close(linkToNext = false) { activate('close', linkToNext); },
    releaseString(release: StringRelease) {
      if (!options.paintString || phase !== 'open') return;
      stringPull = release.offset;
      activate('close', false, undefined, { elapsed: release.elapsed, now: performance.now(), stringRecoil: true });
    },
    align() { if (phase === 'rest') { elapsed = 0; last = performance.now(); handoff = 'open'; setPhase('aligning'); render(); request(); } },
    update(next: Controls, measuredWidth: number, measuredLayoutWidth = measuredWidth) {
      controls = next; contentWidth = measuredWidth; layoutContentWidth = measuredLayoutWidth; retarget();
    },
    pullString(offset: number) {
      if (!options.paintString || phase !== 'open') return;
      const gap = settledGap(width, layout.scale);
      // Reserve room for the complete bracket, including its curved outer edge.
      const maxSpread = (layout.width / 2 - edgeGuard) / layout.scale - outerRadius;
      const outwardRoom = Math.max(0, (maxSpread - width) * 2 * layout.scale * innerSlope);
      stringPull = clamp(offset, -gap * .48, outwardRoom);
      render();
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect(); intersection.disconnect();
      document.removeEventListener('visibilitychange', visibility); media.removeEventListener('change', preference);
    },
    get phase() { return phase; },
  };
}
