import { createMotionSampler, DEFAULT_SETTINGS, REST_HEX_EXTENTS } from '../hex-flow/motion';

const probe = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2' });
const innerOffset = probe.frame('open', probe.openDuration, 0).innerEdge;
const innerSlope = (probe.frame('open', probe.openDuration, 400).innerEdge - innerOffset) / 400;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function makeInlineMotion(fontSize: number) {
  const scale = fontSize / 145;
  const emojiSize = fontSize * .88;
  const padding = fontSize * .18;
  const spread = Math.max(1, ((emojiSize + padding * 2) / (2 * scale) - innerOffset + 2) / innerSlope);
  const sampler = createMotionSampler({ ...DEFAULT_SETTINGS, variant: 'velocity-spring-2', spread });
  const closedWidth = 2 * REST_HEX_EXTENTS.halfWidth * scale + 5;
  const maxWidth = closedWidth + 2 * spread * scale * 1.2;
  const height = 2 * REST_HEX_EXTENTS.halfHeight * scale + 7;
  const rest = sampler.frame('open', 0);
  return {
    sampler, scale, emojiSize, closedWidth, maxWidth, height,
    frame(age: number, hold: number, reduced = false) {
      const closingAt = sampler.openDuration + hold;
      const end = closingAt + sampler.closeDuration;
      const active = age >= 0 && age < end;
      const closing = age >= closingAt;
      const state = !active ? rest : reduced ? sampler.frame('open', sampler.openDuration)
        : sampler.frame(closing ? 'close' : 'open', closing ? age - closingAt : age);
      // Reveal during the throw. On return, clear the centre before the lines
      // cross it. Glyph size stays fixed throughout; only alpha changes.
      const reveal = !active ? 0 : reduced ? 1 : closing
        ? 1 - smooth((age - closingAt) / (sampler.closingContact * .62))
        : smooth((age - 60) / 270);
      return {
        ...state, active, reveal,
        width: Math.max(closedWidth * .7, closedWidth + 2 * state.extension * scale),
      };
    },
  };
}
